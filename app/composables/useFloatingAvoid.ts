/**
 * Menyembunyikan tombol melayang (`position: fixed`) saat tombol itu menutupi
 * elemen aksi utama di halaman.
 *
 * Tombol melayang di pojok kanan bawah (musik, kembali ke atas) bisa bertumpuk
 * dengan kontrol penting pada layar sempit — mis. tombol Kirim RSVP atau pilihan
 * kehadiran. Karena tombol melayang berada di atas segalanya (`z-index` tinggi),
 * tumpukan itu membuat klik tamu jatuh ke tombol melayang, bukan ke form.
 *
 * Pendekatan: tombol tidak digeser (tata letak tidak boleh melompat saat
 * menggulir), melainkan diberi `opacity-0` + `pointer-events-none` hanya ketika
 * benar-benar beririsan dengan elemen target, lalu muncul lagi saat aman.
 *
 * Pemakaian:
 *
 * ```vue
 * <div ref="rootEl" :class="yielding ? 'pointer-events-none opacity-0' : ''">
 * ```
 *
 * ```ts
 * const rootEl = ref<HTMLElement | null>(null)
 * const { yielding } = useFloatingAvoid(rootEl, () => props.avoidSelector)
 * ```
 */
export function useFloatingAvoid(
  rootEl: Ref<HTMLElement | null>,
  avoidSelector: () => string,
) {
  /** True saat tombol harus menyingkir karena menutupi elemen aksi utama. */
  const yielding = ref(false)

  /** Id frame untuk pemeriksaan benturan yang di-throttle. */
  let frame: number | null = null
  /** Pemantau perubahan ukuran halaman (feed ucapan / pesan sukses). */
  let observer: ResizeObserver | null = null

  function evaluate(): void {
    const selector = avoidSelector()

    if (!selector || !rootEl.value) {
      yielding.value = false
      return
    }

    // Ukur posisi "netral" tombol (tanpa class penyingkir) agar keputusan tidak
    // berosilasi: menyembunyikan diri tidak boleh mengubah hasil pengukuran.
    const rect = rootEl.value.getBoundingClientRect()
    let collides = false

    for (const target of document.querySelectorAll<HTMLElement>(selector)) {
      // Elemen tersembunyi tidak relevan (`offsetParent` null pada `position:
      // fixed` juga, jadi cek posisinya dulu).
      if (!target.offsetParent && getComputedStyle(target).position !== 'fixed') {
        continue
      }

      const targetRect = target.getBoundingClientRect()

      // Hanya elemen yang benar-benar terlihat di viewport yang relevan.
      if (targetRect.bottom <= 0 || targetRect.top >= window.innerHeight) {
        continue
      }

      const overlapX = Math.min(rect.right, targetRect.right) - Math.max(rect.left, targetRect.left)
      const overlapY = Math.min(rect.bottom, targetRect.bottom) - Math.max(rect.top, targetRect.top)

      if (overlapX > 0 && overlapY > 0) {
        collides = true
        break
      }
    }

    yielding.value = collides
  }

  function schedule(): void {
    if (!import.meta.client || frame !== null) {
      return
    }

    frame = requestAnimationFrame(() => {
      frame = null
      evaluate()
    })
  }

  onMounted(() => {
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })

    // Tinggi halaman bisa berubah tanpa scroll (feed ucapan selesai dimuat,
    // pesan sukses muncul), sehingga posisi elemen target ikut bergeser.
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(schedule)
      observer.observe(document.body)
    }

    schedule()
  })

  // Elemen tombol bisa muncul belakangan (mis. di balik `v-if` setelah cover
  // undangan dibuka), jadi evaluasi ulang begitu elemennya tersedia.
  watch(rootEl, (el) => {
    if (el) {
      schedule()
    }
  })

  onUnmounted(() => {
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    observer?.disconnect()
    observer = null

    if (frame !== null) {
      cancelAnimationFrame(frame)
      frame = null
    }
  })

  return { yielding, reevaluate: schedule }
}
