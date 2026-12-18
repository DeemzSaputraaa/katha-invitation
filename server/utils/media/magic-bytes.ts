import type { MediaKind } from '../admin/validation'

/**
 * Deteksi tipe file dari magic bytes.
 *
 * Tujuan utama bukan "menebak MIME dengan sempurna", tetapi menolak metadata
 * palsu: file teks/HTML/arsip yang diklaim `image/png` tidak boleh lolos hanya
 * karena header `Content-Type` dari browser bisa diubah siapa saja.
 *
 * Setiap kandidat dicocokkan dengan MIME yang dideklarasikan klien. Bila tidak
 * ada kandidat yang cocok, upload ditolak.
 */

export interface SniffResult {
  mimeType: string
  kind: MediaKind
  /** Container yang terdeteksi, mis. `ftyp` untuk MP4/QuickTime/M4A. */
  container: string
}

/** Jumlah byte yang perlu dibaca untuk mengenali semua format yang didukung. */
export const MAGIC_BYTES_PROBE_SIZE = 64

const ISO_BMFF_BRANDS: Record<string, { mimeType: string, kind: MediaKind }> = {
  avif: { mimeType: 'image/avif', kind: 'image' },
  avis: { mimeType: 'image/avif', kind: 'image' },
  // MP4 video (brand umum yang dipakai encoder/kamera/HP).
  isom: { mimeType: 'video/mp4', kind: 'video' },
  iso2: { mimeType: 'video/mp4', kind: 'video' },
  iso4: { mimeType: 'video/mp4', kind: 'video' },
  iso5: { mimeType: 'video/mp4', kind: 'video' },
  iso6: { mimeType: 'video/mp4', kind: 'video' },
  mp41: { mimeType: 'video/mp4', kind: 'video' },
  mp42: { mimeType: 'video/mp4', kind: 'video' },
  avc1: { mimeType: 'video/mp4', kind: 'video' },
  dash: { mimeType: 'video/mp4', kind: 'video' },
  M4V: { mimeType: 'video/mp4', kind: 'video' },
  // QuickTime.
  qt: { mimeType: 'video/quicktime', kind: 'video' },
  // M4A audio (brand khusus audio).
  M4A: { mimeType: 'audio/mp4', kind: 'audio' },
  M4B: { mimeType: 'audio/mp4', kind: 'audio' },
  M4P: { mimeType: 'audio/mp4', kind: 'audio' },
  // HEIC/HEIF tidak diizinkan (tidak didukung semua browser) → tidak dipetakan.
}

function ascii(bytes: Uint8Array, start: number, end: number): string {
  return String.fromCharCode(...bytes.subarray(start, end))
}

function startsWith(bytes: Uint8Array, signature: readonly number[]): boolean {
  if (bytes.length < signature.length) {
    return false
  }

  return signature.every((value, index) => bytes[index] === value)
}

function detectIsoBmff(bytes: Uint8Array): SniffResult | null {
  if (bytes.length < 12 || ascii(bytes, 4, 8) !== 'ftyp') {
    return null
  }

  // Brand 4 karakter sering di-pad spasi ('qt  ', 'M4A '), jadi di-trim dulu.
  const majorBrand = ascii(bytes, 8, 12).trim()
  const mapped = ISO_BMFF_BRANDS[majorBrand]

  if (mapped) {
    return { ...mapped, container: 'ftyp' }
  }

  // Brand tak dikenal: cari di compatible brands (offset 16 ke atas) agar
  // file hasil encoder yang memakai brand minor tetap dikenali.
  for (let offset = 16; offset + 4 <= Math.min(bytes.length, 64); offset += 4) {
    const brand = ascii(bytes, offset, offset + 4).trim()
    const compatible = ISO_BMFF_BRANDS[brand]

    if (compatible) {
      return { ...compatible, container: 'ftyp' }
    }
  }

  return null
}

function detectMp3(bytes: Uint8Array): boolean {
  if (ascii(bytes, 0, 3) === 'ID3') {
    return true
  }

  // Frame sync MPEG audio: 11 bit pertama bernilai 1.
  return bytes.length >= 2 && bytes[0] === 0xFF && (bytes[1]! & 0xE0) === 0xE0
}

/**
 * Mengembalikan seluruh kandidat tipe yang mungkin untuk isi file.
 * Pemanggil memilih kandidat yang cocok dengan MIME deklarasi klien.
 */
export function detectMediaCandidates(bytes: Uint8Array): SniffResult[] {
  const candidates: SniffResult[] = []

  if (startsWith(bytes, [0xFF, 0xD8, 0xFF])) {
    candidates.push({ mimeType: 'image/jpeg', kind: 'image', container: 'jpeg' })
  }

  if (startsWith(bytes, [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])) {
    candidates.push({ mimeType: 'image/png', kind: 'image', container: 'png' })
  }

  if (ascii(bytes, 0, 4) === 'GIF8') {
    candidates.push({ mimeType: 'image/gif', kind: 'image', container: 'gif' })
  }

  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP') {
    candidates.push({ mimeType: 'image/webp', kind: 'image', container: 'riff-webp' })
  }

  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WAVE') {
    candidates.push({ mimeType: 'audio/wav', kind: 'audio', container: 'riff-wav' })
  }

  if (startsWith(bytes, [0x1A, 0x45, 0xDF, 0xA3])) {
    // EBML: WebM dan Matroska berbagi header; DocType ada di dalam segmen.
    candidates.push({ mimeType: 'video/webm', kind: 'video', container: 'ebml' })
  }

  if (ascii(bytes, 0, 4) === 'OggS') {
    // Ogg dipakai audio (Vorbis/Opus) maupun video (Theora).
    candidates.push({ mimeType: 'audio/ogg', kind: 'audio', container: 'ogg' })
    candidates.push({ mimeType: 'video/ogg', kind: 'video', container: 'ogg' })
  }

  const isoBmff = detectIsoBmff(bytes)

  if (isoBmff) {
    candidates.push(isoBmff)
  }

  if (detectMp3(bytes)) {
    candidates.push({ mimeType: 'audio/mpeg', kind: 'audio', container: 'mpeg-audio' })
  }

  return candidates
}

/**
 * Memastikan isi file benar-benar sesuai MIME yang dideklarasikan.
 * Mengembalikan kandidat yang cocok, atau null bila tidak ada yang cocok.
 */
export function verifyMagicBytes(bytes: Uint8Array, declaredMimeType: string): SniffResult | null {
  if (bytes.length === 0) {
    return null
  }

  const declared = declaredMimeType.trim().toLowerCase()
  const candidates = detectMediaCandidates(bytes)

  // Alias MIME yang setara secara teknis.
  const aliases = new Set<string>([declared])

  if (declared === 'audio/mp3') aliases.add('audio/mpeg')
  if (declared === 'audio/x-wav') aliases.add('audio/wav')

  return candidates.find(candidate => aliases.has(candidate.mimeType)) ?? null
}
