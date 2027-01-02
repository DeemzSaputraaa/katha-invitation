<template>
  <!--
    Opening gate — SPLIT SCREEN.
    Ukuran split SAMA PERSIS dengan isi undangan:
    Landscape: kiri flex-1 + kanan 430px.
    Portrait/mobile: kiri disembunyikan, kanan penuh (100vw × 100svh).
  -->
  <div
    class="fixed inset-0 z-[80] overflow-y-auto"
    :class="backdropClass"
    role="dialog"
    aria-modal="true"
    aria-label="Opening undangan"
  >
    <div class="flex min-h-[100svh] flex-col landscape:flex-row">
      <!-- LEFT PANEL — landscape only, ukuran sama dengan aside isi -->
      <div
        class="hidden landscape:flex landscape:flex-1 landscape:flex-col landscape:justify-center landscape:overflow-hidden landscape:px-14"
        :class="leftClass"
      >
        <slot name="left" />
      </div>

      <!-- RIGHT PANEL — selalu tampil, cover sesungguhnya.
        Hanya panel ini yang slide ke atas saat dibuka (kiri diam). -->
      <div
        class="relative flex min-h-[100svh] w-full flex-col overflow-hidden transition-transform duration-[900ms] ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform motion-reduce:transition-none landscape:w-[430px] landscape:shrink-0"
        :class="leaving ? '-translate-y-full' : 'translate-y-0'"
      >
        <img
          v-if="currentVisual"
          ref="visualEl"
          :src="currentVisual"
          :alt="visualAlt"
          fetchpriority="high"
          class="absolute inset-0 h-full w-full object-cover"
          @error="handleVisualError"
        >
        <div class="absolute inset-0" :class="overlayClass" aria-hidden="true" />
        <div
          class="relative flex min-h-[100svh] flex-col justify-center px-6 py-14"
          :class="contentClass"
        >
          <p :class="labelClass">{{ data.invitationLabel }}</p>
          <h1 :class="namesClass" class="mt-5">
            <span class="block">{{ data.couple.person1.name }}</span>
            <span class="my-1 block text-[0.55em] italic opacity-80">&amp;</span>
            <span class="block">{{ data.couple.person2.name }}</span>
          </h1>
          <div
            v-if="divider"
            class="mx-auto mt-6 flex w-full max-w-[200px] items-center gap-3"
            :class="contentClass.includes('text-left') ? 'mx-0' : ''"
            aria-hidden="true"
          >
            <span class="h-px flex-1" :style="{ background: accent }" />
            <span class="font-serif text-lg italic" :style="{ color: accent }">❦</span>
            <span class="h-px flex-1" :style="{ background: accent }" />
          </div>
          <p :class="dateClass" class="mt-6">{{ data.dateLabel }}</p>
          <p v-if="guestName" class="mt-8 max-w-full text-sm leading-relaxed break-words">
            Kepada Yth. Bapak/Ibu/Saudara/i
            <strong class="mt-1 block font-serif text-2xl font-medium">{{ guestName }}</strong>
          </p>
          <div :class="guestName ? 'mt-7' : 'mt-10'">
            <button
              type="button"
              :class="buttonClass"
              class="inline-flex items-center justify-center rounded-full px-10 py-4 text-[15px] font-semibold transition"
              @click="$emit('open')"
            >
              Buka Undangan
            </button>
          </div>
          <slot name="under-button" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { InvitationData } from '~/types/invitation'

const props = withDefaults(
  defineProps<{
    data: InvitationData
    /** Visual utama panel kanan (foto/placeholder). */
    visual: string
    /**
     * Visual cadangan bila `visual` kosong atau gagal dimuat (mis. URL media
     * yang sudah tidak tersedia). Tanpa cadangan panel memakai latar solid
     * dari `backdropClass`, jadi isi undangan di belakang cover tidak tembus.
     */
    fallbackVisual?: string
    visualAlt?: string
    /** Nama tamu dari tautan personal; kosong = tidak ditampilkan. */
    guestName?: string
    accent?: string
    backdropClass?: string
    leftClass?: string
    overlayClass?: string
    contentClass?: string
    labelClass?: string
    namesClass?: string
    dateClass?: string
    buttonClass?: string
    divider?: boolean
    /** True saat animasi buka berjalan — hanya panel kanan yang slide ke atas. */
    leaving?: boolean
  }>(),
  {
    fallbackVisual: '',
    visualAlt: 'Foto pasangan mempelai',
    guestName: '',
    accent: '#A4834F',
    backdropClass: 'bg-white',
    leftClass: 'bg-stone-100 text-stone-900',
    overlayClass: 'bg-stone-950/55',
    contentClass: 'items-center text-center text-white',
    labelClass: 'text-xs font-semibold uppercase tracking-[0.3em] opacity-90',
    namesClass: 'font-serif text-5xl font-medium leading-[1.05]',
    dateClass: 'text-sm tracking-[0.2em] uppercase opacity-90',
    buttonClass: 'bg-white text-stone-950 hover:bg-stone-100',
    divider: true,
    leaving: false,
  },
)

defineEmits<{
  open: []
}>()

const currentVisual = ref(props.visual?.trim() || props.fallbackVisual || '')
const triedFallback = ref(false)
const visualEl = ref<HTMLImageElement | null>(null)

onMounted(() => {
  // Gambar SSR bisa sudah gagal dimuat sebelum hidrasi memasang listener
  // `error`, jadi periksa sekali lagi setelah mount.
  const el = visualEl.value

  if (el && el.complete && el.naturalWidth === 0) {
    handleVisualError()
  }
})

watch(() => props.visual, (value) => {
  triedFallback.value = false
  currentVisual.value = value?.trim() || props.fallbackVisual || ''
})

/**
 * Gambar gagal dimuat → coba cadangan sekali; bila cadangan juga gagal,
 * kosongkan `src` supaya elemen gambar rusak tidak ditampilkan dan panel
 * memakai latar solid.
 */
function handleVisualError(): void {
  const fallback = props.fallbackVisual?.trim()

  if (!triedFallback.value && fallback && fallback !== currentVisual.value) {
    triedFallback.value = true
    currentVisual.value = fallback
    return
  }

  currentVisual.value = ''
}
</script>
