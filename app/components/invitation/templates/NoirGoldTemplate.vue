<template>
  <!--
    NOIR GOLD — editorial monochrome.
    Berbeda dari Azure Garden Aria: bukan split panel, melainkan kanvas
    editorial satu kolom dengan foto full-bleed, band foto sinematik, dan
    tipografi Cinzel + Jost. Semua elemen masuk bergantian dari kiri/kanan.
  -->
  <div class="azure-garden noir-gold" :class="{ 'is-locked': phase !== 'opened' }">
    <!-- COVER / OPENING GATE ------------------------------------------------ -->
    <div
      v-if="phase !== 'opened'"
      class="ng-cover"
      :class="{ 'is-leaving': phase === 'opening' }"
      role="dialog"
      aria-modal="true"
      aria-label="Opening undangan"
    >
      <div class="ng-cover__media">
        <img
          class="ng-cover__photo"
          :src="coverPhoto"
          alt="Foto pasangan mempelai"
          fetchpriority="high"
        >
      </div>
      <div class="ng-cover__shade" aria-hidden="true" />

      <div class="ng-cover__inner">
        <div class="ng-cover__top">
          <span class="ng-cover__monogram" aria-hidden="true">{{ view.couple.initials }}</span>
          <span class="ng-cover__stamp">{{ shortDate }}</span>
        </div>

        <div class="ng-cover__body">
          <p class="ng-cover__label">{{ data.invitationLabel || 'The Wedding Of' }}</p>

          <h1 class="ng-cover__names">
            <span class="ng-cover__name ng-cover__name--left">
              {{ data.couple.person1.shortName || data.couple.person1.name }}
            </span>
            <span class="ng-cover__amp" aria-hidden="true">&amp;</span>
            <span class="ng-cover__name ng-cover__name--right">
              {{ data.couple.person2.shortName || data.couple.person2.name }}
            </span>
          </h1>

          <div class="ng-cover__rule" aria-hidden="true">
            <span />
            <i />
            <span />
          </div>

          <p class="ng-cover__date">{{ data.dateLabel }}</p>

          <p v-if="guestName" class="ng-cover__guest">
            Kepada <strong>{{ guestName }}</strong>
          </p>
          <p v-else class="ng-cover__guest ng-cover__guest--muted">Mohon doa restu untuk hari bahagia kami</p>
        </div>

        <div class="ng-cover__foot">
          <button type="button" class="ng-btn" :disabled="phase === 'opening'" @click="handleOpen">
            Buka Undangan
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M4 12h15m0 0-5-5m5 5-5 5" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- MAIN --------------------------------------------------------------- -->
    <main :inert="phase !== 'opened' ? true : undefined" class="ng-main" aria-label="Undangan pernikahan">
      <!-- INTRO ----------------------------------------------------------- -->
      <section id="ng-opening" class="ng-section ng-section--ivory ng-intro" tabindex="-1" aria-labelledby="ng-intro-title">
        <figure
          v-if="view.couple.first.photo"
          class="ng-intro__portrait ng-intro__portrait--left"
          data-az-reveal
          data-ng-from="left"
          style="--az-i: 1"
          aria-hidden="true"
        >
          <img :src="view.couple.first.photo" alt="" width="853" height="1280" loading="lazy" decoding="async">
        </figure>
        <figure
          v-if="view.couple.second.photo"
          class="ng-intro__portrait ng-intro__portrait--right"
          data-az-reveal
          data-ng-from="right"
          style="--az-i: 2"
          aria-hidden="true"
        >
          <img :src="view.couple.second.photo" alt="" width="853" height="1280" loading="lazy" decoding="async">
        </figure>

        <div class="ng-wrap ng-intro__inner">
          <span class="ng-intro__monogram" data-az-reveal data-ng-from="left" aria-hidden="true">
            {{ view.couple.initials }}
          </span>
          <p class="ng-kicker" data-az-reveal data-ng-from="left" style="--az-i: 1">
            {{ data.invitationLabel || 'The Wedding Of' }}
          </p>
          <h1 id="ng-intro-title" class="ng-intro__title" data-az-reveal data-ng-from="left" style="--az-i: 2">
            {{ data.couple.person1.shortName || data.couple.person1.name }}
            <span aria-hidden="true">&amp;</span>
            {{ data.couple.person2.shortName || data.couple.person2.name }}
          </h1>
          <p v-if="data.greeting" class="ng-intro__greeting" data-az-reveal data-ng-from="right" style="--az-i: 3">
            {{ data.greeting }}
          </p>
          <div v-if="data.opening.length" class="ng-intro__body" data-az-reveal data-ng-from="right" style="--az-i: 4">
            <p v-for="(line, i) in data.opening" :key="i">{{ line }}</p>
          </div>

          <blockquote v-if="data.verse?.text" class="ng-verse" data-az-reveal data-ng-from="right" style="--az-i: 5">
            <p>“{{ data.verse.text }}”</p>
            <cite v-if="data.verse.source">{{ data.verse.source }}</cite>
          </blockquote>
        </div>
      </section>

      <!-- COUPLE ---------------------------------------------------------- -->
      <section id="ng-couple" class="ng-section ng-section--ivory ng-couple" aria-labelledby="ng-couple-title">
        <div class="ng-wrap">
          <header class="ng-head">
            <p class="ng-kicker" data-az-reveal data-ng-from="left">
              <span class="ng-kicker__index">01</span>
              Mempelai
            </p>
            <h2 id="ng-couple-title" class="ng-title" data-az-reveal data-ng-from="left" style="--az-i: 1">
              Dua nama, <em>satu cerita</em>
            </h2>
          </header>

          <div class="ng-couple__grid">
            <article
              v-for="(person, index) in [view.couple.first, view.couple.second]"
              :key="person.role"
              class="ng-person"
              :class="{ 'ng-person--right': index === 1 }"
              data-az-reveal
              :data-ng-from="index === 0 ? 'left' : 'right'"
            >
              <figure class="ng-person__frame">
                <img
                  v-if="person.photo"
                  :src="person.photo"
                  :alt="`Foto ${person.name}`"
                  width="768"
                  height="1024"
                  loading="lazy"
                  decoding="async"
                  class="ng-person__photo"
                >
                <div v-else class="ng-person__placeholder" aria-hidden="true">{{ person.initial }}</div>
                <figcaption class="ng-person__role">{{ person.role === 'pria' ? 'The Groom' : 'The Bride' }}</figcaption>
              </figure>

              <h3 class="ng-person__name">{{ person.name }}</h3>
              <p class="ng-person__short">{{ person.shortName }}</p>
              <p v-if="person.parentLine" class="ng-person__parent">{{ person.parentLine }}</p>
              <a
                v-if="person.instagramUrl"
                class="ng-person__ig"
                :href="person.instagramUrl"
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
                  <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
                </svg>
                {{ person.instagramLabel }}
              </a>
            </article>
          </div>
        </div>
      </section>

      <!-- COUNTDOWN BAND -------------------------------------------------- -->
      <section
        v-if="view.hasCountdown"
        id="ng-countdown"
        class="ng-band"
        aria-labelledby="ng-countdown-title"
      >
        <img class="ng-band__photo" :src="bandPhoto" alt="" aria-hidden="true" loading="lazy" decoding="async">
        <div class="ng-band__shade" aria-hidden="true" />
        <div class="ng-wrap ng-band__inner">
          <p class="ng-kicker ng-kicker--gold" data-az-reveal data-ng-from="left">
            <span class="ng-kicker__index">{{ shortDate }}</span>
            Menuju hari bahagia
          </p>
          <h2 id="ng-countdown-title" class="ng-band__title" data-az-reveal data-ng-from="left" style="--az-i: 1">
            {{ data.dateLabel }}
          </h2>

          <div class="ng-count">
            <div
              v-for="(unit, index) in countdownUnits"
              :key="unit.label"
              class="ng-count__cell"
              data-az-reveal
              :data-ng-from="index % 2 === 0 ? 'left' : 'right'"
              :style="{ '--az-i': index + 2 }"
            >
              <span class="ng-count__value">{{ unit.value }}</span>
              <span class="ng-count__label">{{ unit.label }}</span>
            </div>
          </div>

          <p v-if="passed" class="ng-band__passed" data-az-reveal data-ng-from="right">
            Alhamdulillah, hari bahagia telah tiba.
          </p>
        </div>
      </section>

      <!-- EVENTS ---------------------------------------------------------- -->
      <section v-if="view.events.length" id="ng-events" class="ng-section ng-section--black ng-events" aria-labelledby="ng-events-title">
        <div class="ng-wrap">
          <header class="ng-head ng-head--dark">
            <p class="ng-kicker ng-kicker--gold" data-az-reveal data-ng-from="left">
              <span class="ng-kicker__index">02</span>
              Rangkaian acara
            </p>
            <h2 id="ng-events-title" class="ng-title ng-title--light" data-az-reveal data-ng-from="left" style="--az-i: 1">
              Akad <em>&amp;</em> resepsi
            </h2>
          </header>

          <div class="ng-events__grid">
            <article
              v-for="(event, index) in view.events"
              :key="`${event.title}-${index}`"
              class="ng-event"
              data-az-reveal
              :data-ng-from="index % 2 === 0 ? 'left' : 'right'"
              :style="{ '--az-i': index + 1 }"
            >
              <span class="ng-event__no">0{{ index + 1 }}</span>
              <h3 class="ng-event__title">{{ event.title || 'Acara' }}</h3>
              <p v-if="event.date" class="ng-event__date">{{ event.date }}</p>
              <p v-if="event.time" class="ng-event__time">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="8.5" />
                  <path d="M12 7.5V12l3 1.8" />
                </svg>
                {{ event.time }}
              </p>
              <p v-if="event.venue" class="ng-event__venue">{{ event.venue }}</p>
              <p v-if="event.address" class="ng-event__address">{{ event.address }}</p>
              <a
                v-if="event.mapsUrl"
                class="ng-link"
                :href="event.mapsUrl"
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                  <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" />
                  <circle cx="12" cy="10" r="2.4" />
                </svg>
                Lihat lokasi
              </a>
            </article>
          </div>
        </div>
      </section>

      <!-- STORY ----------------------------------------------------------- -->
      <section v-if="view.story.length" id="ng-story" class="ng-section ng-section--ivory ng-story-section" aria-labelledby="ng-story-title">
        <div class="ng-wrap">
          <header class="ng-head">
            <p class="ng-kicker" data-az-reveal data-ng-from="left">
              <span class="ng-kicker__index">03</span>
              Cerita kami
            </p>
            <h2 id="ng-story-title" class="ng-title" data-az-reveal data-ng-from="left" style="--az-i: 1">
              Perjalanan <em>kami</em>
            </h2>
          </header>

          <ol class="ng-story">
            <li
              v-for="(item, index) in view.story"
              :key="`${item.year}-${index}`"
              class="ng-story__row"
              :class="{
                'ng-story__row--flip': index % 2 === 1,
                'ng-story__row--solo': !item.photo,
              }"
            >
              <div class="ng-story__body" data-az-reveal :data-ng-from="index % 2 === 0 ? 'left' : 'right'">
                <span class="ng-story__year">{{ item.year }}</span>
                <h3 class="ng-story__title">{{ item.title }}</h3>
                <p v-if="item.text" class="ng-story__text">{{ item.text }}</p>
              </div>

              <figure v-if="item.photo" class="ng-story__figure" data-az-reveal :data-ng-from="index % 2 === 0 ? 'right' : 'left'">
                <img :src="item.photo" :alt="item.title || 'Kenangan'" loading="lazy" decoding="async">
              </figure>
              <div v-else class="ng-story__mark" aria-hidden="true" />
            </li>
          </ol>
        </div>
      </section>

      <!-- GALLERY --------------------------------------------------------- -->
      <section v-if="view.gallery.length" id="ng-gallery" class="ng-section ng-section--ivory ng-gallery" aria-labelledby="ng-gallery-title">
        <div class="ng-wrap">
          <header class="ng-head">
            <p class="ng-kicker" data-az-reveal data-ng-from="left">
              <span class="ng-kicker__index">04</span>
              Galeri
            </p>
            <h2 id="ng-gallery-title" class="ng-title" data-az-reveal data-ng-from="left" style="--az-i: 1">
              Potongan <em>kenangan</em>
            </h2>
          </header>

          <div data-az-reveal data-ng-from="right" style="--az-i: 2">
            <AzureGallery :items="view.gallery" theme-class="noir-gold-lightbox" />
          </div>
        </div>
      </section>

      <!-- VIDEO ----------------------------------------------------------- -->
      <section v-if="view.video" id="ng-video" class="ng-section ng-section--black ng-video" aria-labelledby="ng-video-title">
        <div class="ng-wrap">
          <header class="ng-head ng-head--dark">
            <p class="ng-kicker ng-kicker--gold" data-az-reveal data-ng-from="left">
              <span class="ng-kicker__index">05</span>
              Video
            </p>
            <h2 id="ng-video-title" class="ng-title ng-title--light" data-az-reveal data-ng-from="left" style="--az-i: 1">
              Sebuah <em>kisah</em>
            </h2>
          </header>
          <div data-az-reveal data-ng-from="right" style="--az-i: 2">
            <AzureVideo :video="view.video" />
          </div>
        </div>
      </section>

      <!-- GIFT ------------------------------------------------------------ -->
      <section v-if="view.gifts.length || view.giftAddress" id="ng-gift" class="ng-section ng-section--black ng-gift" aria-labelledby="ng-gift-title">
        <div class="ng-wrap">
          <header class="ng-head ng-head--dark">
            <p class="ng-kicker ng-kicker--gold" data-az-reveal data-ng-from="left">
              <span class="ng-kicker__index">06</span>
              Tanda kasih
            </p>
            <h2 id="ng-gift-title" class="ng-title ng-title--light" data-az-reveal data-ng-from="left" style="--az-i: 1">
              Tanda <em>kasih</em>
            </h2>
            <p class="ng-lede ng-lede--dark" data-az-reveal data-ng-from="left" style="--az-i: 2">
              Doa restu Anda adalah hadiah terbaik. Bila ingin berbagi, kami sediakan dengan penuh syukur.
            </p>
          </header>

          <div v-if="view.gifts.length || view.giftAddress" class="ng-gift__layout">
            <div v-if="view.giftAddress" class="ng-gift__address" data-az-reveal data-ng-from="left">
              <p class="ng-gift__address-label">Kirim hadiah</p>
              <p class="ng-gift__address-name">{{ view.giftAddress.name }}</p>
              <p v-if="view.giftAddress.phone" class="ng-gift__address-line">{{ view.giftAddress.phone }}</p>
              <p class="ng-gift__address-line">{{ view.giftAddress.address }}</p>
            </div>

            <div v-if="view.gifts.length" class="ng-gift__grid">
              <article
                v-for="(gift, index) in view.gifts"
                :key="`${gift.bank}-${index}`"
                class="ng-gift__card"
                data-az-reveal
                :data-ng-from="index % 2 === 0 ? 'right' : 'left'"
              >
                <span class="ng-gift__bank">{{ gift.bank }}</span>
                <span class="ng-gift__number">{{ gift.number }}</span>
                <span class="ng-gift__name">a.n. {{ gift.name }}</span>
                <button type="button" class="ng-gift__copy" @click="copyAccount(gift.number, index)">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                    <rect x="8" y="8" width="12" height="12" rx="2" />
                    <path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" />
                  </svg>
                  {{ copiedIndex === index ? 'Tersalin' : 'Salin nomor' }}
                </button>
              </article>
            </div>
          </div>
        </div>
      </section>

      <!-- RSVP ------------------------------------------------------------ -->
      <div class="ng-rsvp">
        <AzureRsvp :slug="rsvpSlug" :fallback-wishes="view.wishes" />
      </div>

      <!-- CLOSING --------------------------------------------------------- -->
      <section id="ng-closing" class="ng-closing" aria-labelledby="ng-closing-title">
        <img
          class="ng-closing__photo"
          :src="closingPhoto"
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
        >
        <div class="ng-closing__shade" aria-hidden="true" />
        <div class="ng-wrap ng-closing__inner">
          <h2 id="ng-closing-title" class="sr-only">Penutup undangan</h2>
          <div v-if="data.closing.length" class="ng-closing__lines">
            <p
              v-for="(line, i) in data.closing"
              :key="i"
              data-az-reveal
              :data-ng-from="i % 2 === 0 ? 'left' : 'right'"
            >
              {{ line }}
            </p>
          </div>
          <p class="ng-closing__names" data-az-reveal data-ng-from="left" style="--az-i: 2">
            <span>{{ data.couple.person1.shortName || data.couple.person1.name }}</span>
            <em aria-hidden="true">&amp;</em>
            <span>{{ data.couple.person2.shortName || data.couple.person2.name }}</span>
          </p>
          <p v-if="data.dateLabel" class="ng-closing__date" data-az-reveal data-ng-from="right" style="--az-i: 3">
            {{ data.dateLabel }}
          </p>
        </div>
      </section>

      <!-- FOOTER — gradasi hitam menyatu dengan fade closing di atasnya. -->
      <div class="ng-footer">
        <InvitationFooter
          bg-color="transparent"
          bg-color-deep="transparent"
          text-color="#EFE8DA"
          accent-color="#C2A45F"
          label-color="rgba(216,200,164,0.8)"
          wa-icon-color="#0B0B0B"
          wa-bg-color="#EFE8DA"
          :template-name="templateName"
        />
      </div>
    </main>

    <InvitationMusic
      v-if="data.musicUrl"
      ref="musicRef"
      :src="data.musicUrl"
      bg-color="#141414"
      icon-color="#E7D9B4"
      avoid-selector="#az-rsvp .az-rsvp__form"
    />

    <a
      v-if="phase === 'opened'"
      ref="backtopEl"
      href="#ng-opening"
      class="az-backtop"
      :class="backtopYielding ? 'az-backtop--yielding' : ''"
      :tabindex="backtopYielding ? -1 : undefined"
      :aria-hidden="backtopYielding ? 'true' : undefined"
      aria-label="Kembali ke awal undangan"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m6 14 6-6 6 6" />
      </svg>
    </a>
  </div>
