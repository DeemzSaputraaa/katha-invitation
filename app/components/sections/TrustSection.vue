<template>
  <section aria-label="Keunggulan layanan" class="bg-leaf-deep text-white">
    <!-- HP & tablet: carousel, satu keunggulan tampil bergantian. -->
    <div class="mx-auto max-w-3xl px-5 py-4 sm:px-8 lg:hidden">
      <!-- Daftar dirender dua kali supaya putarannya tidak terputus. -->
      <ul
        ref="track"
        class="relative flex snap-x snap-mandatory gap-6 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        @scroll.passive="onScroll"
        @touchstart.passive="hold"
        @wheel.passive="hold"
      >
        <li
          v-for="(v, i) in [...values, ...values]"
          :key="i"
          :aria-hidden="i >= values.length ? 'true' : undefined"
          class="flex w-full shrink-0 snap-start flex-col items-center text-center"
        >
          <h2 class="flex items-center gap-2 text-base font-bold leading-snug">
            <component :is="v.icon" class="h-5 w-5 shrink-0 text-gold" />
            {{ v.title }}
          </h2>
          <p class="mt-1 max-w-sm text-pretty text-sm leading-normal text-white/80 sm:max-w-none">{{ v.text }}</p>
        </li>
      </ul>

      <div class="mt-3 flex justify-center gap-1.5" aria-hidden="true">
        <span
          v-for="(v, i) in values"
          :key="v.title"
          class="h-1.5 rounded-full transition-all duration-300"
          :class="active === i ? 'w-5 bg-gold' : 'w-1.5 bg-white/35'"
        />
      </div>
    </div>

    <ul class="mx-auto hidden max-w-7xl grid-cols-4 gap-x-10 px-8 py-12 lg:grid">
      <li v-for="v in values" :key="v.title" class="flex items-start gap-4">
        <component :is="v.icon" class="h-7 w-7 shrink-0 text-gold" />
        <div>
          <h2 class="text-base font-bold leading-snug">{{ v.title }}</h2>
          <p class="mt-1.5 text-sm leading-relaxed text-white/75">{{ v.text }}</p>
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { h } from 'vue'

const INTERVAL = 3500
/** Jeda setelah pengunjung menggeser sendiri, sebelum otomatis lagi. */
const HOLD = 6000

const track = ref<HTMLElement | null>(null)
const active = ref(0)
let heldUntil = 0
let timer: ReturnType<typeof setInterval> | undefined

/** Jarak satu kartu; 0 saat carousel disembunyikan (desktop). */
function stepWidth(): number {
  const [first, second] = track.value?.children ?? []
  return first && second ? (second as HTMLElement).offsetLeft - (first as HTMLElement).offsetLeft : 0
}

function hold() {
  heldUntil = Date.now() + HOLD
}

function onScroll() {
  const step = stepWidth()
  if (step && track.value) active.value = Math.round(track.value.scrollLeft / step) % values.length
}

function advance() {
  const el = track.value
  const step = stepWidth()
  if (!el || !step || document.hidden || Date.now() < heldUntil) return

  let index = Math.round(el.scrollLeft / step)
  if (index >= values.length) {
    // Sudah di salinan kedua: kembali diam-diam ke kartu asli yang sama.
    index -= values.length
    el.scrollTo({ left: index * step, behavior: 'instant' })
  }
  el.scrollTo({ left: (index + 1) * step, behavior: 'smooth' })
}

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  timer = setInterval(advance, INTERVAL)
})
onUnmounted(() => clearInterval(timer))

function icon(paths: string[], color: string) {
  return () =>
    h(
      'svg',
      { width: 22, height: 22, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': true },
      paths.map((d) =>
        h('path', {
          d,
          stroke: color,
          'stroke-width': 1.6,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }),
      ),
    )
}

const values = [
  {
    icon: icon(['M10 2.5l2 4.2 4.5.5-3.3 3.1.9 4.5-4.1-2.3-4.1 2.3.9-4.5L3.5 7.2l4.5-.5z'], 'currentColor'),
    title: 'Desain Elegan',
    text: 'Template yang dirancang untuk memberikan kesan premium dan personal.',
  },
  {
    icon: icon(
      ['M8.5 11.5l3-3', 'M10.8 6.2l.9-.9a2.1 2.1 0 013 3l-.9.9', 'M9.2 13.8l-.9.9a2.1 2.1 0 01-3-3l.9-.9'],
      'currentColor',
    ),
    title: 'Mudah Dibagikan',
    text: 'Cukup kirim satu link melalui WhatsApp, Instagram, atau media sosial lainnya.',
  },
  {
    icon: icon(
      ['M10 17S3.5 12.6 3.5 8.9a3.4 3.4 0 016.5-1.4A3.4 3.4 0 0116.5 8.9C16.5 12.6 10 17 10 17z'],
      'currentColor',
    ),
    title: 'Interaktif & Personal',
    text: 'Dilengkapi countdown, galeri, RSVP, ucapan, love story, dan fitur lainnya.',
  },
  {
    icon: icon(['M11 2.5L4 11h4.5L9 17.5 16 9h-4.5z'], 'currentColor'),
    title: 'Cepat & Praktis',
    text: 'Tidak perlu cetak dan bisa langsung dibagikan kepada tamu.',
  },
]
</script>
