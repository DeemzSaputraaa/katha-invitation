import { useReveal } from '~/composables/useReveal'

/**
 * v-reveal — fade-up saat elemen masuk viewport.
 * Contoh: <section v-reveal> ... </section>
 * Delay opsional: <p v-reveal:120> (delay dalam ms)
 *
 * Plugin ini universal (bukan .client) karena Vue SSR memanggil
 * `getSSRProps` untuk setiap directive — directive yang tidak terdaftar
 * di server menyebabkan 500 "Cannot read properties of undefined
 * (reading 'getSSRProps')". Penanda `data-reveal` dirender sejak SSR
 * sehingga tidak ada flash saat hidrasi.
 *
 * Memakai atribut, bukan class, agar hidrasi tidak memunculkan warning
 * "Hydration class mismatch": Vue 3.5 membandingkan class SSR dengan
 * class vnode client, sedangkan props dari `getSSRProps` tidak ikut
 * dibandingkan (atribut `data-*` juga tidak dicek).
 */
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive('reveal', {
    getSSRProps(binding) {
      const delay = Number(binding.arg ?? 0)
      if (delay) {
        return { 'data-reveal': '', style: `--reveal-delay:${delay}ms` }
      }
      return { 'data-reveal': '' }
    },
    mounted(el: HTMLElement, binding) {
      const delay = Number(binding.arg ?? 0)
      if (delay) el.style.setProperty('--reveal-delay', `${delay}ms`)
      el.setAttribute('data-reveal', '')
      useReveal().observe(el)
    },
  })
})
