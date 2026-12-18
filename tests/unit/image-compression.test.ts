import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  compressImageIfNeeded,
  fitWithinMaxDimension,
  IMAGE_COMPRESS_MAX_DIMENSION,
  IMAGE_COMPRESS_THRESHOLD_BYTES,
  IMAGE_SOURCE_MAX_BYTES,
  imageSourceLimitBytes,
  isCompressibleImage,
  shouldCompressImage,
  WEBP_QUALITY_STEPS,
  webpFileName,
} from '../../app/utils/image-compression'

/**
 * Regression test kompresi gambar sebelum upload.
 *
 * Aturan yang dijaga:
 * - hanya JPG/JPEG/PNG di atas 1 MB yang dikonversi ke WebP;
 * - GIF (animasi), WebP, dan AVIF tidak pernah disentuh;
 * - nama file mempertahankan nama dasar dan berganti ekstensi `.webp`;
 * - dimensi diperkecil proporsional, tidak pernah melebihi batas;
 * - kompresi bersifat best effort: di lingkungan tanpa DOM (server/SSR) file
 *   asli dikembalikan apa adanya, tidak pernah melempar error.
 */

const ONE_MB = 1024 * 1024

function fakeFile(name: string, type: string, size: number): File {
  const file = new File([new Uint8Array(1)], name, { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

describe('deteksi gambar yang boleh dikompres', () => {
  it('menerima JPG/JPEG/PNG', () => {
    expect(isCompressibleImage({ type: 'image/jpeg', name: 'a.jpg' })).toBe(true)
    expect(isCompressibleImage({ type: 'image/png', name: 'a.png' })).toBe(true)
    expect(isCompressibleImage({ type: 'IMAGE/JPEG', name: 'a.JPG' })).toBe(true)
  })

  it('menolak format yang tidak boleh diubah', () => {
    expect(isCompressibleImage({ type: 'image/gif', name: 'a.gif' })).toBe(false)
    expect(isCompressibleImage({ type: 'image/webp', name: 'a.webp' })).toBe(false)
    expect(isCompressibleImage({ type: 'image/avif', name: 'a.avif' })).toBe(false)
    expect(isCompressibleImage({ type: 'video/mp4', name: 'a.mp4' })).toBe(false)
    expect(isCompressibleImage({ type: 'audio/mpeg', name: 'a.mp3' })).toBe(false)
  })

  it('memakai ekstensi bila MIME dari browser kosong/tidak informatif', () => {
    expect(isCompressibleImage({ type: '', name: 'foto.jpeg' })).toBe(true)
    expect(isCompressibleImage({ type: 'application/octet-stream', name: 'foto.png' })).toBe(true)
    expect(isCompressibleImage({ type: 'application/octet-stream', name: 'anim.gif' })).toBe(false)
    expect(isCompressibleImage({ type: '', name: 'tanpa-ekstensi' })).toBe(false)
  })
})

describe('ambang ukuran 1 MB', () => {
  it('hanya mengompres bila lebih dari 1 MB', () => {
    const jpg = { type: 'image/jpeg', name: 'a.jpg', size: ONE_MB }
    expect(shouldCompressImage(jpg)).toBe(false)
    expect(shouldCompressImage({ ...jpg, size: ONE_MB + 1 })).toBe(true)
    expect(shouldCompressImage({ type: 'image/png', name: 'a.png', size: 3 * ONE_MB })).toBe(true)
    expect(shouldCompressImage({ type: 'image/gif', name: 'a.gif', size: 3 * ONE_MB })).toBe(false)
    expect(IMAGE_COMPRESS_THRESHOLD_BYTES).toBe(ONE_MB)
  })
})

describe('nama file hasil kompres', () => {
  it('mengganti ekstensi menjadi .webp dan mempertahankan nama dasar', () => {
    expect(webpFileName('foto prewedding.jpg')).toBe('foto prewedding.webp')
    expect(webpFileName('FOTO.PNG')).toBe('FOTO.webp')
    expect(webpFileName('a.b.c.jpeg')).toBe('a.b.c.webp')
  })

  it('tetap menghasilkan nama yang aman untuk nama aneh', () => {
    expect(webpFileName('')).toBe('gambar.webp')
    expect(webpFileName('   ')).toBe('gambar.webp')
    expect(webpFileName('.jpg')).toBe('gambar.webp')
  })
})

describe('penskalaan dimensi', () => {
  it('tidak mengubah gambar yang sudah di bawah batas', () => {
    expect(fitWithinMaxDimension(1200, 800)).toEqual({ width: 1200, height: 800 })
  })

  it('memperkecil proporsional mengikuti sisi terpanjang', () => {
    expect(fitWithinMaxDimension(5120, 2880)).toEqual({ width: 2560, height: 1440 })
    expect(fitWithinMaxDimension(2000, 6000)).toEqual({ width: 853, height: 2560 })
    expect(IMAGE_COMPRESS_MAX_DIMENSION).toBe(2560)
  })

  it('mengembalikan 0 untuk dimensi tidak valid', () => {
    expect(fitWithinMaxDimension(0, 100)).toEqual({ width: 0, height: 0 })
    expect(fitWithinMaxDimension(Number.NaN, 100)).toEqual({ width: 0, height: 0 })
  })
})

describe('batas file sumber di UI', () => {
  it('memberi kelonggaran untuk JPG/PNG karena akan dikompres', () => {
    expect(imageSourceLimitBytes({ type: 'image/jpeg', name: 'a.jpg' }, 8 * ONE_MB))
      .toBe(IMAGE_SOURCE_MAX_BYTES)
    expect(imageSourceLimitBytes({ type: 'image/png', name: 'a.png' }, 8 * ONE_MB))
      .toBe(IMAGE_SOURCE_MAX_BYTES)
  })

  it('tidak melonggarkan format lain', () => {
    expect(imageSourceLimitBytes({ type: 'image/gif', name: 'a.gif' }, 8 * ONE_MB)).toBe(8 * ONE_MB)
    expect(imageSourceLimitBytes({ type: 'image/webp', name: 'a.webp' }, 8 * ONE_MB)).toBe(8 * ONE_MB)
  })

  it('tidak menurunkan batas server yang lebih tinggi', () => {
    expect(imageSourceLimitBytes({ type: 'image/jpeg', name: 'a.jpg' }, 50 * ONE_MB)).toBe(50 * ONE_MB)
  })
})

describe('kompresi best effort', () => {
  it('mengembalikan file asli tanpa error di lingkungan tanpa DOM', async () => {
    const file = fakeFile('besar.jpg', 'image/jpeg', 3 * ONE_MB)
    const result = await compressImageIfNeeded(file)

    expect(result.compressed).toBe(false)
    expect(result.file).toBe(file)
    expect(result.originalBytes).toBe(file.size)
    expect(result.finalBytes).toBe(file.size)
  })

  it('tidak menyentuh file kecil atau format non-kompresi', async () => {
    const small = fakeFile('kecil.jpg', 'image/jpeg', 200 * 1024)
    const gif = fakeFile('anim.gif', 'image/gif', 5 * ONE_MB)

    expect((await compressImageIfNeeded(small)).compressed).toBe(false)
    expect((await compressImageIfNeeded(gif)).compressed).toBe(false)
  })
})

/**
 * Simulasi lingkungan browser (canvas + createImageBitmap) untuk menguji jalur
 * kompresi sebenarnya tanpa perlu encoder gambar asli.
 */
interface FakeCanvasOptions {
  /** Ukuran blob yang dihasilkan untuk tiap (lebar, tinggi, kualitas). */
  sizeFor: (input: { width: number, height: number, quality: number }) => number
  /** MIME yang dikembalikan `toBlob`; default `image/webp`. */
  blobType?: string
  /** Bila false, `toBlob` mengembalikan null. */
  produce?: boolean
}

function stubBrowserCanvas(options: FakeCanvasOptions): { draws: Array<{ width: number, height: number }> } {
  const draws: Array<{ width: number, height: number }> = []

  vi.stubGlobal('createImageBitmap', async () => ({
    width: 4000,
    height: 3000,
    close: () => undefined,
  }))

  vi.stubGlobal('document', {
    createElement: (tag: string) => {
      if (tag !== 'canvas') {
        throw new Error(`tag tidak terduga: ${tag}`)
      }

      const canvas = {
        width: 0,
        height: 0,
        getContext: () => ({
          drawImage: () => {
            draws.push({ width: canvas.width, height: canvas.height })
          },
        }),
        toBlob: (callback: (blob: Blob | null) => void, type: string, quality: number) => {
          if (options.produce === false) {
            callback(null)
            return
          }

          const size = options.sizeFor({ width: canvas.width, height: canvas.height, quality })
          const payload = new Uint8Array(Math.max(0, Math.round(size)))
          callback(new Blob([payload], { type: options.blobType ?? type }))
        },
      }

      return canvas
    },
  })

  return { draws }
}

describe('kompresi dengan canvas browser (simulasi)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('mengubah JPG besar menjadi WebP yang lebih kecil', async () => {
    const { draws } = stubBrowserCanvas({
      sizeFor: ({ quality }) => Math.round(4 * ONE_MB * quality),
    })

    const file = fakeFile('foto prewedding.jpg', 'image/jpeg', 6 * ONE_MB)
    const result = await compressImageIfNeeded(file)

    expect(result.compressed).toBe(true)
    expect(result.file.type).toBe('image/webp')
    expect(result.file.name).toBe('foto prewedding.webp')
    expect(result.finalBytes).toBeLessThan(result.originalBytes)
    // Dimensi dibatasi 2560 pada sisi terpanjang (4000x3000 → 2560x1920).
    expect(draws[0]).toEqual({ width: 2560, height: 1920 })
  })

  it('berhenti di kualitas pertama yang sudah di bawah target', async () => {
    let calls = 0
    stubBrowserCanvas({
      sizeFor: ({ quality }) => {
        calls += 1
        return Math.round(4 * ONE_MB * quality)
      },
    })

    const result = await compressImageIfNeeded(fakeFile('foto.png', 'image/png', 6 * ONE_MB))

    expect(result.compressed).toBe(true)
    // Kualitas 0.85 → 3.4 MB (di atas target 700 KB), 0.72 → 2.88 MB, 0.6 → 2.4 MB.
    expect(calls).toBe(WEBP_QUALITY_STEPS.length)
  })

  it('memperkecil dimensi lagi bila hasil masih di atas batas keras', async () => {
    const { draws } = stubBrowserCanvas({
      // Selalu 2 MB per hasil, tidak peduli kualitas/dimensi.
      sizeFor: () => 2 * ONE_MB,
    })

    const result = await compressImageIfNeeded(fakeFile('raksasa.jpg', 'image/jpeg', 20 * ONE_MB), {
      maxResultBytes: 1024 * 1024,
    })

    expect(result.compressed).toBe(false)
    // 4 putaran perkecil → 5 kali gambar ke canvas, dimensi mengecil tiap putaran.
    expect(draws.length).toBe(5)
    expect(draws[0]?.width).toBe(2560)
    expect(draws[4]?.width).toBeLessThan(draws[0]?.width ?? 0)
  })

  it('menolak hasil PNG dari browser tanpa encoder WebP', async () => {
    stubBrowserCanvas({
      sizeFor: () => 512 * 1024,
      blobType: 'image/png',
    })

    const file = fakeFile('foto.jpg', 'image/jpeg', 3 * ONE_MB)
    const result = await compressImageIfNeeded(file)

    expect(result.compressed).toBe(false)
    expect(result.file).toBe(file)
  })

  it('mengembalikan file asli bila hasil kompres tidak lebih kecil', async () => {
    stubBrowserCanvas({
      sizeFor: () => 7 * ONE_MB,
    })

    const file = fakeFile('foto.jpg', 'image/jpeg', 6 * ONE_MB)
    const result = await compressImageIfNeeded(file)

    expect(result.compressed).toBe(false)
    expect(result.file).toBe(file)
  })

  it('tidak error bila canvas gagal membuat blob', async () => {
    stubBrowserCanvas({ sizeFor: () => 1024, produce: false })

    const file = fakeFile('foto.jpg', 'image/jpeg', 3 * ONE_MB)
    const result = await compressImageIfNeeded(file)

    expect(result.compressed).toBe(false)
    expect(result.file).toBe(file)
  })

  it('tidak error bila gambar gagal di-decode', async () => {
    vi.stubGlobal('createImageBitmap', async () => {
      throw new Error('rusak')
    })
    vi.stubGlobal('Image', class {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      naturalWidth = 0
      naturalHeight = 0
      width = 0
      height = 0
      set src(_value: string) {
        this.onerror?.()
      }
    })
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: () => 'blob:fake',
      revokeObjectURL: () => undefined,
    })

    const file = fakeFile('rusak.jpg', 'image/jpeg', 3 * ONE_MB)
    const result = await compressImageIfNeeded(file)

    expect(result.compressed).toBe(false)
    expect(result.file).toBe(file)
  })
})
