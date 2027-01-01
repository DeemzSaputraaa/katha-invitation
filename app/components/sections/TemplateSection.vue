<template>
  <section id="template" aria-labelledby="template-heading" class="scroll-mt-20 bg-white">
    <div class="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
      <UiSectionHeading
        id="template-heading"
        :tag="headingTag"
        eyebrow="Katalog"
        title="Pilih Desain Favoritmu"
        subtitle="Temukan template yang sesuai dengan gaya dan momen spesialmu. Suka satu? Pesan langsung via WhatsApp."
      />

      <!-- Filter -->
      <div
        v-if="!preview"
        v-reveal
        class="mt-10 flex flex-wrap justify-center gap-2"
        role="group"
        aria-label="Filter template berdasarkan kategori"
      >
        <button
          v-for="cat in templateCategories"
          :key="cat"
          type="button"
          :aria-pressed="activeFilter === cat ? 'true' : 'false'"
          :class="[
            'rounded-full border px-5 py-2.5 text-sm font-bold transition',
            activeFilter === cat
              ? 'border-brand bg-brand text-white shadow-md shadow-brand/25'
              : 'border-stone-200 bg-white text-stone-600 hover:border-brand/50 hover:text-brand-deep',
          ]"
          @click="activeFilter = cat"
        >
          {{ cat }}
        </button>
      </div>

      <p class="sr-only" role="status" aria-live="polite">
        Menampilkan {{ visibleTemplates.length }} template
      </p>

      <!-- Grid -->
      <div
        v-if="visibleTemplates.length"
        class="mt-12 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4"
        :class="preview ? '' : 'md:grid-cols-3'"
      >
        <TemplateCard
          v-for="(t, i) in visibleTemplates"
          :key="t.id"
          v-reveal="(i % 4) * 80"
          :template="t"
        />
      </div>

      <!-- Empty state -->
      <div
        v-else
        class="mx-auto mt-12 max-w-md rounded-[6px] border border-dashed border-stone-300 px-8 py-14 text-center"
      >
        <p class="font-serif text-2xl italic text-stone-700">Belum ada template di kategori ini.</p>
        <p class="mt-2 text-sm text-stone-500">
          Coba pilih kategori lain, atau konsultasikan kebutuhanmu langsung.
        </p>
        <a
          :href="waGeneral"
          target="_blank"
          rel="noopener"
          class="mt-6 inline-flex items-center justify-center rounded-full bg-brand px-6 py-3 text-sm font-bold text-white shadow-md shadow-brand/25 transition hover:bg-brand-deep"
        >
          Konsultasi via WhatsApp
        </a>
      </div>

      <div v-if="preview" class="mt-10 flex justify-center">
        <NuxtLink
          to="/katalog"
          class="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-7 py-3.5 text-sm font-bold text-white shadow-md shadow-brand/25 transition hover:bg-brand-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
        >
          Lihat Semua
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </NuxtLink>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { templateCategories, catalogTemplates, getTemplateBySlug, type CatalogTemplate, type TemplateFilter } from '~/data/templates'
import { isThemeable } from '~/utils/invitation-theme'
import { useWhatsApp } from '~/composables/useWhatsApp'

const props = defineProps<{
  headingTag?: 'h1' | 'h2'
  preview?: boolean
}>()

const activeFilter = ref<TemplateFilter>('Semua')

// Template bertema yang dibuat dari admin, ditambahkan setelah katalog bawaan.
const adminTemplates = ref<CatalogTemplate[]>([])

onMounted(async () => {
  if (props.preview) return

  try {
    const response = await $fetch<{ ok: true, data: { items: CatalogTemplate[] } }>('/api/v1/public/templates')
    adminTemplates.value = response.data.items.filter(
      item => isThemeable(item.component) && !getTemplateBySlug(item.slug),
    )
  }
  catch {
    // API tidak tersedia: katalog bawaan tetap tampil.
  }
})

const allTemplates = computed(() => [...catalogTemplates, ...adminTemplates.value])

const filtered = computed(() => {
  if (activeFilter.value === 'Semua') return allTemplates.value
  return allTemplates.value.filter((t) => t.category === activeFilter.value)
})

const visibleTemplates = computed(() => props.preview ? catalogTemplates.slice(0, 4) : filtered.value)

const { general } = useWhatsApp()
const waGeneral = general('Halo Katha, saya ingin konsultasi memilih template undangan digital.')
</script>
