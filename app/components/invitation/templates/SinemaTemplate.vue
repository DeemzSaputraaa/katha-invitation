<template>
  <!--
    SINEMA — satu latar video memenuhi layar, isi undangan di-scroll di atasnya.
    Layout split diwarisi dari Azure Garden Aria; gaya di `assets/css/sinema.css`.
    Video diambil dari `data.backgroundVideo`; bila kosong, foto cover dipakai
    sebagai latar dengan zoom pelan.
  -->
  <div class="azure-garden azure-garden--aria sinema" :class="{ 'is-locked': phase !== 'opened' }" :style="themeVars">
    <InvitationOpening
      v-if="phase !== 'opened'"
      :data="data"
      visual=""
      backdrop-class="sn-cover-backdrop"
      left-class="az-aria-opening-panel"
      overlay-class="sn-cover-shade"
      content-class="sn-cover-content"
      label-class="sn-label"
      names-class="sn-cover-names"
      date-class="sn-cover-date"
      button-class="sn-button"
      :divider="false"
      :leaving="phase === 'opening'"
      @open="handleOpen"
    >
      <template #left>
        <AzureAriaPanel :data="data" :view="view" :florals="false" :background-image="panelPhoto" />
      </template>

      <template #under-button>
        <p class="sn-cover-guest">
          Kepada Yth. Bapak/Ibu/Saudara/i <strong>{{ guestName }}</strong>
        </p>
      </template>
    </InvitationOpening>

    <div class="az-aria-layout">
      <aside class="az-aria-aside" aria-label="Nama mempelai">
        <AzureAriaPanel :data="data" :view="view" :florals="false" :background-image="panelPhoto" />
      </aside>

      <div class="az-aria-col">
        <div class="sn-backdrop" aria-hidden="true">
          <video
            v-if="videoSrc"
            ref="videoRef"
            :src="videoSrc"
            :poster="poster || undefined"
            autoplay
            loop
            muted
            playsinline
            preload="auto"
          />
          <img v-else-if="poster" class="sn-backdrop__still" :src="poster" alt="">
        </div>

        <main :inert="phase !== 'opened' ? true : undefined" class="az-aria-main" aria-label="Undangan pernikahan">
          <!-- HERO -->
          <section id="az-opening" class="sn-hero" tabindex="-1" aria-labelledby="sn-hero-title">
            <div data-az-reveal="scale">
              <h1 id="sn-hero-title" class="sn-names">
                <span>{{ view.couple.first.shortName }}</span>
                <span>{{ view.couple.second.shortName }}</span>
                <i aria-hidden="true">&amp;</i>
              </h1>
              <p class="sn-date">{{ data.shortDateLabel || data.dateLabel }}</p>
            </div>
            <p class="sn-scroll" aria-hidden="true">Scroll ke bawah</p>
          </section>

          <!-- AYAT -->
          <section class="sn-section">
            <blockquote v-if="data.verse?.text" data-az-reveal="scale">
              <cite v-if="data.verse.source" class="sn-cite">({{ data.verse.source }})</cite>
              <p class="sn-text">{{ data.verse.text }}</p>
            </blockquote>
            <p v-if="data.greeting" class="sn-subtitle" data-az-reveal="scale">{{ data.greeting }}</p>
            <p v-for="(line, i) in data.opening" :key="i" class="sn-text" data-az-reveal="scale">{{ line }}</p>
          </section>

          <!-- MEMPELAI -->
          <section id="az-couple" aria-label="Mempelai">
            <article
              v-for="(person, index) in [view.couple.first, view.couple.second]"
              :key="person.role"
              class="sn-person"
              :class="{ 'sn-person--right': index === 1 }"
            >
              <div class="sn-person__photo">
                <img v-if="person.photo" :src="person.photo" :alt="`Foto ${person.name}`" loading="lazy">
                <span class="sn-vertical" aria-hidden="true">{{ index === 0 ? personLabels[0] : personLabels[1] }}</span>
              </div>
              <div class="sn-person__text" data-az-reveal="scale">
                <p class="sn-person__short">{{ person.shortName }}</p>
                <h2 class="sn-person__name">{{ person.name }}</h2>
                <p v-if="person.parentLine" class="sn-text">{{ person.parentLine }}</p>
                <a
                  v-if="person.instagramUrl"
                  class="sn-button sn-button--small"
                  :href="person.instagramUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                >{{ person.instagramLabel }}</a>
              </div>
            </article>
          </section>

          <!-- LOVE STORY -->
          <section v-if="view.story.length" id="az-story" class="sn-section" aria-labelledby="sn-story-title">
            <h2 id="sn-story-title" class="sn-title" data-az-reveal="scale">Our Beautiful Journey</h2>
            <article
              v-for="(story, index) in view.story"
              :key="index"
              class="sn-story"
              :class="{ 'sn-story--right': index % 2 === 0 }"
              data-az-reveal="scale"
            >
              <img v-if="story.photo" :src="story.photo" :alt="story.title" loading="lazy">
              <h3 class="sn-subtitle">{{ story.title }}</h3>
              <p v-if="story.year" class="sn-cite">{{ story.year }}</p>
              <p class="sn-text">{{ story.text }}</p>
            </article>
          </section>

          <!-- HITUNG MUNDUR -->
          <section v-if="view.hasCountdown" class="sn-section sn-countdown" aria-labelledby="sn-countdown-title">
            <p class="sn-vertical" aria-hidden="true">{{ data.shortDateLabel }}</p>
            <h2 id="sn-countdown-title" class="sn-title" data-az-reveal="scale">A Step Closer to Forever</h2>
            <div class="sn-countdown__grid" role="timer" data-az-reveal="scale">
              <p v-for="unit in countdownUnits" :key="unit.label">
                <strong>{{ unit.value }}</strong>{{ unit.label }}
              </p>
            </div>
            <p v-if="ready && passed" role="status">Hari bahagia telah berlangsung.</p>
          </section>

          <!-- ACARA -->
          <section v-if="view.events.length" id="az-events" class="sn-section" aria-label="Rangkaian acara">
            <article v-for="(event, index) in view.events" :key="index" class="sn-event" data-az-reveal="scale">
              <h2 class="sn-title">{{ event.title || 'Acara' }}</h2>
              <div v-if="eventDates[index]" class="sn-event__date">
                <span>{{ eventDates[index]!.weekday }}</span>
                <strong>{{ eventDates[index]!.day }}</strong>
                <span>{{ eventDates[index]!.month }}</span>
              </div>
              <p v-else-if="event.date" class="sn-subtitle">{{ event.date }}</p>
              <p v-if="event.time" class="sn-text">{{ event.time }}</p>
              <p v-if="event.venue" class="sn-text"><strong>{{ event.venue }}</strong></p>
              <p v-if="event.address" class="sn-text">{{ event.address }}</p>
              <a v-if="event.mapsUrl" class="sn-button" :href="event.mapsUrl" target="_blank" rel="noopener noreferrer">Buka Maps</a>
            </article>
          </section>

          <!-- LIVE STREAMING -->
          <section v-if="liveStreamUrl" class="sn-section" aria-labelledby="sn-live-title">
            <h2 id="sn-live-title" class="sn-title" data-az-reveal="scale">Live Streaming</h2>
            <p class="sn-text" data-az-reveal="scale">
              Bapak/Ibu/Saudara/i yang ingin menyaksikan rangkaian acara secara virtual dapat melalui tautan berikut.
            </p>
            <a class="sn-button" :href="liveStreamUrl" target="_blank" rel="noopener noreferrer" data-az-reveal="scale">
              {{ data.liveStream?.label || 'Tonton Siaran' }}
            </a>
          </section>

          <AzureRsvp :slug="rsvpSlug" :fallback-wishes="view.wishes" />

          <!-- GALERI -->
          <section v-if="view.gallery.length" id="az-gallery" class="sn-section" aria-labelledby="sn-gallery-title">
            <h2 id="sn-gallery-title" class="sn-title" data-az-reveal="scale">Moments of Us</h2>
            <p class="sn-script" data-az-reveal="scale">Setiap langkah punya cerita, setiap momen punya arti.</p>
            <div data-az-reveal>
              <AzureGallery :items="view.gallery" theme-class="sinema-lightbox" :theme-style="themeVars" />
            </div>
            <div v-if="view.video" data-az-reveal="scale">
              <AzureVideo :video="view.video" />
            </div>
          </section>

          <!-- HADIAH -->
          <section v-if="view.gifts.length || view.giftAddress" id="az-gift" class="sn-section" aria-labelledby="sn-gift-title">
            <h2 id="sn-gift-title" class="sn-title" data-az-reveal="scale">Wedding Gift</h2>
            <p class="sn-text" data-az-reveal="scale">
              Tanpa mengurangi rasa hormat, Bapak/Ibu/Saudara/i yang ingin memberikan hadiah kepada kedua mempelai dapat melalui berikut ini.
            </p>
            <button type="button" class="sn-button" :aria-expanded="giftOpen" aria-controls="sn-gift-list" @click="giftOpen = !giftOpen">
              {{ giftOpen ? 'Tutup' : 'Klik di Sini' }}
            </button>
            <div v-show="giftOpen" id="sn-gift-list" class="sn-gifts">
              <div v-for="(gift, index) in view.gifts" :key="index" class="sn-gift">
                <p class="sn-subtitle">{{ gift.bank || 'Rekening' }}</p>
                <p class="sn-gift__number">{{ gift.number }}</p>
                <p v-if="gift.name" class="sn-text">a.n. {{ gift.name }}</p>
                <button type="button" class="sn-button sn-button--small" @click="copyAccount(gift.number, index)">
                  {{ copiedIndex === index ? 'Tersalin' : 'Salin nomor' }}
                </button>
              </div>
              <div v-if="view.giftAddress" class="sn-gift">
                <p class="sn-subtitle">Kirim Hadiah Fisik</p>
                <p class="sn-text">{{ view.giftAddress.name }} {{ view.giftAddress.phone }}</p>
                <p class="sn-text">{{ view.giftAddress.address }}</p>
              </div>
            </div>
          </section>

          <!-- PENUTUP -->
          <section id="az-closing" class="sn-section sn-closing" aria-label="Penutup undangan">
            <p v-for="(line, i) in data.closing" :key="i" class="sn-text" data-az-reveal="scale">{{ line }}</p>
            <p class="sn-title" data-az-reveal="scale">{{ view.couple.first.shortName }} &amp; {{ view.couple.second.shortName }}</p>
          </section>

          <div class="az-footer">
            <InvitationFooter
              bg-color="transparent"
              bg-color-deep="transparent"
              :text-color="colors.text"
              :accent-color="colors.accent"
              :label-color="`${colors.text}c7`"
              :wa-icon-color="colors.background"
              :wa-bg-color="colors.text"
              :template-name="templateName"
            />
          </div>
        </main>
      </div>
    </div>

    <InvitationMusic
      v-if="data.musicUrl"
      ref="musicRef"
      :src="data.musicUrl"
      :bg-color="`${colors.background}bf`"
      :icon-color="colors.text"
      avoid-selector="#az-rsvp .az-rsvp__form"
    />
  </div>
