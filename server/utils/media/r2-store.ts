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
  /** Pengganti `fetch` untuk pengujian; default `globalThis.fetch`. */
  fetch?: typeof globalThis.fetch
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
 * - Upload memakai presigned PUT (browser → R2 langsung) bila bucket
 *   mengizinkan CORS; bila gagal, browser jatuh ke upload lewat server.
 * - Pembacaan/penulisan utama memakai binding R2 (`env.MEDIA_BUCKET`) agar
 *   cepat dan tanpa kredensial. Bila binding tidak tersedia (mis. binding
 *   belum dipasang di project Pages) atau tidak menemukan objek, operasi jatuh
 *   ke S3 API R2 bertanda tangan (`aws4fetch`) memakai bucket + kredensial
 *   yang sama dengan presign. Dengan begitu media tetap bisa ditulis dan
 *   disajikan meski binding tidak ada.
 * - `deleteObject` selalu menghapus tepat satu key yang lolos `isSafeStorageKey`;
 *   tidak ada operasi berbasis prefix.
 */
export function createR2MediaStore(options: R2StoreOptions): MediaStore & {
  getStats: () => Promise<{ files?: number, bytes?: number }>
} {
  const publicBase = options.publicBaseUrl.trim().replace(/\/+$/, '')
  const presignEnabled = canPresignUploads(options)
  const fetchImpl: typeof globalThis.fetch = options.fetch ?? ((input, init) => fetch(input, init))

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

  /** Request bertanda tangan ke S3 API R2. Melempar bila kredensial belum lengkap. */
  async function s3Fetch(
    storageKey: string,
    init: { method: string, headers?: Record<string, string>, body?: Uint8Array },
  ): Promise<Response> {
    if (!signer) {
      throw new Error('Kredensial R2 belum lengkap.')
    }

    const request = await signer.sign(endpointFor(storageKey), {
      method: init.method,
      headers: init.headers,
      body: init.body as BodyInit | undefined,
    })

    return fetchImpl(request)
  }

  async function readViaBucket(
    storageKey: string,
    offset: number,
    length: number | undefined,
  ): Promise<MediaReadResult | null> {
    if (!options.bucket) {
      return null
    }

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

  async function readViaS3(
    storageKey: string,
    offset: number,
    length: number | undefined,
  ): Promise<MediaReadResult | null> {
    if (!signer) {
      return null
    }

    const ranged = offset > 0 || length !== undefined
    const headers: Record<string, string> = {}

    if (ranged) {
      headers.range = length !== undefined
        ? `bytes=${offset}-${offset + length - 1}`
        : `bytes=${offset}-`
    }

    try {
      const response = await s3Fetch(storageKey, { method: 'GET', headers })

      if (!response.ok || !response.body) {
        return null
      }

      let sizeBytes = Number(response.headers.get('content-length') ?? '')

      if (ranged) {
        const contentRange = response.headers.get('content-range') ?? ''
        const match = /^bytes\s+\d+-\d+\/(\d+)$/i.exec(contentRange)

        if (match?.[1]) {
          sizeBytes = Number(match[1])
        }
      }

      if (!Number.isFinite(sizeBytes) || sizeBytes < 0) {
        sizeBytes = 0
      }

      return {
        sizeBytes,
        contentType: response.headers.get('content-type') ?? null,
        body: response.body,
        range: ranged
          ? { offset, length: length ?? Math.max(0, sizeBytes - offset) }
          : undefined,
      }
    }
    catch {
      return null
    }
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

      if (options.bucket) {
        try {
          await options.bucket.put(input.storageKey, input.body, {
            httpMetadata: { contentType: input.contentType },
          })

          return { sizeBytes: input.body.byteLength, checksumSha256: null }
        }
        catch (error) {
          // Binding gagal (mis. bucket tidak cocok); coba S3 API bila kredensial ada.
          if (!signer) {
            throw error
          }
        }
      }

      if (!signer) {
        throw new Error('Binding R2 (MEDIA_BUCKET) dan kredensial S3 R2 belum tersedia.')
      }

      const response = await s3Fetch(input.storageKey, {
        method: 'PUT',
        headers: { 'content-type': input.contentType },
        body: input.body,
      })

      if (!response.ok) {
        throw new Error(`Upload ke R2 gagal (${response.status}).`)
      }

      return { sizeBytes: input.body.byteLength, checksumSha256: null }
    },

    async headObject(storageKey: string): Promise<MediaObjectInfo | null> {
      if (!isSafeStorageKey(storageKey)) {
        return null
      }

      if (options.bucket) {
        try {
          const object = await options.bucket.head(storageKey)

          if (object) {
            return {
              sizeBytes: object.size,
              contentType: object.httpMetadata?.contentType ?? null,
            }
          }
        }
        catch {
          // Lanjut ke S3 API di bawah.
        }
      }

      if (!signer) {
        return null
      }

      try {
        const response = await s3Fetch(storageKey, { method: 'HEAD' })

        if (!response.ok) {
          return null
        }

        const length = Number(response.headers.get('content-length') ?? '')

        return {
          sizeBytes: Number.isFinite(length) && length > 0 ? length : 0,
          contentType: response.headers.get('content-type') ?? null,
        }
      }
      catch {
        return null
      }
    },

    async readObject(storageKey: string, readOptions = {}): Promise<MediaReadResult | null> {
      if (!isSafeStorageKey(storageKey)) {
        return null
      }

      const offset = Math.max(0, Math.trunc(readOptions.offset ?? 0))
      const length = readOptions.length === undefined
        ? undefined
        : Math.max(0, Math.trunc(readOptions.length))

      if (options.bucket) {
        try {
          const fromBucket = await readViaBucket(storageKey, offset, length)

          if (fromBucket) {
            return fromBucket
          }
        }
        catch {
          // Lanjut ke S3 API di bawah.
        }
      }

      return await readViaS3(storageKey, offset, length)
    },

    async deleteObject(storageKey: string): Promise<void> {
      if (!isSafeStorageKey(storageKey)) {
        return
      }

      if (options.bucket) {
        try {
          // Satu key saja, tanpa prefix: media lain tidak mungkin ikut terhapus.
          await options.bucket.delete(storageKey)
          return
        }
        catch (error) {
          if (!signer) {
            throw error
          }
        }
      }

      if (!signer) {
        return
      }

      const response = await s3Fetch(storageKey, { method: 'DELETE' })

      if (!response.ok && response.status !== 404) {
        throw new Error(`Gagal menghapus objek R2 (${response.status}).`)
      }
    },

    async getStats(): Promise<{ files?: number, bytes?: number }> {
      // R2 tidak menyediakan hitungan objek tanpa listing seluruh bucket.
      // Statistik ditampilkan dari tabel media_assets (lihat media-service).
      return {}
    },
  }
}
