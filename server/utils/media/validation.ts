import { MEDIA_RULES, resolveMediaKind } from '../admin/validation'
import type { MediaKind } from '../admin/validation'
import { extensionForMime } from './storage-keys'

/** Batas keras: di atas ini selalu ditolak, bahkan untuk video. */
export const MEDIA_ABSOLUTE_MAX_BYTES = MEDIA_RULES.video.maxBytes

export interface MediaRuleViolation {
  code: string
  message: string
  details?: Record<string, unknown>
}

export interface ValidatedUploadRequest {
  kind: MediaKind
  mimeType: string
  extension: string
  maxBytes: number
}

/**
 * Validasi metadata upload SEBELUM presigned URL dibuat.
 *
 * Hanya MIME yang masuk allowlist per jenis yang diterima. Ukuran yang
 * dideklarasikan klien tidak dipercaya untuk keputusan akhir — nilai ini hanya
 * dipakai untuk menolak lebih awal dan menentukan batas presigned POST; ukuran
 * sebenarnya diverifikasi ulang dari storage setelah upload.
 */
export function validateUploadRequest(input: {
  mimeType: string
  sizeBytes?: number
}): { ok: true, value: ValidatedUploadRequest } | { ok: false, error: MediaRuleViolation } {
  const mimeType = (input.mimeType ?? '').trim().toLowerCase()

  if (!mimeType) {
    return {
      ok: false,
      error: { code: 'MEDIA_TYPE_REQUIRED', message: 'Tipe file media tidak dikenali.' },
    }
  }

  const kind = resolveMediaKind(mimeType)

  if (!kind) {
    return {
      ok: false,
      error: {
        code: 'MEDIA_TYPE_UNSUPPORTED',
        message: 'Format file tidak didukung. Gunakan gambar, video, atau audio yang diizinkan.',
      },
    }
  }

  const extension = extensionForMime(mimeType)

  if (!extension) {
    return {
      ok: false,
      error: {
        code: 'MEDIA_TYPE_UNSUPPORTED',
        message: 'Format file tidak didukung. Gunakan gambar, video, atau audio yang diizinkan.',
      },
    }
  }

  const rule = MEDIA_RULES[kind]

  if (input.sizeBytes !== undefined) {
    if (!Number.isFinite(input.sizeBytes) || input.sizeBytes <= 0) {
      return {
        ok: false,
        error: { code: 'MEDIA_EMPTY', message: 'File yang diunggah kosong.' },
      }
    }

    if (input.sizeBytes > rule.maxBytes) {
      return {
        ok: false,
        error: {
          code: 'MEDIA_TOO_LARGE',
          message: `Ukuran file melebihi batas ${Math.round(rule.maxBytes / (1024 * 1024))} MB.`,
          details: { maxBytes: rule.maxBytes },
        },
      }
    }
  }

  return { ok: true, value: { kind, mimeType, extension, maxBytes: rule.maxBytes } }
}

/** Memastikan ukuran objek nyata di storage masih dalam batas jenisnya. */
export function validateStoredSize(kind: MediaKind, sizeBytes: number): MediaRuleViolation | null {
  const rule = MEDIA_RULES[kind]

  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return { code: 'MEDIA_EMPTY', message: 'File yang diunggah kosong.' }
  }

  if (sizeBytes > rule.maxBytes) {
    return {
      code: 'MEDIA_TOO_LARGE',
      message: `Ukuran file melebihi batas ${Math.round(rule.maxBytes / (1024 * 1024))} MB.`,
      details: { maxBytes: rule.maxBytes, actualBytes: sizeBytes },
    }
  }

  return null
}

/** Batas ukuran per jenis untuk dipakai UI (satu sumber kebenaran). */
export function mediaMaxBytesForKind(kind: MediaKind): number {
  return MEDIA_RULES[kind].maxBytes
}