</template>

<script setup lang="ts">
import type { InvitationData } from '~/types/invitation'
import { buildAzureGardenViewModel, guestFromQuery, safeHttpUrl } from '~/utils/azure-garden'
import { defaultThemeColors, normalizeTheme, sinemaThemeVars } from '~/utils/invitation-theme'
import { useCountdown } from '~/composables/useCountdown'
import { useAzureReveal } from '~/composables/useAzureReveal'
import InvitationOpening from '../sections/InvitationOpening.vue'
import InvitationFooter from '../sections/InvitationFooter.vue'
import InvitationMusic from '../sections/InvitationMusic.vue'
import AzureAriaPanel from './azure/AzureAriaPanel.vue'
import AzureGallery from './azure/AzureGallery.vue'
import AzureRsvp from './azure/AzureRsvp.vue'
import AzureVideo from './azure/AzureVideo.vue'

const props = withDefaults(defineProps<{ data: InvitationData, templateName?: string, theme?: Record<string, unknown> }>(), {
  templateName: 'Velvet Cinema',
  theme: () => ({}),
})

const themeVars = computed(() => sinemaThemeVars(props.theme))
const colors = computed(() => {
  const { background, text, accent } = normalizeTheme(props.theme)
  return {
    background: background ?? defaultThemeColors.background,
    text: text ?? defaultThemeColors.text,
    accent: accent ?? defaultThemeColors.accent,
  }
})

