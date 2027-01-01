<template>
  <!--
    VINTAGE JAWA — marun, krem & emas dengan bingkai lengkung dan oval.
    Layout split diwarisi dari Azure Garden Aria; override di
    `assets/css/vintage-jawa.css`. Ornamen di `public/images/templates/vintage-jawa`.
  -->
  <div class="azure-garden azure-garden--aria vintage-jawa" :class="{ 'is-locked': phase !== 'opened' }">
    <InvitationOpening
      v-if="phase !== 'opened'"
      :data="data"
      visual=""
      backdrop-class="vj-cover-backdrop"
      left-class="az-aria-opening-panel"
      overlay-class="vj-cover-art"
      content-class="vj-cover-content"
      label-class="vj-cover-label"
      names-class="vj-cover-names"
      date-class="vj-cover-date"
      button-class="vj-button"
      :divider="false"
      :leaving="phase === 'opening'"
      @open="handleOpen"
    >
      <template #left>
        <AzureAriaPanel :data="data" :view="view" :florals="false" :background-image="data.leftCoverImage || data.coverImage" />
      </template>

      <template #under-button>
        <p class="vj-cover-guest">
          Kepada Bapak/Ibu/Saudara/i <strong>{{ guestName }}</strong>
        </p>
      </template>
    </InvitationOpening>

    <div class="az-aria-layout">
      <aside class="az-aria-aside" aria-label="Nama mempelai">
        <AzureAriaPanel :data="data" :view="view" :florals="false" :background-image="data.leftCoverImage || data.coverImage" />
      </aside>

      <div class="az-aria-col">
        <main :inert="phase !== 'opened' ? true : undefined" class="az-aria-main" aria-label="Undangan pernikahan">
          <!-- HERO -->
          <section
            id="az-opening"
            class="vj-hero"
            :class="{ 'vj-hero--entering': phase !== 'initial' }"
            tabindex="-1"
            aria-labelledby="vj-hero-title"
          >
            <div class="vj-hero__text">
              <p class="vj-monogram" aria-hidden="true">{{ view.couple.initials }}</p>
              <p class="vj-label">{{ data.invitationLabel || 'The Wedding Of' }}</p>
              <h1 id="vj-hero-title" class="vj-hero__names">
                {{ view.couple.first.shortName }} &amp; {{ view.couple.second.shortName }}
              </h1>
              <p class="vj-hero__date">{{ data.shortDateLabel || data.dateLabel }}</p>
            </div>
            <img class="vj-hero__candi" src="/images/templates/vintage-jawa/candi.svg" alt="" width="430" height="320">
            <div class="vj-florals vj-florals--bottom" aria-hidden="true">
              <img src="/images/templates/vintage-jawa/floral.svg" alt="" width="360" height="420">
              <img src="/images/templates/vintage-jawa/floral.svg" alt="" width="360" height="420">
            </div>
          </section>

          <!-- AYAT -->
          <section class="vj-section vj-section--paper">
            <img
              v-if="openingPhoto"
              class="vj-photo"
              :src="openingPhoto"
              alt="Foto pasangan mempelai"
              loading="lazy"
              data-az-reveal="scale"
            >
            <h2 class="vj-title" data-az-reveal="scale">With Love</h2>
            <p v-if="data.greeting" class="vj-greeting" data-az-reveal="scale">{{ data.greeting }}</p>
            <p v-for="(line, i) in data.opening" :key="i" class="vj-text" data-az-reveal="scale">{{ line }}</p>
            <blockquote v-if="data.verse?.text" data-az-reveal="scale">
              <p class="vj-text">“{{ data.verse.text }}”</p>
              <cite v-if="data.verse.source" class="vj-cite">({{ data.verse.source }})</cite>
            </blockquote>
          </section>

          <!-- MEMPELAI -->
          <section id="az-couple" class="vj-section vj-section--maroon" aria-labelledby="vj-couple-title">
            <div class="vj-frame">
              <h2 id="vj-couple-title" class="vj-title" data-az-reveal="scale">Bride &amp; Groom</h2>
              <p class="vj-text" data-az-reveal="scale">
                Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i serta kerabat sekalian untuk menghadiri acara pernikahan kami.
              </p>
              <template v-for="(person, index) in [view.couple.first, view.couple.second]" :key="person.role">
                <p v-if="index" class="vj-amp" aria-hidden="true">&amp;</p>
                <article class="vj-person" data-az-reveal="scale">
                  <div class="vj-oval">
                    <img v-if="person.photo" :src="person.photo" :alt="`Foto ${person.name}`" width="460" height="620" loading="lazy">
                    <span v-else>{{ person.initial }}</span>
                  </div>
                  <p class="vj-script">{{ person.shortName }}</p>
                  <h3 class="vj-person__name">{{ person.name }}</h3>
                  <p v-if="person.parentLine" class="vj-text">{{ person.parentLine }}</p>
                  <a
                    v-if="person.instagramUrl"
                    class="vj-button vj-button--small"
                    :href="person.instagramUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                  >{{ person.instagramLabel }}</a>
                </article>
              </template>
            </div>
          </section>

          <!-- HITUNG MUNDUR -->
          <section v-if="view.hasCountdown" class="vj-countdown" aria-labelledby="vj-countdown-title">
            <img v-if="data.closingImage || data.coverImage" :src="data.closingImage || data.coverImage" alt="" loading="lazy">
            <div class="vj-countdown__inner">
              <h2 id="vj-countdown-title" class="vj-title" data-az-reveal="scale">Save The Date</h2>
              <div class="vj-countdown__grid" role="timer" data-az-reveal="scale">
                <p v-for="unit in countdownUnits" :key="unit.label">
                  <strong>{{ unit.value }}</strong>{{ unit.label }}
                </p>
              </div>
              <p v-if="ready && passed" role="status">Hari bahagia telah berlangsung.</p>
            </div>
          </section>

          <!-- ACARA -->
          <section v-if="view.events.length" id="az-events" class="vj-section vj-section--maroon" aria-label="Rangkaian acara">
            <article v-for="(event, index) in view.events" :key="index" class="vj-arch" data-az-reveal="scale">
              <h2 class="vj-title">{{ event.title || 'Acara' }}</h2>
              <p v-if="event.date" class="vj-arch__date">{{ event.date }}</p>
              <p v-if="event.time" class="vj-text">Pukul : {{ event.time }}</p>
              <hr class="vj-rule">
              <p v-if="event.venue" class="vj-text"><strong>{{ event.venue }}</strong></p>
              <p v-if="event.address" class="vj-text">{{ event.address }}</p>
              <a v-if="event.mapsUrl" class="vj-button vj-button--gold" :href="event.mapsUrl" target="_blank" rel="noopener noreferrer">Lihat Lokasi</a>
              <div class="vj-florals vj-florals--inside" aria-hidden="true">
                <img src="/images/templates/vintage-jawa/floral.svg" alt="" loading="lazy">
                <img src="/images/templates/vintage-jawa/floral.svg" alt="" loading="lazy">
              </div>
            </article>
          </section>

          <!-- LOVE STORY -->
          <section v-if="view.story.length" id="az-story" class="vj-section vj-section--paper" aria-labelledby="vj-story-title">
            <h2 id="vj-story-title" class="vj-title" data-az-reveal="scale">Love Story</h2>
            <article v-for="(story, index) in view.story" :key="index" class="vj-story" data-az-reveal="scale">
              <img v-if="story.photo" class="vj-photo" :src="story.photo" :alt="story.title" loading="lazy">
              <h3 class="vj-story__title">{{ story.title }}</h3>
              <p v-if="story.year" class="vj-cite">{{ story.year }}</p>
              <p class="vj-text">{{ story.text }}</p>
            </article>
          </section>

          <!-- GALERI -->
          <section v-if="view.gallery.length" id="az-gallery" class="vj-section vj-section--paper" aria-labelledby="vj-gallery-title">
            <h2 id="vj-gallery-title" class="vj-title" data-az-reveal="scale">Galeri Foto</h2>
            <div data-az-reveal>
              <AzureGallery :items="view.gallery" theme-class="vintage-jawa-lightbox" />
            </div>
            <div v-if="view.video" data-az-reveal="scale">
              <AzureVideo :video="view.video" />
            </div>
          </section>

          <!-- LIVE STREAMING -->
          <section v-if="liveStreamUrl" class="vj-section vj-section--paper" aria-labelledby="vj-live-title">
            <h2 id="vj-live-title" class="vj-title" data-az-reveal="scale">Live Streaming</h2>
            <p class="vj-text" data-az-reveal="scale">
              Kami mengundang Bapak/Ibu/Saudara/i untuk menyaksikan pernikahan kami secara virtual melalui tautan di bawah ini.
            </p>
            <p class="vj-text" data-az-reveal="scale">{{ data.dateLabel }}</p>
            <a class="vj-button vj-button--gold" :href="liveStreamUrl" target="_blank" rel="noopener noreferrer" data-az-reveal="scale">
              {{ data.liveStream?.label || 'Tonton Siaran' }}
            </a>
          </section>

          <!-- AMPLOP DIGITAL -->
          <section v-if="view.gifts.length || view.giftAddress" id="az-gift" class="vj-section vj-section--maroon" aria-labelledby="vj-gift-title">
            <div class="vj-frame vj-frame--gold" data-az-reveal="scale">
              <h2 id="vj-gift-title" class="vj-title">Amplop Digital</h2>
              <p class="vj-text">
                Doa restu Anda merupakan karunia yang sangat berarti bagi kami. Jika memberi adalah ungkapan tanda kasih, Anda dapat memberi kado secara cashless.
              </p>
              <button type="button" class="vj-button vj-button--gold" :aria-expanded="giftOpen" aria-controls="vj-gift-list" @click="giftOpen = !giftOpen">
                {{ giftOpen ? 'Tutup' : 'Klik di Sini' }}
              </button>
              <div v-show="giftOpen" id="vj-gift-list">
                <div v-for="(gift, index) in view.gifts" :key="index" class="vj-gift">
                  <p class="vj-person__name">{{ gift.bank || 'Rekening' }}</p>
                  <p class="vj-gift__number">{{ gift.number }}</p>
                  <p v-if="gift.name" class="vj-text">a.n. {{ gift.name }}</p>
                  <button type="button" class="vj-button vj-button--small" @click="copyAccount(gift.number, index)">
                    {{ copiedIndex === index ? 'Tersalin' : 'Salin nomor' }}
                  </button>
                </div>
                <div v-if="view.giftAddress" class="vj-gift">
                  <p class="vj-person__name">Kirim hadiah ke</p>
                  <p class="vj-text">{{ view.giftAddress.name }} {{ view.giftAddress.phone }}</p>
                  <p class="vj-text">{{ view.giftAddress.address }}</p>
                </div>
              </div>
            </div>
          </section>

          <AzureRsvp :slug="rsvpSlug" :fallback-wishes="view.wishes" />

          <!-- PENUTUP -->
          <section id="az-closing" class="vj-section vj-section--paper vj-closing" aria-label="Penutup undangan">
            <div v-if="data.closingImage || data.coverImage" class="vj-oval vj-oval--arch" data-az-reveal="scale">
              <img :src="data.closingImage || data.coverImage" alt="Foto pasangan mempelai" loading="lazy">
            </div>
            <p v-for="(line, i) in data.closing" :key="i" class="vj-text" data-az-reveal="scale">{{ line }}</p>
            <p class="vj-title" data-az-reveal="scale">{{ view.couple.first.shortName }} &amp; {{ view.couple.second.shortName }}</p>
            <div class="vj-florals vj-florals--inside" aria-hidden="true">
              <img src="/images/templates/vintage-jawa/floral.svg" alt="" loading="lazy">
              <img src="/images/templates/vintage-jawa/floral.svg" alt="" loading="lazy">
            </div>
          </section>

          <div class="az-footer">
            <InvitationFooter
              bg-color="transparent"
              bg-color-deep="transparent"
              text-color="#F7ECDF"
              accent-color="#C4A062"
              label-color="rgba(247,236,223,0.78)"
              wa-icon-color="#7A2A30"
              wa-bg-color="#F7ECDF"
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
      bg-color="#7A2A30"
      icon-color="#F7ECDF"
      avoid-selector="#az-rsvp .az-rsvp__form"
    />
  </div>
