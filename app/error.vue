<template>
  <div class="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-paper px-6 py-16 text-center">
    <div class="pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-gold/20 blur-3xl" aria-hidden="true" />
    <div class="pointer-events-none absolute -right-24 bottom-10 h-80 w-80 rounded-full bg-brand/10 blur-3xl" aria-hidden="true" />

    <NuxtLink to="/" class="relative inline-flex items-center gap-3">
      <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand font-serif text-2xl font-semibold italic text-gold" aria-hidden="true">L</span>
      <span class="text-left leading-none">
        <span class="block font-serif text-2xl font-semibold tracking-tight text-ink">Katha</span>
        <span class="mt-1 block text-[9px] font-bold uppercase tracking-[0.24em] text-ink-mute">Undangan Digital</span>
      </span>
    </NuxtLink>

    <p class="relative mt-10 font-serif text-[clamp(72px,18vw,132px)] font-semibold leading-none tracking-tight text-brand/15" aria-hidden="true">
      {{ statusCode }}
    </p>

    <h1 class="relative mt-2 font-serif text-3xl font-semibold leading-tight text-ink sm:text-4xl">
      {{ heading }}
    </h1>
    <p class="relative mt-4 max-w-md text-[15px] leading-relaxed text-ink-mute">
      {{ description }}
    </p>

    <div class="relative mt-8 flex flex-col gap-3 sm:flex-row">
      <button
        type="button"
        class="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-6 py-3.5 text-[14px] font-bold text-white shadow-sm shadow-brand/20 transition hover:bg-brand-deep"
        @click="goHome"
      >
        Kembali ke Beranda
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <button
        type="button"
        class="inline-flex items-center justify-center rounded-full border border-brand/25 px-6 py-3.5 text-[14px] font-semibold text-brand transition hover:border-brand hover:bg-brand-soft/60"
        @click="goCatalog"
      >
        Lihat Katalog
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { NuxtError } from '#app'
import { landingFontLinkTags } from '~/utils/invitation-fonts'

const props = defineProps<{ error: NuxtError }>()

const isNotFound = computed(() => props.error.statusCode === 404)
const statusCode = computed(() => props.error.statusCode ?? 500)
const heading = computed(() => (isNotFound.value ? 'Halaman tidak ditemukan' : 'Terjadi kesalahan'))
const description = computed(() => {
  if (isNotFound.value) {
    return 'Undangan atau halaman yang Anda cari tidak tersedia. Periksa kembali tautan yang dibagikan, atau jelajahi template Katha.'
  }

  return 'Maaf, ada kendala saat membuka halaman ini. Silakan coba lagi atau kembali ke beranda.'
})

useHead({
  title: `${statusCode.value} — ${heading.value} | Katha`,
  link: landingFontLinkTags(),
  meta: [{ name: 'robots', content: 'noindex,nofollow' }],
})

function goHome(): void {
  clearError({ redirect: '/' })
}

function goCatalog(): void {
  clearError({ redirect: '/katalog' })
}
</script>
