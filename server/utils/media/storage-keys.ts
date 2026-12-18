import { randomUUID } from 'node:crypto'

/**
 * Key storage selalu dibuat server: `<tahun>/<bulan>/<uuid>.<ext>`.
 * Nama file asli tidak pernah menjadi bagian dari path sehingga karakter aneh,
 * unicode, atau `../` dari pengguna tidak bisa menyentuh filesystem.
 */
const SAFE_KEY_PATTERN = /^\d{4}\/\d{2}\/[a-f0-9-]{36}\.[a-z0-9]{2,5}$/

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'video/ogg': 'ogv',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
}

const EXTENSION_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  ogv: 'video/ogg',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
}

export function extensionForMime(mimeType: string): string | null {
  return MIME_EXTENSIONS[mimeType.trim().toLowerCase()] ?? null
}

export function mimeForExtension(extension: string): string | null {
  return EXTENSION_MIME[extension.trim().toLowerCase()] ?? null
}

/** Key baru dengan UUID acak; `extension` wajib berasal dari MIME yang divalidasi. */
export function buildStorageKey(extension: string, now = new Date()): string {
  const folder = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}`
  return `${folder}/${randomUUID()}.${extension}`
}

/**
 * Key hanya sah bila berbentuk hasil `buildStorageKey`. Dipakai sebelum
 * membaca/menghapus objek agar request tidak bisa menunjuk path arbitrer.
 */
export function isSafeStorageKey(storageKey: string): boolean {
  return SAFE_KEY_PATTERN.test(storageKey)
}

/** Prefix publik lama; dipertahankan agar URL media yang sudah beredar tetap hidup. */
export const MEDIA_PUBLIC_PREFIX = '/api/v1/media/'

/** URL publik relatif terhadap origin aplikasi. */
export function publicUrlForStorageKey(storageKey: string): string {
  return `${MEDIA_PUBLIC_PREFIX}${storageKey}`
}

/** Mengambil storage key dari URL media lama (`/api/v1/media/<key>`). */
export function storageKeyFromPublicUrl(url: string): string | null {
  const trimmed = url.trim()

  if (!trimmed.startsWith(MEDIA_PUBLIC_PREFIX)) {
    return null
  }

  const key = trimmed.slice(MEDIA_PUBLIC_PREFIX.length).split('?')[0]?.split('#')[0] ?? ''
  const decoded = (() => {
    try {
      return decodeURIComponent(key)
    }
    catch {
      return ''
    }
  })()

  return isSafeStorageKey(decoded) ? decoded : null
}
