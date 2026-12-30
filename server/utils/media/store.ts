import path from 'node:path'
import type { H3Event } from 'h3'
import { createFilesystemMediaStore } from './filesystem-store'
import type { R2BucketLike } from './r2-store'
import { canPresignUploads, createR2MediaStore } from './r2-store'
import type { MediaStorageDriver, MediaStore, MediaStoreSummary } from './types'

/**
 * Konfigurasi media. Semua nilai default aman untuk development lokal:
 * tanpa kredensial R2, driver otomatis jatuh ke filesystem.
 */
interface MediaRuntimeConfig {
  driver?: string
  uploadDir?: string
  r2?: {
    accountId?: string
    bucketName?: string
    accessKeyId?: string
    secretAccessKey?: string
    publicBaseUrl?: string
    presignExpiresSeconds?: number
    uploadTtlSeconds?: number
  }
}

const MEDIA_BUCKET_BINDING = 'MEDIA_BUCKET'
const DEFAULT_PRESIGN_EXPIRES_SECONDS = 300
const DEFAULT_UPLOAD_TTL_SECONDS = 30 * 60

const globalForMedia = globalThis as typeof globalThis & {
  __env__?: Record<string, unknown>
}

/** Aman dipanggil di luar konteks Nitro (test/script). */
function readMediaRuntimeConfig(): MediaRuntimeConfig {
  try {
    if (typeof useRuntimeConfig === 'function') {
      return (useRuntimeConfig() as { media?: MediaRuntimeConfig }).media ?? {}
    }
  }
  catch {
    // Fallback ke environment variable di bawah.
  }

  return {}
}

function envValue(...keys: string[]): string {
  for (const key of keys) {
    const value = (process.env[key] ?? '').trim()

    if (value) {
      return value
    }
  }

  return ''
}

/**
 * Binding R2 tersedia lewat `env` Worker. Nitro menaruhnya di
 * `event.context._platform.cloudflare.env` (per request) dan `globalThis.__env__`
 * (module handler). Keduanya dibaca agar berfungsi di `wrangler dev` maupun
 * production.
 */
export function getR2BucketBinding(event?: H3Event | null): R2BucketLike | null {
  const fromGlobal = globalForMedia.__env__?.[MEDIA_BUCKET_BINDING]

  if (fromGlobal && typeof fromGlobal === 'object') {
    return fromGlobal as R2BucketLike
  }

  const platformEnv = (event?.context as {
    _platform?: { cloudflare?: { env?: Record<string, unknown> } }
  } | undefined)?._platform?.cloudflare?.env
  const fromEvent = platformEnv?.[MEDIA_BUCKET_BINDING]

  if (fromEvent && typeof fromEvent === 'object') {
    return fromEvent as R2BucketLike
  }

  return null
}

export interface ResolvedMediaConfig {
  driver: MediaStorageDriver
  presignedUploads: boolean
  uploadDir: string
  r2: {
    accountId: string
    bucketName: string
    accessKeyId: string
    secretAccessKey: string
    publicBaseUrl: string
    presignExpiresSeconds: number
    uploadTtlSeconds: number
  }
  /** Daftar variabel yang belum diisi; dipakai pesan error yang jelas. */
  missingR2Settings: string[]
}

/**
 * Menentukan driver aktif.
 *
 * `MEDIA_DRIVER`/`NUXT_MEDIA_DRIVER`:
 * - `filesystem` → selalu lokal (berguna untuk dev tanpa R2);
 * - `r2` → wajib R2; error jelas bila kredensial/binding belum diisi;
 * - `auto`/kosong → R2 bila binding atau kredensial S3 R2 tersedia, jika tidak filesystem.
 */
