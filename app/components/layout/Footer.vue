<template>
  <footer class="bg-[#09332C] text-white/75">
    <div class="mx-auto max-w-7xl px-5 pt-10 sm:px-8 sm:pt-16">
      <div class="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[1.7fr_0.8fr_1.5fr] lg:gap-x-16">
        <!-- Merek -->
        <div class="col-span-2 lg:col-span-1">
          <NuxtLink to="/#atas" class="inline-flex items-center gap-3" aria-label="Katha — kembali ke atas">
            <span
              class="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#FFA74F] to-[#F0531C] font-serif text-2xl font-semibold italic text-white"
              aria-hidden="true"
            >K</span>
            <span class="leading-none">
              <span class="block font-serif text-2xl font-semibold text-white">{{ siteConfig.brand }}</span>
              <span class="mt-1 block text-xs text-white/65">{{ siteConfig.tagline }}</span>
            </span>
          </NuxtLink>
          <p class="mt-5 hidden max-w-sm text-[15px] leading-relaxed text-white/70 sm:block">
            Undangan digital yang elegan, personal, dan mudah dibagikan
            untuk pernikahan dan momen spesial lainnya.
          </p>
          <a
            :href="waGeneral"
            target="_blank"
            rel="noopener"
            class="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-brand px-6 text-sm font-bold text-white transition hover:bg-brand-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Konsultasi via WhatsApp
          </a>
        </div>

        <!-- Ringkas untuk HP: menu sudah ada di navbar. -->
        <p class="col-span-2 -mt-5 text-sm leading-relaxed text-white/70 sm:hidden">
          {{ siteConfig.hours }}<br>{{ siteConfig.address }}
        </p>

        <!-- Navigasi -->
        <nav class="hidden sm:block" aria-labelledby="footer-nav">
          <h2 id="footer-nav" class="font-serif text-lg font-semibold text-white">Jelajahi</h2>
          <ul class="mt-3 text-[15px]">
            <li v-for="link in links" :key="link.href">
              <NuxtLink :to="link.href" class="inline-block py-1.5 transition-colors hover:text-white">
                {{ link.label }}
              </NuxtLink>
            </li>
          </ul>
        </nav>

        <!-- Kontak -->
        <div class="hidden sm:block">
          <h2 class="font-serif text-lg font-semibold text-white">Hubungi Kami</h2>
          <dl class="mt-4 space-y-4 text-[15px]">
            <div>
              <dt class="text-[13px] text-white/60">WhatsApp (fast respons)</dt>
              <dd class="mt-0.5">
                <a :href="waGeneral" target="_blank" rel="noopener" class="font-medium text-white underline-offset-4 hover:underline">
                  {{ siteConfig.whatsappDisplay }}
                </a>
              </dd>
            </div>
            <div>
              <dt class="text-[13px] text-white/60">Jam Operasional</dt>
              <dd class="mt-0.5 font-medium text-white">{{ siteConfig.hours }}</dd>
            </div>
            <div>
              <dt class="text-[13px] text-white/60">Lokasi</dt>
              <dd class="mt-0.5 font-medium text-white">{{ siteConfig.address }}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div class="mt-8 flex flex-col gap-1 border-t border-white/15 py-5 sm:mt-12 sm:py-6 text-sm text-white/60 sm:flex-row sm:justify-between">
        <p>© {{ year }} {{ siteConfig.brand }}. Seluruh hak cipta dilindungi.</p>
        <p class="hidden sm:block">Dibuat dengan teliti di Indonesia.</p>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { siteConfig } from '~/data/site'
import { useWhatsApp } from '~/composables/useWhatsApp'

const links = [
  { label: 'Template', href: '/katalog' },
  { label: 'Fitur', href: '/#fitur' },
  { label: 'Cara Pesan', href: '/#cara-pesan' },
  { label: 'Paket', href: '/#paket' },
  { label: 'FAQ', href: '/#faq' },
]

const { general } = useWhatsApp()
const waGeneral = general()
const year = new Date().getFullYear()
</script>