</template>

<script setup lang="ts">
import type { InvitationData } from '~/types/invitation'
import { buildAzureGardenViewModel, guestFromQuery } from '~/utils/azure-garden'
import { useCountdown } from '~/composables/useCountdown'
import { useAzureReveal } from '~/composables/useAzureReveal'
import InvitationFooter from '../sections/InvitationFooter.vue'
import InvitationMusic from '../sections/InvitationMusic.vue'
import AzureGallery from './azure/AzureGallery.vue'
import AzureRsvp from './azure/AzureRsvp.vue'
import AzureVideo from './azure/AzureVideo.vue'

const props = withDefaults(defineProps<{ data: InvitationData, templateName?: string }>(), {
  templateName: 'Onyx Imperial',
})

type Phase = 'initial' | 'opening' | 'opened'

const route = useRoute()
const phase = ref<Phase>('initial')
const musicRef = ref<InstanceType<typeof InvitationMusic> | null>(null)
const backtopEl = ref<HTMLElement | null>(null)
const copiedIndex = ref<number | null>(null)
const reveal = useAzureReveal()

const { yielding: backtopYielding } = useFloatingAvoid(backtopEl, () => '#az-rsvp .az-rsvp__form')

const guestName = computed(() => guestFromQuery(route.query.to ?? route.query.kepada))
const rsvpSlug = computed(() => String(route.params.slug ?? ''))
const view = computed(() => buildAzureGardenViewModel(props.data))
const countdown = useCountdown(props.data.countdownTo || '')
const { days, hours, minutes, seconds, passed, ready } = countdown
const reduceMotion = ref(false)