const personLabels = ['The Bride', 'The Groom'] as const

const route = useRoute()
const phase = ref<'initial' | 'opening' | 'opened'>('initial')
const musicRef = ref<InstanceType<typeof InvitationMusic> | null>(null)
const videoRef = ref<HTMLVideoElement | null>(null)
const copiedIndex = ref<number | null>(null)
const giftOpen = ref(false)
const reveal = useAzureReveal()

const view = computed(() => buildAzureGardenViewModel(props.data))
const guestName = computed(() => guestFromQuery(route.query.to ?? route.query.kepada))
const rsvpSlug = computed(() => String(route.params.slug ?? ''))
const videoSrc = computed(() => props.data.backgroundVideo?.trim() || '')
const poster = computed(() => props.data.heroImage?.trim() || props.data.coverImage?.trim() || '')
const panelPhoto = computed(() => props.data.leftCoverImage || props.data.coverImage)
const liveStreamUrl = computed(() => safeHttpUrl(props.data.liveStream?.url))

// Filter harus sama dengan `view.events` agar indeksnya sejajar.
const eventDates = computed(() => (props.data.events ?? [])
  .filter(event => event.title?.trim() || event.date?.trim() || event.venue?.trim())
  .map((event) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(event.date ?? '')) {
      return null
    }

    const date = new Date(`${event.date}T00:00:00Z`)
    const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('id-ID', { ...options, timeZone: 'UTC' }).format(date)

    return {
      weekday: format({ weekday: 'long' }),
      day: format({ day: '2-digit' }),
      month: format({ month: 'long', year: 'numeric' }),
    }
  }))

