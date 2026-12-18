import { describe, expect, it } from 'vitest'
import {
  buildStorageKey,
  extensionForMime,
  isSafeStorageKey,
  MEDIA_PUBLIC_PREFIX,
  mimeForExtension,
  publicUrlForStorageKey,
  storageKeyFromPublicUrl,
} from '../../server/utils/media/storage-keys'
import {
  mediaMaxBytesForKind,
  validateStoredSize,
  validateUploadRequest,
} from '../../server/utils/media/validation'

describe('storage key media', () => {
  it('membuat key bertanggal dengan UUID dan ekstensi aman', () => {
    const key = buildStorageKey('webp', new Date('2026-12-13T00:00:00Z'))
    expect(key).toMatch(/^2026\/12\/[a-f0-9-]{36}\.webp$/)
    expect(isSafeStorageKey(key)).toBe(true)
  })

  it('menolak key yang bisa keluar dari root storage', () => {
    const dangerous = [
      '../etc/passwd',
      '2026/12/../../secret.jpg',
      '/etc/passwd',
      '2026/12/not-a-uuid.jpg',
      '2026/12/123e4567-e89b-12d3-a456-426614174000.JPG',
      '2026/12/123e4567-e89b-12d3-a456-426614174000.jpg?x=1',
      '2026\\12\\123e4567-e89b-12d3-a456-426614174000.jpg',
      '',
    ]

    for (const key of dangerous) {
      expect(isSafeStorageKey(key)).toBe(false)
    }
  })

  it('memetakan MIME ke ekstensi dan sebaliknya', () => {
    expect(extensionForMime('image/jpeg')).toBe('jpg')
    expect(extensionForMime('video/quicktime')).toBe('mov')
    expect(extensionForMime('audio/mp3')).toBe('mp3')
    expect(extensionForMime('application/zip')).toBeNull()
    expect(mimeForExtension('webp')).toBe('image/webp')
    expect(mimeForExtension('unknown')).toBeNull()
  })

  it('mempertahankan URL media lama dan bisa mengembalikannya ke key', () => {
    const key = buildStorageKey('jpg')
    const url = publicUrlForStorageKey(key)

    expect(url).toBe(`${MEDIA_PUBLIC_PREFIX}${key}`)
    expect(storageKeyFromPublicUrl(url)).toBe(key)
    // Query string dari URL lama tetap bisa diparse.
    expect(storageKeyFromPublicUrl(`${url}?v=2`)).toBe(key)
  })

  it('menolak URL asing atau key tidak aman', () => {
    expect(storageKeyFromPublicUrl('https://example.com/foto.jpg')).toBeNull()
    expect(storageKeyFromPublicUrl('/api/v1/media/../../etc/passwd')).toBeNull()
    expect(storageKeyFromPublicUrl('/images/gallery/berdua1.jpg')).toBeNull()
  })
})

describe('validasi upload media', () => {
  it('menerima MIME yang diizinkan beserta batas ukurannya', () => {
    const result = validateUploadRequest({ mimeType: 'image/png', sizeBytes: 1024 })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.kind).toBe('image')
      expect(result.value.extension).toBe('png')
      expect(result.value.maxBytes).toBe(mediaMaxBytesForKind('image'))
    }
  })

  it('menolak MIME di luar allowlist', () => {
    for (const mimeType of ['application/pdf', 'text/html', 'image/svg+xml', 'video/x-msvideo', '']) {
      const result = validateUploadRequest({ mimeType })
      expect(result.ok).toBe(false)
    }
  })

  it('menolak file kosong dan file melebihi batas', () => {
    expect(validateUploadRequest({ mimeType: 'image/png', sizeBytes: 0 }).ok).toBe(false)
    expect(
      validateUploadRequest({
        mimeType: 'image/png',
        sizeBytes: mediaMaxBytesForKind('image') + 1,
      }).ok,
    ).toBe(false)
  })

  it('menerima ukuran tepat pada batas maksimum', () => {
    const max = mediaMaxBytesForKind('video')
    expect(validateUploadRequest({ mimeType: 'video/mp4', sizeBytes: max }).ok).toBe(true)
    expect(validateUploadRequest({ mimeType: 'video/mp4', sizeBytes: max + 1 }).ok).toBe(false)
  })

  it('memvalidasi ukuran objek nyata di storage', () => {
    expect(validateStoredSize('image', 0)).toMatchObject({ code: 'MEDIA_EMPTY' })
    expect(validateStoredSize('image', mediaMaxBytesForKind('image') + 1))
      .toMatchObject({ code: 'MEDIA_TOO_LARGE' })
    expect(validateStoredSize('image', 1024)).toBeNull()
  })
})