const countdownUnits = computed(() => [
  { label: 'Hari', value: ready.value ? String(days.value).padStart(2, '0') : '--' },
  { label: 'Jam', value: ready.value ? String(hours.value).padStart(2, '0') : '--' },
  { label: 'Menit', value: ready.value ? String(minutes.value).padStart(2, '0') : '--' },
  { label: 'Detik', value: ready.value ? String(seconds.value).padStart(2, '0') : '--' },
])

const coverPhoto = computed(() =>
  props.data.coverImage
  || props.data.heroSlides?.[0]?.src
  || view.value.couple.second.photo
  || view.value.couple.first.photo,
)

const closingPhoto = computed(() =>
  props.data.closingImage
  || props.data.coverImage
  || props.data.heroSlides?.[0]?.src
  || view.value.couple.first.photo,
)

const bandPhoto = computed(() =>
  props.data.heroImage
  || props.data.heroSlides?.[1]?.src
  || props.data.heroSlides?.[0]?.src
  || props.data.coverImage
  || closingPhoto.value,
)

const shortDate = computed(() => props.data.shortDateLabel || props.data.dateLabel || '')

let revealTimer: ReturnType<typeof setTimeout> | null = null
let copyTimer: ReturnType<typeof setTimeout> | null = null

function lockScroll(): void {
  if (import.meta.client) {
    document.body.style.overflow = 'hidden'
  }
}