const { days, hours, minutes, seconds, passed, ready } = useCountdown(props.data.countdownTo || '')
const countdownUnits = computed(() => [
  { label: 'Hari', value: days.value },
  { label: 'Jam', value: hours.value },
  { label: 'Menit', value: minutes.value },
  { label: 'Detik', value: seconds.value },
].map(unit => ({ label: unit.label, value: ready.value ? String(unit.value).padStart(2, '0') : '--' })))

let revealTimer: ReturnType<typeof setTimeout> | undefined
let copyTimer: ReturnType<typeof setTimeout> | undefined

function playVideo(): void {
  const video = videoRef.value

  if (!video || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video?.pause()
    return
  }

  // Autoplay hanya diizinkan browser bila video benar-benar bisu.
  video.muted = true
  video.play().catch(() => {
    // Ditolak (mis. mode hemat daya): poster tetap tampil.
  })
}

function handleOpen(): void {
  if (phase.value !== 'initial') {
    return
  }

  phase.value = 'opening'
  playVideo()

  // Klik tombol adalah user gesture, jadi audio boleh diputar.
  try {
    musicRef.value?.play()
  }
  catch {
    // Autoplay ditolak: kontrol musik tetap tersedia.
  }

  window.scrollTo({ top: 0, behavior: 'auto' })
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  revealTimer = setTimeout(() => {
    phase.value = 'opened'
    document.body.style.overflow = ''
    nextTick(() => {
      reveal.observe()
      document.getElementById('az-opening')?.focus({ preventScroll: true })
    })
  }, reduce ? 0 : 1000)
}

async function copyAccount(number: string, index: number): Promise<void> {
  copiedIndex.value = index

  try {
    await navigator.clipboard.writeText(number.replace(/\s/g, ''))
  }
  catch {
    // Clipboard tidak tersedia (konteks non-secure).
  }

  clearTimeout(copyTimer)
  copyTimer = setTimeout(() => {
    copiedIndex.value = null
  }, 2400)
}

onMounted(() => {
  document.body.style.overflow = 'hidden'
  playVideo()
})

onBeforeUnmount(() => {
  clearTimeout(revealTimer)
  clearTimeout(copyTimer)
  document.body.style.overflow = ''
})
</script>
