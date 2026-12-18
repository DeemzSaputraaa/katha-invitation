/**
 * Kompresi gambar di sisi browser sebelum upload.
 *
 * Tujuan: gambar JPG/JPEG/PNG berukuran besar (> 1 MB) diubah menjadi WebP
 * yang jauh lebih ringan supaya halaman undangan tidak berat saat dibuka tamu.
 *
 * Aturan penting:
 * - Hanya menyentuh `image/jpeg` dan `image/png` (GIF tidak diubah agar
 *   animasinya tidak hilang; WebP/AVIF sudah efisien).
 * - Kompresi bersifat "best effort": bila browser tidak mendukung encode WebP
 *   atau proses gagal, file asli dikembalikan apa adanya sehingga upload tidak
 *   pernah terblokir.
 * - Hasil hanya dipakai bila ukurannya benar-benar lebih kecil dari aslinya.
 */

/** File gambar di atas ukuran ini otomatis dikompres ke WebP. */
export const IMAGE_COMPRESS_THRESHOLD_BYTES = 1024 * 1024

/**
 * Batas ukuran file sumber gambar yang masih diterima sebelum dikompres.
 *
 * File sumber hanya hidup di browser — yang dikirim ke storage adalah hasil
 * kompres WebP (jauh lebih kecil). Batas server untuk gambar tetap 8 MB.
 */
export const IMAGE_SOURCE_MAX_BYTES = 25 * 1024 * 1024

/** Batas sisi terpanjang hasil kompres (piksel); gambar lebih besar diperkecil proporsional. */
export const IMAGE_COMPRESS_MAX_DIMENSION = 2560

/** Target ukuran hasil kompres; kualitas diturunkan bertahap sampai mendekati angka ini. */
export const IMAGE_COMPRESS_TARGET_BYTES = 700 * 1024

/** Batas keras ukuran hasil kompres (sama dengan batas gambar di server). */
export const IMAGE_COMPRESS_MAX_RESULT_BYTES = 8 * 1024 * 1024

/** Batas jumlah putaran perkecil dimensi bila hasil masih melebihi batas keras. */
const MAX_SHRINK_ROUNDS = 4

/** Tingkatan kualitas WebP yang dicoba berurutan (0–1). */
export const WEBP_QUALITY_STEPS = [0.85, 0.72, 0.6] as const

const COMPRESSIBLE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/jpg'])
const COMPRESSIBLE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png'])

/** MIME yang tidak informatif (browser kadang mengosongkan / memakai octet-stream). */
const GENERIC_MIME_TYPES = new Set(['', 'application/octet-stream'])

export interface CompressibleImageLike {
  type: string
  name: string
  size: number
}

export interface CompressImageOptions {
  thresholdBytes?: number
  maxDimension?: number
  targetBytes?: number
  qualitySteps?: readonly number[]
  /**
   * Batas keras ukuran hasil (default: batas server untuk gambar, 8 MB).
   * Bila hasil WebP masih melebihi batas ini, dimensi diperkecil lagi bertahap.
   */
  maxResultBytes?: number
}

export interface CompressImageResult {
  file: File
  /** True bila byte file benar-benar diganti hasil WebP. */
  compressed: boolean
  originalBytes: number
  finalBytes: number
}

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot === -1 ? '' : name.slice(dot + 1).trim().toLowerCase()
}

/**
 * Apakah file ini bertipe gambar yang boleh dikonversi ke WebP.
 * Bila MIME dari browser kosong/tidak informatif, ekstensi nama file dipakai
 * sebagai cadangan (mis. file `.jpg` yang dilaporkan `application/octet-stream`).
 */
export function isCompressibleImage(file: Pick<CompressibleImageLike, 'type' | 'name'>): boolean {
  const type = (file.type ?? '').trim().toLowerCase()

  if (type && !GENERIC_MIME_TYPES.has(type)) {
    return COMPRESSIBLE_MIME_TYPES.has(type)
  }

  return COMPRESSIBLE_EXTENSIONS.has(extensionOf(file.name))
}

/** True bila file harus dikompres: JPG/PNG dan ukurannya melebihi ambang. */
export function shouldCompressImage(
  file: CompressibleImageLike,
  thresholdBytes: number = IMAGE_COMPRESS_THRESHOLD_BYTES,
): boolean {
  return isCompressibleImage(file) && file.size > thresholdBytes
}

/**
 * Batas ukuran file sumber yang boleh dipilih di UI.
 *
 * JPG/PNG boleh lebih besar dari batas server karena akan dikompres menjadi
 * WebP di browser sebelum dikirim; format lain (GIF/WebP/AVIF) tetap memakai
 * batas server apa adanya.
 */
export function imageSourceLimitBytes(
  file: Pick<CompressibleImageLike, 'type' | 'name'>,
  serverMaxBytes: number,
): number {
  return isCompressibleImage(file) ? Math.max(serverMaxBytes, IMAGE_SOURCE_MAX_BYTES) : serverMaxBytes
}

/** Nama file hasil kompres: ekstensi diganti `.webp`, nama dasar dipertahankan. */
export function webpFileName(name: string): string {
  const trimmed = (name ?? '').trim()
  const dot = trimmed.lastIndexOf('.')
  const base = dot > 0 ? trimmed.slice(0, dot) : dot === 0 ? '' : trimmed
  return `${base.trim() || 'gambar'}.webp`
}

