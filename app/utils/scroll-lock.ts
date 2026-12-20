/**
 * Kunci scroll body yang aman untuk overlay (lightbox, modal, cover).
 *
 * Masalah yang dijaga: `document.body.style.overflow` bersifat global. Kalau
 * lock dipanggil berulang kali (mis. lightbox galeri memanggil `lock()` tiap
 * pindah foto), nilai "sebelum dikunci" bisa tertimpa `'hidden'` milik kita
 * sendiri. Saat overlay ditutup, nilai itu dikembalikan apa adanya sehingga
 * scroll halaman terkunci permanen.
 *
 * Aturan di sini:
 * - baseline (`style.overflow` asli) hanya diambil saat transisi
 *   tidak-terkunci -> terkunci;
 * - `lock()` boleh dipanggil berkali-kali (dihitung referensi);
 * - `unlock()` hanya memulihkan baseline ketika penghitung kembali ke nol;
 * - `unlock()`/`release()` tanpa lock aktif tidak menyentuh style apa pun,
 *   agar tidak membuka kunci milik komponen lain (mis. cover undangan).
 */
export interface ScrollLockTarget {
  style: { overflow: string }
}

export interface ScrollLock {
  /** Kunci scroll; aman dipanggil berulang selama masih terkunci. */
  lock: () => void
  /** Lepas satu kunci; baseline dipulihkan saat kunci terakhir dilepas. */
  unlock: () => void
  /** Lepas semua kunci milik instance ini (dipakai saat unmount). */
  release: () => void
  /** True bila instance ini sedang memegang kunci. */
  isLocked: () => boolean
}

export function createScrollLock(resolveTarget: () => ScrollLockTarget | null): ScrollLock {
  let locks = 0
  let baseline: string | null = null

  function lock(): void {
    const target = resolveTarget()

    if (!target) {
      return
    }

    if (locks === 0) {
      baseline = target.style.overflow
    }

    locks += 1
    target.style.overflow = 'hidden'
  }

  function unlock(): void {
    if (locks === 0) {
      return
    }

    locks -= 1

    if (locks > 0) {
      return
    }

    const target = resolveTarget()
    const restore = baseline ?? ''
    baseline = null

    if (target) {
      target.style.overflow = restore
    }
  }

  function release(): void {
    if (locks === 0) {
      return
    }

    locks = 0
    const target = resolveTarget()
    const restore = baseline ?? ''
    baseline = null

    if (target) {
      target.style.overflow = restore
    }
  }

  return {
    lock,
    unlock,
    release,
    isLocked: () => locks > 0,
  }
}

/** Instance bersama untuk `document.body` di sisi klien. */
export function createBodyScrollLock(): ScrollLock {
  return createScrollLock(() => (typeof document === 'undefined' ? null : document.body))
}
