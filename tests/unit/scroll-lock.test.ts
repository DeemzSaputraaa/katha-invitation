import { describe, expect, it } from 'vitest'
import { createScrollLock } from '../../app/utils/scroll-lock'

/**
 * Regression test scroll-lock overlay (lightbox galeri).
 *
 * Bug yang dijaga: `lock()` dipanggil tiap pindah foto di lightbox. Versi lama
 * menyimpan `document.body.style.overflow` ke variabel lokal setiap kali lock,
 * sehingga nilai "sebelum dikunci" tertimpa `'hidden'` milik sendiri dan
 * halaman tetap terkunci setelah lightbox ditutup.
 */
function createTarget(initial = '') {
  return { style: { overflow: initial } }
}

describe('createScrollLock', () => {
  it('memulihkan overflow asli setelah lock lalu unlock', () => {
    const target = createTarget('')
    const lock = createScrollLock(() => target)

    lock.lock()
    expect(target.style.overflow).toBe('hidden')

    lock.unlock()
    expect(target.style.overflow).toBe('')
  })

  it('mempertahankan overflow awal yang bukan kosong', () => {
    const target = createTarget('clip')
    const lock = createScrollLock(() => target)

    lock.lock()
    lock.unlock()

    expect(target.style.overflow).toBe('clip')
  })

  it('tidak menimpa baseline saat lock dipanggil berulang (pindah foto)', () => {
    const target = createTarget('')
    const lock = createScrollLock(() => target)

    lock.lock()
    lock.lock()
    lock.lock()
    expect(target.style.overflow).toBe('hidden')

    lock.unlock()
    expect(target.style.overflow).toBe('hidden')

    lock.unlock()
    expect(target.style.overflow).toBe('hidden')

    lock.unlock()
    expect(target.style.overflow).toBe('')
  })

  it('unlock tanpa lock aktif tidak menyentuh style', () => {
    const target = createTarget('hidden')
    const lock = createScrollLock(() => target)

    lock.unlock()

    expect(target.style.overflow).toBe('hidden')
  })

  it('release melepas semua kunci dan memulihkan baseline', () => {
    const target = createTarget('')
    const lock = createScrollLock(() => target)

    lock.lock()
    lock.lock()
    lock.release()

    expect(target.style.overflow).toBe('')
    expect(lock.isLocked()).toBe(false)
  })

  it('aman bila target belum tersedia', () => {
    let target: { style: { overflow: string } } | null = null
    const lock = createScrollLock(() => target)

    expect(() => lock.lock()).not.toThrow()
    expect(() => lock.unlock()).not.toThrow()
    expect(() => lock.release()).not.toThrow()

    target = createTarget('')
    lock.lock()
    expect(target.style.overflow).toBe('hidden')
    lock.unlock()
    expect(target.style.overflow).toBe('')
  })
})
