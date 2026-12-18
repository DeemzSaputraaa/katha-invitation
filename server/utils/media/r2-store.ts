import { AwsClient } from 'aws4fetch'
import { isSafeStorageKey, publicUrlForStorageKey } from './storage-keys'
import type {
  MediaObjectInfo,
  MediaReadResult,
  MediaStore,
  PresignInput,
  PresignedUploadTarget,
  PutObjectInput,
  PutObjectResult,
} from './types'

/**
 * Subset binding R2 yang dipakai aplikasi. Ditulis manual agar proyek tidak
 * bergantung pada `@cloudflare/workers-types` di build Node/dev.
 */
export interface R2ObjectLike {
  size: number
  httpMetadata?: { contentType?: string }
  arrayBuffer?: () => Promise<ArrayBuffer>
  body?: ReadableStream<Uint8Array>
}

export interface R2ObjectBodyLike extends R2ObjectLike {
  body: ReadableStream<Uint8Array>
}

export interface R2BucketLike {
  head: (key: string) => Promise<R2ObjectLike | null>
  get: (
    key: string,
    options?: { range?: { offset: number, length?: number } },
  ) => Promise<R2ObjectBodyLike | null>
  put: (
    key: string,
    value: Uint8Array,
    options?: { httpMetadata?: { contentType?: string } },
  ) => Promise<R2ObjectLike | null>
  delete: (key: string) => Promise<void>
}

export interface R2StoreOptions {
  bucket: R2BucketLike | null
  /** Subdomain akun Cloudflare, mis. `abc123` untuk `abc123.r2.cloudflarestorage.com`. */
  accountId: string
  bucketName: string
  accessKeyId: string
  secretAccessKey: string
  /** URL publik bucket (custom domain / r2.dev) untuk pembacaan langsung. */
  publicBaseUrl: string
  /** Masa berlaku presigned URL dalam detik. */
  presignExpiresSeconds: number
}

const S3_SERVICE = 's3'
const R2_REGION = 'auto'

/** Presigned URL hanya bisa dibuat bila kredensial S3-compatible tersedia. */
export function canPresignUploads(options: {
  accountId: string
  bucketName: string
  accessKeyId: string
  secretAccessKey: string
}): boolean {
  return Boolean(
    options.accountId
    && options.bucketName
    && options.accessKeyId
    && options.secretAccessKey,
  )
}

/**
 * Driver production: Cloudflare R2.
 *
 * - Upload memakai presigned PUT (browser → R2 langsung) agar body file besar
 *   tidak melewati Worker (limit CPU/memori & durasi request).
 * - Pembacaan dan penghapusan memakai binding R2 (`env.MEDIA_BUCKET`) sehingga
 *   tidak perlu kredensial S3 saat menyajikan media lama lewat endpoint
 *   `/api/v1/media/<key>`.
 * - `deleteObject` selalu menghapus tepat satu key yang lolos `isSafeStorageKey`;
 *   tidak ada operasi berbasis prefix.
 */
export function createR2MediaStore(options: R2StoreOptions): MediaStore & {
  getStats: () => Promise<{ files?: number, bytes?: number }>
} {
  const publicBase = options.publicBaseUrl.trim().replace(/\/+$/, '')
  const presignEnabled = canPresignUploads(options)

  const signer = presignEnabled
    ? new AwsClient({
      accessKeyId: options.accessKeyId,
      secretAccessKey: options.secretAccessKey,
      service: S3_SERVICE,
      region: R2_REGION,
      retries: 0,
    })
    : null

  function endpointFor(storageKey: string): string {
    return `https://${options.accountId}.r2.cloudflarestorage.com/${options.bucketName}/${storageKey}`
  }

  function requireBucket(): R2BucketLike {
    if (!options.bucket) {
      throw new Error('Binding R2 (MEDIA_BUCKET) belum tersedia pada Worker ini.')
    }

    return options.bucket
  }

  return {
    driver: 'r2',
    supportsPresignedUpload: presignEnabled,

    publicUrl(storageKey: string): string {
      // URL publik R2 dipakai bila tersedia (CDN lebih murah & cepat), tetapi
      // endpoint lama `/api/v1/media/<key>` tetap valid sebagai fallback.
      return publicBase
        ? `${publicBase}/${storageKey}`
        : publicUrlForStorageKey(storageKey)
    },

    async createPresignedUpload(input: PresignInput): Promise<PresignedUploadTarget | null> {
      if (!signer || !isSafeStorageKey(input.storageKey)) {
        return null
      }

      const expiresIn = Math.min(
        Math.max(30, Math.trunc(input.expiresInSeconds)),
        7 * 24 * 60 * 60,
      )
      const url = new URL(endpointFor(input.storageKey))
      url.searchParams.set('X-Amz-Expires', String(expiresIn))

      const signed = await signer.sign(url.toString(), {
        method: 'PUT',
        headers: { 'content-type': input.contentType },
        aws: { signQuery: true },
      })

      return {
        url: signed.url.toString(),
        method: 'PUT',
        // `content-type` ikut ditandatangani: browser wajib mengirim header ini
        // persis, sehingga file tidak bisa diunggah dengan tipe lain.
        headers: { 'content-type': input.contentType },
        expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
      }
    },

    async putObject(input: PutObjectInput): Promise<PutObjectResult> {
      if (!isSafeStorageKey(input.storageKey)) {
        throw new Error('Storage key media tidak valid.')
      }

      const bucket = requireBucket()
      await bucket.put(input.storageKey, input.body, {
        httpMetadata: { contentType: input.contentType },
      })

      return { sizeBytes: input.body.byteLength, checksumSha256: null }
    },

    async headObject(storageKey: string): Promise<MediaObjectInfo | null> {
      if (!isSafeStorageKey(storageKey) || !options.bucket) {
        return null
      }

      try {
        const object = await options.bucket.head(storageKey)

        if (!object) {
          return null
        }

        return {
          sizeBytes: object.size,
          contentType: object.httpMetadata?.contentType ?? null,
        }
      }
      catch {
        return null
      }
    },

    async readObject(storageKey: string, readOptions = {}): Promise<MediaReadResult | null> {
      if (!isSafeStorageKey(storageKey) || !options.bucket) {
        return null
      }

      const offset = Math.max(0, Math.trunc(readOptions.offset ?? 0))
      const length = readOptions.length === undefined
        ? undefined
        : Math.max(0, Math.trunc(readOptions.length))

      try {
        const object = await options.bucket.get(
          storageKey,
          offset > 0 || length !== undefined
            ? { range: { offset, ...(length === undefined ? {} : { length }) } }
            : undefined,
        )

        if (!object?.body) {
          return null
        }

        const ranged = offset > 0 || length !== undefined

        return {
          sizeBytes: object.size,
          contentType: object.httpMetadata?.contentType ?? null,
          body: object.body,
          range: ranged ? { offset, length: length ?? Math.max(0, object.size - offset) } : undefined,
        }
      }
      catch {
        return null
      }
    },

    async deleteObject(storageKey: string): Promise<void> {
      if (!isSafeStorageKey(storageKey) || !options.bucket) {
        return
      }

      // Satu key saja, tanpa prefix: media lain tidak mungkin ikut terhapus.
      await options.bucket.delete(storageKey)
    },

    async getStats(): Promise<{ files?: number, bytes?: number }> {
      // R2 tidak menyediakan hitungan objek tanpa listing seluruh bucket.
      // Statistik ditampilkan dari tabel media_assets (lihat media-service).
      return {}
    },
  }
}