/** Perkecil dimensi secara proporsional agar sisi terpanjang <= `maxDimension`. */
export function fitWithinMaxDimension(
  width: number,
  height: number,
  maxDimension: number = IMAGE_COMPRESS_MAX_DIMENSION,
): { width: number, height: number } {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return { width: 0, height: 0 }
  }

  const longest = Math.max(width, height)

  if (!Number.isFinite(maxDimension) || maxDimension <= 0 || longest <= maxDimension) {
    return { width: Math.round(width), height: Math.round(height) }
  }

  const scale = maxDimension / longest

  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

interface DecodedImage {
  source: CanvasImageSource
  width: number
  height: number
  release: () => void
}

/** Decode file menjadi sumber gambar untuk canvas; null bila tidak didukung. */
async function decodeImage(file: File): Promise<DecodedImage | null> {
  if (typeof createImageBitmap === 'function') {
    try {
      // `createImageBitmap` menerapkan orientasi EXIF secara default, sehingga
      // foto HP yang miring tetap tampil benar setelah dikonversi.
      const bitmap = await createImageBitmap(file)
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      }
    }
    catch {
      // Beberapa browser gagal decode lewat createImageBitmap; coba jalur <img>.
    }
  }

  if (typeof Image === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return null
  }

  const objectUrl = URL.createObjectURL(file)

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error('Gambar tidak dapat dibaca.'))
      element.src = objectUrl
    })

    return {
      source: image,
      width: image.naturalWidth || image.width,
      height: image.naturalHeight || image.height,
      release: () => URL.revokeObjectURL(objectUrl),
    }
  }
  catch {
    URL.revokeObjectURL(objectUrl)
    return null
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob(blob => resolve(blob), type, quality)
    }
    catch {
      resolve(null)
    }
  })
}

function unchanged(file: File): CompressImageResult {
  return { file, compressed: false, originalBytes: file.size, finalBytes: file.size }
}

/**
 * Kompres gambar JPG/PNG besar menjadi WebP.
 *
 * Selalu resolve: bila kompresi tidak memungkinkan (browser tanpa encoder
 * WebP, gambar gagal di-decode, atau hasilnya tidak lebih kecil), file asli
 * dikembalikan dengan `compressed: false`.
 */
export async function compressImageIfNeeded(
  file: File,
  options: CompressImageOptions = {},
): Promise<CompressImageResult> {
  const thresholdBytes = options.thresholdBytes ?? IMAGE_COMPRESS_THRESHOLD_BYTES
  const maxDimension = options.maxDimension ?? IMAGE_COMPRESS_MAX_DIMENSION
  const targetBytes = options.targetBytes ?? IMAGE_COMPRESS_TARGET_BYTES
  const qualitySteps = options.qualitySteps ?? WEBP_QUALITY_STEPS
  const maxResultBytes = options.maxResultBytes ?? IMAGE_COMPRESS_MAX_RESULT_BYTES

  if (!shouldCompressImage(file, thresholdBytes)) {
    return unchanged(file)
  }

  if (typeof document === 'undefined') {
    return unchanged(file)
  }

  let decoded: DecodedImage | null = null

  try {
    decoded = await decodeImage(file)

    if (!decoded || decoded.width <= 0 || decoded.height <= 0) {
      return unchanged(file)
    }

    let size = fitWithinMaxDimension(decoded.width, decoded.height, maxDimension)
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')

    if (!context) {
      return unchanged(file)
    }

    let best: Blob | null = null

    for (let round = 0; round <= MAX_SHRINK_ROUNDS; round++) {
      canvas.width = size.width
      canvas.height = size.height
      context.drawImage(decoded.source, 0, 0, canvas.width, canvas.height)

      best = null

      for (const quality of qualitySteps) {
        const blob = await canvasToBlob(canvas, 'image/webp', quality)

        if (!blob) {
          break
        }

        // Browser tanpa encoder WebP mengembalikan PNG; jangan pakai hasil itu.
        if (blob.type !== 'image/webp') {
          best = null
          break
        }

        if (!best || blob.size < best.size) {
          best = blob
        }

        if (blob.size <= targetBytes) {
          break
        }
      }

      // Hasil sudah di bawah batas keras → selesai.
      if (!best || best.size <= maxResultBytes) {
        break
      }

      // Masih terlalu besar (mis. PNG ber-noise tinggi): perkecil dimensi 25%.
      const nextWidth = Math.round(size.width * 0.75)
      const nextHeight = Math.round(size.height * 0.75)

      if (nextWidth < 1 || nextHeight < 1) {
        break
      }

      size = { width: nextWidth, height: nextHeight }
    }

    if (!best || best.size >= file.size || best.size > maxResultBytes) {
      return unchanged(file)
    }

    const compressedFile = new File([best], webpFileName(file.name), {
      type: 'image/webp',
      lastModified: Date.now(),
    })

    return {
      file: compressedFile,
      compressed: true,
      originalBytes: file.size,
      finalBytes: compressedFile.size,
    }
  }
  catch {
    return unchanged(file)
  }
  finally {
    decoded?.release()
  }
}
