import { useReveal } from '~/composables/useReveal'

/**
 * v-reveal — fade-up saat elemen masuk viewport.
 * Contoh: <section v-reveal> ... </section>
 * Delay opsional: <p v-reveal:120> (delay dalam ms)
 *
 * Elemen hanya disembunyikan di `mounted`, dan hanya bila letaknya di bawah
 * layar. HTML dari server selalu terlihat, jadi halaman tidak kosong saat
 * JavaScript lambat dimuat, dan isi yang sudah tampil tidak berkedip.
 *
 * Plugin ini universal (bukan .client) karena Vue SSR memanggil
 * `getSSRProps` untuk setiap directive: directive yang tidak terdaftar
 * di server menyebabkan 500.
 */
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive('reveal', {
    getSSRProps() {
      return {}
    },
    mounted(el: HTMLElement, binding) {
      if (el.getBoundingClientRect().top < window.innerHeight) return

      const delay = Number(binding.arg ?? 0)
      if (delay) el.style.setProperty('--reveal-delay', `${delay}ms`)
      el.setAttribute('data-reveal', '')
      useReveal().observe(el)
    },
  })
})