export function resolveMediaConfig(event?: H3Event | null): ResolvedMediaConfig {
  const config = readMediaRuntimeConfig()
  const r2 = config.r2 ?? {}

  const r2Settings = {
    accountId: envValue('MEDIA_R2_ACCOUNT_ID', 'NUXT_MEDIA_R2_ACCOUNT_ID') || (r2.accountId ?? '').trim(),
    bucketName: envValue('MEDIA_R2_BUCKET', 'NUXT_MEDIA_R2_BUCKET') || (r2.bucketName ?? '').trim(),
    accessKeyId: envValue('MEDIA_R2_ACCESS_KEY_ID', 'NUXT_MEDIA_R2_ACCESS_KEY_ID') || (r2.accessKeyId ?? '').trim(),
    secretAccessKey: envValue('MEDIA_R2_SECRET_ACCESS_KEY', 'NUXT_MEDIA_R2_SECRET_ACCESS_KEY') || (r2.secretAccessKey ?? '').trim(),
    publicBaseUrl: envValue('MEDIA_R2_PUBLIC_BASE_URL', 'NUXT_MEDIA_R2_PUBLIC_BASE_URL') || (r2.publicBaseUrl ?? '').trim(),
    presignExpiresSeconds: Number(
      envValue('MEDIA_R2_PRESIGN_EXPIRES_SECONDS') || r2.presignExpiresSeconds || DEFAULT_PRESIGN_EXPIRES_SECONDS,
    ),
    uploadTtlSeconds: Number(
      envValue('MEDIA_UPLOAD_TTL_SECONDS') || r2.uploadTtlSeconds || DEFAULT_UPLOAD_TTL_SECONDS,
    ),
  }

  const missingR2Settings: string[] = []

  if (!r2Settings.accountId) missingR2Settings.push('MEDIA_R2_ACCOUNT_ID')
  if (!r2Settings.bucketName) missingR2Settings.push('MEDIA_R2_BUCKET')
  if (!r2Settings.accessKeyId) missingR2Settings.push('MEDIA_R2_ACCESS_KEY_ID')
  if (!r2Settings.secretAccessKey) missingR2Settings.push('MEDIA_R2_SECRET_ACCESS_KEY')

  const requestedDriver = (
    envValue('MEDIA_DRIVER', 'NUXT_MEDIA_DRIVER') || (config.driver ?? 'auto')
  ).trim().toLowerCase()

  const bucket = getR2BucketBinding(event)
  const presignReady = canPresignUploads({
    accountId: r2Settings.accountId,
    bucketName: r2Settings.bucketName,
    accessKeyId: r2Settings.accessKeyId,
    secretAccessKey: r2Settings.secretAccessKey,
  })

  let driver: MediaStorageDriver

  if (requestedDriver === 'filesystem') {
    driver = 'filesystem'
  }
  else if (requestedDriver === 'r2') {
    driver = 'r2'
  }
  else {
    // Kredensial S3 R2 saja sudah cukup: operasi baca/tulis memakai binding
    // bila tersedia, atau fallback S3 API bila binding tidak terpasang.
    driver = presignReady || bucket ? 'r2' : 'filesystem'
  }

  const uploadDir = envValue('MEDIA_UPLOAD_DIR', 'NUXT_MEDIA_UPLOAD_DIR')
    || (config.uploadDir ?? '').trim()
    || '.data/uploads'

  return {
    driver,
    presignedUploads: driver === 'r2' && presignReady,
    uploadDir: path.resolve(process.cwd(), uploadDir),
    r2: r2Settings,
    missingR2Settings,
  }
}

function createStoreFor(config: ResolvedMediaConfig, event?: H3Event | null): MediaStore {
  if (config.driver === 'r2') {
    return createR2MediaStore({
      bucket: getR2BucketBinding(event),
      accountId: config.r2.accountId,
      bucketName: config.r2.bucketName,
      accessKeyId: config.r2.accessKeyId,
      secretAccessKey: config.r2.secretAccessKey,
      publicBaseUrl: config.r2.publicBaseUrl,
      presignExpiresSeconds: config.r2.presignExpiresSeconds,
    })
  }

  return createFilesystemMediaStore({ root: config.uploadDir })
}

/**
 * MediaStore untuk request aktif. Di Workers store dibuat per request agar
 * binding `MEDIA_BUCKET` selalu berasal dari request tersebut; di Node dibuat
 * sekali per proses karena tidak ada binding.
 */
export function getMediaStore(event?: H3Event | null): MediaStore {
  const config = resolveMediaConfig(event)

  if (config.driver === 'r2') {
    return createStoreFor(config, event)
  }

  const globalStore = globalForMedia as typeof globalForMedia & {
    __kathaMediaStore?: MediaStore
  }

  if (!globalStore.__kathaMediaStore) {
    globalStore.__kathaMediaStore = createStoreFor(config, event)
  }

  return globalStore.__kathaMediaStore
}

/** Store untuk key tertentu, mengikuti driver yang tercatat pada metadata. */
export function getMediaStoreForDriver(
  driver: MediaStorageDriver | null | undefined,
  event?: H3Event | null,
): MediaStore {
  const config = resolveMediaConfig(event)

  // Aset lama (filesystem) harus tetap terbaca walau produksi sudah pindah ke R2.
  if (driver === 'filesystem') {
    return createFilesystemMediaStore({ root: config.uploadDir })
  }

  if (driver === 'r2') {
    return createR2MediaStore({
      bucket: getR2BucketBinding(event),
      accountId: config.r2.accountId,
      bucketName: config.r2.bucketName,
      accessKeyId: config.r2.accessKeyId,
      secretAccessKey: config.r2.secretAccessKey,
      publicBaseUrl: config.r2.publicBaseUrl,
      presignExpiresSeconds: config.r2.presignExpiresSeconds,
    })
  }

  return getMediaStore(event)
}

export async function getMediaStoreSummary(event?: H3Event | null): Promise<MediaStoreSummary> {
  const store = getMediaStore(event)
  const summary: MediaStoreSummary = {
    driver: store.driver,
    presignedUploads: store.supportsPresignedUpload,
  }

  if (store.driver === 'filesystem') {
    const stats = await (store as MediaStore & {
      getStats: () => Promise<{ files: number, bytes: number }>
    }).getStats()
    summary.files = stats.files
    summary.bytes = stats.bytes
  }

  return summary
}

/** Konfigurasi yang aman ditampilkan ke admin (tanpa secret). */
export function describeMediaConfig(event?: H3Event | null): {
  driver: MediaStorageDriver
  presignedUploads: boolean
  bucketName: string | null
  publicBaseUrl: string | null
  missingSettings: string[]
} {
  const config = resolveMediaConfig(event)

  return {
    driver: config.driver,
    presignedUploads: config.presignedUploads,
    bucketName: config.r2.bucketName || null,
    publicBaseUrl: config.r2.publicBaseUrl || null,
    missingSettings: config.missingR2Settings,
  }
}

export { DEFAULT_PRESIGN_EXPIRES_SECONDS, DEFAULT_UPLOAD_TTL_SECONDS }