</template>

<script setup lang="ts">
import type { InvitationData } from '~/types/invitation'
import { buildAzureGardenViewModel, guestFromQuery, safeHttpUrl } from '~/utils/azure-garden'
import { useCountdown } from '~/composables/useCountdown'
import { useAzureReveal } from '~/composables/useAzureReveal'
import InvitationOpening from '../sections/InvitationOpening.vue'
import InvitationFooter from '../sections/InvitationFooter.vue'
import InvitationMusic from '../sections/InvitationMusic.vue'
import AzureAriaPanel from './azure/AzureAriaPanel.vue'
import AzureGallery from './azure/AzureGallery.vue'
import AzureRsvp from './azure/AzureRsvp.vue'
import AzureVideo from './azure/AzureVideo.vue'

const props = withDefaults(defineProps<{ data: InvitationData, templateName?: string }>(), {
  templateName: 'Kraton Heritage',
})

const route = useRoute()
const phase = ref<'initial' | 'opening' | 'opened'>('initial')
const musicRef = ref<InstanceType<typeof InvitationMusic> | null>(null)
const copiedIndex = ref<number | null>(null)
const giftOpen = ref(false)
const reveal = useAzureReveal()

const view = computed(() => buildAzureGardenViewModel(props.data))
const guestName = computed(() => guestFromQuery(route.query.to ?? route.query.kepada))
const rsvpSlug = computed(() => String(route.params.slug ?? ''))
const openingPhoto = computed(() => props.data.heroImage?.trim() || props.data.coverImage?.trim())
const liveStreamUrl = computed(() => safeHttpUrl(props.data.liveStream?.url))

const { days, hours, minutes, seconds, passed, ready } = useCountdown(props.data.countdownTo || '')
const countdownUnits = computed(() => [
  { label: 'Hari', value: days.value },
  { label: 'Jam', value: hours.value },
  { label: 'Menit', value: minutes.value },
  { label: 'Detik', value: seconds.value },
].map(unit => ({ label: unit.label, value: ready.value ? String(unit.value).padStart(2, '0') : '--' })))

let revealTimer: ReturnType<typeof setTimeout> | undefined
let copyTimer: ReturnType<typeof setTimeout> | undefined

function handleOpen(): void {
  if (phase.value !== 'initial') {
    return
  }

  phase.value = 'opening'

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
})

onBeforeUnmount(() => {
  clearTimeout(revealTimer)
  clearTimeout(copyTimer)
  document.body.style.overflow = ''
})
</script>