function unlockScroll(): void {
  if (import.meta.client) {
    document.body.style.overflow = ''
  }
}

function handleOpen(): void {
  if (phase.value !== 'initial') {
    return
  }

  phase.value = 'opening'

  try {
    musicRef.value?.play()
  }
  catch {
    // Autoplay ditolak: kontrol musik tetap tersedia.
  }

  if (import.meta.client) {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const delay = reduceMotion.value ? 0 : 1000

  revealTimer = setTimeout(() => {
    phase.value = 'opened'
    unlockScroll()
    nextTick(() => {
      reveal.observe()
      document.getElementById('ng-opening')?.focus?.({ preventScroll: true })
    })
  }, delay)
}

async function copyAccount(number: string, index: number): Promise<void> {
  copiedIndex.value = index

  try {
    await navigator.clipboard.writeText(number.replace(/\s/g, ''))
  }
  catch {
    // Clipboard tidak tersedia (mis. konteks non-secure): label tetap berubah.
  }

  if (copyTimer) {
    clearTimeout(copyTimer)
  }

  copyTimer = setTimeout(() => {
    if (copiedIndex.value === index) {
      copiedIndex.value = null
    }
  }, 2400)
}

onMounted(() => {
  reduceMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  lockScroll()
})

watch(phase, (value) => {
  if (value === 'opened') {
    unlockScroll()
  }
})

onBeforeUnmount(() => {
  if (revealTimer) {
    clearTimeout(revealTimer)
  }

  if (copyTimer) {
    clearTimeout(copyTimer)
  }

  unlockScroll()
})
</script>
