<template>
  <!-- Disembunyikan di HP: footer tepat di bawahnya sudah punya ajakan yang sama. -->
  <section aria-labelledby="final-cta-heading" class="hidden overflow-hidden bg-brand text-white sm:block">
    <div class="mx-auto grid max-w-7xl grid-cols-[1.3fr_1fr] items-center gap-8 px-8">
      <div class="py-16 lg:py-24">
        <h2 id="final-cta-heading" class="text-balance font-serif text-4xl font-semibold leading-[1.08] tracking-tight lg:text-6xl">
          Siap Membuat Undanganmu?
        </h2>
        <p class="mt-4 max-w-md text-base leading-relaxed lg:text-lg">
          Pilih desain favoritmu dan mulai buat undangan digital untuk hari spesialmu.
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
          <NuxtLink
            to="/katalog"
            class="inline-flex min-h-12 items-center rounded-full bg-white px-7 text-[15px] font-bold text-brand-ink transition hover:bg-cream focus-visible:outline-white"
          >
            Lihat Template
          </NuxtLink>
          <a
            :href="waGeneral"
            target="_blank"
            rel="noopener"
            class="inline-flex min-h-12 items-center rounded-full border border-white/60 px-7 text-[15px] font-bold text-white transition hover:border-white hover:bg-white/10 focus-visible:outline-white"
          >
            Konsultasi via WhatsApp
          </a>
        </div>
      </div>
      <div class="relative h-full min-h-72" aria-hidden="true">
        <UiPhoneFrame name="kraton-heritage" class="absolute left-[4%] top-14 w-[46%] max-w-52 -rotate-6" />
        <UiPhoneFrame name="emerald-vow" class="absolute left-[48%] top-24 w-[46%] max-w-52 rotate-6" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useWhatsApp } from '~/composables/useWhatsApp'

const { general } = useWhatsApp()
const waGeneral = general(
  'Halo Katha, saya ingin konsultasi membuat undangan digital untuk acara saya.',
)
</script>
