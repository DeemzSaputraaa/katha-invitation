/**
 * Scroll reveal untuk Azure Garden.
 *
 * Satu IntersectionObserver per instance template (bukan per elemen) agar
 * ringan di perangkat menengah. Elemen ditandai `data-az-reveal` lalu
 * mendapat class `is-revealed` sekali saja, kemudian dilepas dari observer.
 * Saat `prefers-reduced-motion`, semua elemen langsung tampil.
 */
export function useAzureReveal() {
  let observer: IntersectionObserver | null = null
  let targets: HTMLElement[] = []

  function revealAll(): void {
    for (const el of targets) {
      el.classList.add('is-revealed')
    }
  }

  function disconnect(): void {
    observer?.disconnect()
    observer = null
    targets = []
  }

  function observe(root: ParentNode = document): void {
    if (!import.meta.client) {
      return
    }

    disconnect()

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    targets = Array.from(root.querySelectorAll<HTMLElement>('[data-az-reveal]'))

    if (reduce || typeof IntersectionObserver === 'undefined') {
      revealAll()
      return
    }

    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          continue
        }

        entry.target.classList.add('is-revealed')
        observer?.unobserve(entry.target)
      }
    }, {
      rootMargin: '0px 0px -8% 0px',
      threshold: 0.12,
    })

    for (const el of targets) {
      // Elemen yang sudah berada di viewport (mis. setelah cover dibuka)
      // langsung ditandai agar tidak ada kedipan.
      observer.observe(el)
    }
  }

  // Observer dipasang eksplisit oleh template setelah cover dibuka agar
  // elemen di balik cover tidak ter-reveal lebih dulu (lihat `observe()`).

  onBeforeUnmount(() => {
    disconnect()
  })

  return { observe, revealAll, disconnect }
}
