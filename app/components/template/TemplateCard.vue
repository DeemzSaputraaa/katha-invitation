<template>
  <article
    class="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-[0_24px_50px_-28px_rgba(201,72,15,0.4)]"
  >
    <div class="relative block overflow-hidden bg-stone-100">
      <img
        :src="template.previewImage"
        :alt="`Preview template undangan ${template.name}`"
        width="600"
        height="600"
        loading="lazy"
        :style="{ objectPosition: cropPosition }"
        class="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      >
    </div>
    <div class="flex flex-1 flex-col p-3 sm:p-5">
      <p class="mb-1 text-[11px] font-bold text-brand-ink sm:text-xs">{{ template.category }}</p>
      <h3 class="font-serif text-base font-semibold leading-snug text-stone-950 sm:text-xl">
        {{ template.name }}
      </h3>
      <!-- Di HP (dua kolom) deskripsi disembunyikan supaya kartu tetap ringkas. -->
      <p class="mt-2 hidden text-sm leading-relaxed text-stone-600 sm:line-clamp-2">
        {{ template.description }}
      </p>
      <div class="mt-auto flex gap-1.5 pt-3 sm:gap-2 sm:pt-5">
        <NuxtLink
          v-if="!template.portfolioOnly"
          :to="demoPath(template.slug)"
          target="_blank"
          rel="noopener"
          class="inline-flex flex-1 items-center justify-center rounded-full border border-brand/30 min-h-10 px-1 text-xs sm:px-3 sm:text-sm font-bold text-brand-ink transition hover:border-brand hover:bg-brand-soft/50"
          :aria-label="`Preview template ${template.name}`"
        >
          Preview
        </NuxtLink>
        <a
          v-if="!template.portfolioOnly"
          :href="waLink"
          target="_blank"
          rel="noopener"
          class="inline-flex flex-1 items-center justify-center rounded-full bg-brand min-h-10 px-1 text-xs sm:px-3 sm:text-sm font-bold text-white shadow-md shadow-brand/25 transition hover:bg-brand-deep"
          :aria-label="`Pesan template ${template.name} via WhatsApp`"
        >
          Pesan
        </a>
        <a
          v-else
          :href="template.externalUrl ?? demoPath(template.slug)"
          target="_blank"
          rel="noopener"
          class="inline-flex flex-1 items-center justify-center rounded-full border border-brand/30 min-h-10 px-1 text-xs sm:px-3 sm:text-sm font-bold text-brand-ink transition hover:border-brand hover:bg-brand-soft/50"
          :aria-label="`Preview website asli ${template.name}`"
        >
          Preview
        </a>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { demoPath, type CatalogTemplate } from '~/data/templates'
import { useWhatsApp } from '~/composables/useWhatsApp'

const props = defineProps<{
  template: CatalogTemplate
}>()

/** Titik potong persegi untuk preview (3:4) yang teksnya tidak berada di tengah. */
const CROP: Record<string, string> = {
  'sinema': 'center top',
  'azure-garden-aria': 'center top',
  'rosalia': 'center 85%',
  'amalia-fajar': 'center bottom',
}
const cropPosition = computed(() => CROP[props.template.slug] ?? 'center')

const { templateInterest } = useWhatsApp()
const waLink = computed(() => templateInterest(props.template.name))
</script>
