<template>
  <!--
    CIELA — langit fajar ke senja, tanpa bunga.

    Bahasa desain (berbeda dari template lain):
    - Satu gradasi vertikal menerus dari blush → lilac → periwinkle → navy,
      bukan blok warna yang bolak-balik (itu yang membuat warna terasa keruh).
    - Layout kolom editorial terpusat dengan lebar yang berganti per section
      (sempit / sedang / lebar), bukan panel kiri-kanan yang diam.
    - Tipografi Prata (didone) + Outfit, dengan lockup nama bertingkat.
    - Animasi masuk: mask-reveal untuk judul, blur-rise untuk teks,
      clip-rise untuk gambar.
  -->
  <div class="azure-garden ciela" :class="{ 'is-locked': phase !== 'opened' }">
    <!-- OPENING — FULL SCREEN ------------------------------------------------ -->
    <div
      v-if="phase !== 'opened'"
      class="cl-cover"
      :class="{ 'is-leaving': phase === 'opening' }"
      role="dialog"
      aria-modal="true"
      aria-label="Opening undangan"
    >
      <div class="cl-cover__media">
        <img
          class="cl-cover__photo"
          :src="coverPhoto"
          alt="Foto pasangan mempelai"
          fetchpriority="high"
        >
      </div>
      <div class="cl-cover__veil" aria-hidden="true" />

      <div class="cl-cover__inner">
        <header class="cl-cover__top">
          <span class="cl-cover__mark">{{ view.couple.initials }}</span>
          <span class="cl-cover__stamp">{{ shortDate }}</span>
        </header>

        <div class="cl-cover__body">
          <p class="cl-kicker">{{ data.invitationLabel || 'The Wedding Of' }}</p>

          <p class="cl-names cl-names--cover">
            <span class="cl-names__first">{{ firstName }}</span>
            <span class="cl-names__amp" aria-hidden="true">&amp;</span>
            <span class="cl-names__second">{{ secondName }}</span>
          </p>

          <span class="cl-hair" aria-hidden="true" />

          <p class="cl-cover__date">{{ data.dateLabel }}</p>

          <p v-if="guestName" class="cl-cover__guest">
            Kepada <strong>{{ guestName }}</strong>
          </p>
          <p v-else class="cl-cover__guest cl-cover__guest--muted">
            Mohon doa restu untuk hari bahagia kami
          </p>

          <button type="button" class="cl-btn" :disabled="phase === 'opening'" @click="handleOpen">
            Buka Undangan
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M4 12h15m0 0-5-5m5 5-5 5" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- PROGRESS + RAIL ------------------------------------------------------ -->
    <div v-if="phase === 'opened'" class="cl-progress" aria-hidden="true">
      <span :style="{ transform: `scaleX(${progress})` }" />
    </div>

    <nav v-if="phase === 'opened'" class="cl-rail" aria-label="Navigasi bagian undangan">
      <ol>
        <li v-for="item in railItems" :key="item.id">
          <a
            :href="`#${item.id}`"
            :class="{ 'is-active': activeId === item.id }"
            :aria-current="activeId === item.id ? 'true' : undefined"
          >
            <span class="cl-rail__numeral">{{ item.numeral }}</span>
            <span class="cl-rail__label">{{ item.label }}</span>
          </a>
        </li>
      </ol>
    </nav>

    <main :inert="phase !== 'opened' ? true : undefined" class="cl-main" aria-label="Undangan pernikahan">
      <!-- HERO — foto penuh layar -------------------------------------------- -->
      <section id="cl-hero" class="cl-hero" tabindex="-1" aria-labelledby="cl-hero-title">
        <div class="cl-hero__media">
          <img
            class="cl-hero__photo"
            :src="heroPhoto"
            alt=""
            aria-hidden="true"
            fetchpriority="high"
            decoding="async"
          >
        </div>
        <div class="cl-hero__veil" aria-hidden="true" />

        <div class="cl-hero__inner cl-wrap">
          <p class="cl-kicker cl-hero__kicker">{{ data.invitationLabel || 'The Wedding Of' }}</p>

          <h1 id="cl-hero-title" class="cl-names cl-names--hero">
            <span class="cl-names__first">{{ firstName }}</span>
            <span class="cl-names__amp" aria-hidden="true">&amp;</span>
            <span class="cl-names__second">{{ secondName }}</span>
          </h1>

          <span class="cl-hair cl-hair--light" aria-hidden="true" />

          <p class="cl-hero__date">{{ data.dateLabel }}</p>

          <p v-if="guestName" class="cl-hero__guest">
            Kepada <strong>{{ guestName }}</strong>
          </p>

          <a class="cl-hero__cue" href="#cl-intro">
            <span>Buka cerita</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 4v15m0 0-5-5m5 5 5-5" />
            </svg>
          </a>
        </div>
      </section>

      <!-- INTRO ------------------------------------------------------------- -->
      <section id="cl-intro" class="cl-sec cl-sec--intro" aria-labelledby="cl-intro-title">
        <div class="cl-wrap cl-wrap--narrow">
          <p class="cl-sec__label" data-az-reveal>
            <span class="cl-sec__numeral">I</span>
            <span class="cl-sec__name">Pembuka</span>
          </p>

          <h2 id="cl-intro-title" class="cl-head cl-mask" data-az-reveal data-cl-variant="mask">
            <span>Sebuah <em>undangan</em></span>
          </h2>

          <span class="cl-hair" data-az-reveal data-cl-variant="line" aria-hidden="true" />

          <p v-if="data.greeting" class="cl-greeting" data-az-reveal style="--cl-i: 1">
            {{ data.greeting }}
          </p>

          <div v-if="data.opening.length" class="cl-prose" data-az-reveal style="--cl-i: 2">
            <p v-for="(line, i) in data.opening" :key="i">{{ line }}</p>
          </div>

          <blockquote v-if="data.verse?.text" class="cl-verse" data-az-reveal style="--cl-i: 3">
            <p>“{{ data.verse.text }}”</p>
            <cite v-if="data.verse.source">{{ data.verse.source }}</cite>
          </blockquote>
        </div>
      </section>

      <!-- COUPLE ------------------------------------------------------------ -->
      <section id="cl-couple" class="cl-sec cl-sec--couple" aria-labelledby="cl-couple-title">
        <div class="cl-wrap">
          <p class="cl-sec__label" data-az-reveal>
            <span class="cl-sec__numeral">II</span>
            <span class="cl-sec__name">Mempelai</span>
          </p>

          <h2 id="cl-couple-title" class="cl-head cl-mask" data-az-reveal data-cl-variant="mask">
            <span>Dua nama, <em>satu cerita</em></span>
          </h2>

          <p class="cl-lede" data-az-reveal style="--cl-i: 1">
            Dengan memohon rahmat dan ridha Allah, kami bermaksud menyelenggarakan pernikahan putra-putri kami.
          </p>

          <div class="cl-people">
            <article
              v-for="(person, index) in people"
              :key="person.role"
              class="cl-person"
              :class="{ 'cl-person--flip': index === 1 }"
              data-az-reveal
              :style="{ '--cl-i': index + 1 }"
            >
              <figure class="cl-person__figure" data-cl-variant="img">
                <img
                  v-if="person.photo"
                  :src="person.photo"
                  :alt="`Foto ${person.name}`"
                  width="520"
                  height="650"
                  loading="lazy"
                  decoding="async"
                >
                <span v-else class="cl-person__initial" role="img" :aria-label="`Inisial ${person.name || person.role}`">
                  {{ person.initial }}
                </span>
                <figcaption class="cl-person__roman" aria-hidden="true">
                  {{ index === 0 ? 'I' : 'II' }}
                </figcaption>
              </figure>

              <div class="cl-person__text">
                <p class="cl-person__role">{{ person.role === 'pria' ? 'Mempelai Pria' : 'Mempelai Wanita' }}</p>
                <h3 class="cl-person__name">{{ person.name || '—' }}</h3>
                <p v-if="person.shortName && person.shortName !== person.name" class="cl-person__nick">
                  {{ person.shortName }}
                </p>
                <p v-if="person.parentLine" class="cl-person__parents">{{ person.parentLine }}</p>
                <a
                  v-if="person.instagramUrl"
                  :href="person.instagramUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="cl-person__ig"
                  :aria-label="`Instagram ${person.name} (${person.instagramLabel})`"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
                    <circle cx="12" cy="12" r="3.8" />
                    <circle cx="17" cy="7" r="1" fill="currentColor" stroke="none" />
                  </svg>
                  {{ person.instagramLabel }}
                </a>
              </div>
            </article>
          </div>
        </div>
      </section>

      <!-- COUNTDOWN --------------------------------------------------------- -->
      <section
        v-if="view.hasCountdown"
        id="cl-countdown"
        class="cl-sec cl-sec--count"
        aria-labelledby="cl-countdown-title"
      >
        <div class="cl-wrap cl-wrap--narrow">
          <p class="cl-sec__label" data-az-reveal>
            <span class="cl-sec__numeral">III</span>
            <span class="cl-sec__name">Hitung mundur</span>
          </p>

          <h2 id="cl-countdown-title" class="cl-head cl-mask" data-az-reveal data-cl-variant="mask">
            <span>Menuju <em>hari bahagia</em></span>
          </h2>

          <div class="cl-count" data-az-reveal style="--cl-i: 1">
            <p class="cl-count__date">{{ data.dateLabel }}</p>

            <div
              class="cl-count__grid"
              role="timer"
              aria-label="Hitung mundur menuju hari pernikahan"
            >
              <div v-for="unit in countdownUnits" :key="unit.label" class="cl-count__cell">
                <span class="cl-count__value">{{ unit.value }}</span>
                <span class="cl-count__unit">{{ unit.label }}</span>
              </div>
            </div>

            <p v-if="ready && passed" class="cl-count__passed" role="status">
              Hari bahagia telah berlangsung — terima kasih atas doa restunya.
            </p>
          </div>
        </div>
      </section>

      <!-- EVENTS ------------------------------------------------------------ -->
      <section v-if="view.events.length" id="cl-events" class="cl-sec cl-sec--events" aria-labelledby="cl-events-title">
        <div class="cl-wrap">
          <p class="cl-sec__label" data-az-reveal>
            <span class="cl-sec__numeral">IV</span>
            <span class="cl-sec__name">Rangkaian acara</span>
          </p>

          <h2 id="cl-events-title" class="cl-head cl-mask" data-az-reveal data-cl-variant="mask">
            <span>Akad <em>&amp; resepsi</em></span>
          </h2>

          <p class="cl-lede" data-az-reveal style="--cl-i: 1">
            Merupakan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir pada rangkaian acara berikut.
          </p>

          <ol class="cl-events">
            <li
              v-for="(event, index) in view.events"
              :key="`${event.title}-${index}`"
              class="cl-event"
              data-az-reveal
              :style="{ '--cl-i': index + 2 }"
            >
              <div class="cl-event__row">
                <h3 class="cl-event__title">{{ event.title || 'Acara' }}</h3>
                <p v-if="event.time" class="cl-event__time">{{ event.time }}</p>
              </div>
              <p v-if="event.date" class="cl-event__date">{{ event.date }}</p>
              <p v-if="event.venue" class="cl-event__venue">{{ event.venue }}</p>
              <p v-if="event.address" class="cl-event__address">{{ event.address }}</p>
              <a
                v-if="event.mapsUrl"
                :href="event.mapsUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="cl-event__maps"
                :aria-label="`Buka lokasi ${event.venue || event.title} di Google Maps`"
              >
                Lihat lokasi
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M7 17 17 7m0 0H9m8 0v8" />
                </svg>
              </a>
            </li>
          </ol>
        </div>
      </section>

      <!-- STORY ------------------------------------------------------------- -->
      <section v-if="view.story.length" id="cl-story" class="cl-sec cl-sec--story" aria-labelledby="cl-story-title">
        <div class="cl-wrap">
          <p class="cl-sec__label" data-az-reveal>
            <span class="cl-sec__numeral">V</span>
            <span class="cl-sec__name">Love story</span>
          </p>

          <h2 id="cl-story-title" class="cl-head cl-mask" data-az-reveal data-cl-variant="mask">
            <span>Perjalanan <em>kami</em></span>
          </h2>

          <ol class="cl-story">
            <li
              v-for="(story, index) in view.story"
              :key="`${story.year}-${index}`"
              class="cl-chapter"
              data-az-reveal
              :style="{ '--cl-i': index + 1 }"
            >
              <p class="cl-chapter__roman" aria-hidden="true">{{ roman(index + 1) }}</p>

              <div class="cl-chapter__body">
                <p v-if="story.year" class="cl-chapter__year">{{ story.year }}</p>
                <h3 v-if="story.title" class="cl-chapter__title">{{ story.title }}</h3>
                <p v-if="story.text" class="cl-chapter__text">{{ story.text }}</p>

                <figure v-if="story.photo" class="cl-chapter__figure" data-cl-variant="img">
                  <img
                    :src="story.photo"
                    :alt="story.title ? `Foto cerita ${story.title}` : 'Foto cerita perjalanan kami'"
                    width="880"
                    height="560"
                    loading="lazy"
                    decoding="async"
                  >
                </figure>
              </div>
            </li>
          </ol>
        </div>
      </section>

      <!-- GALLERY ----------------------------------------------------------- -->
      <section v-if="view.gallery.length" id="cl-gallery" class="cl-sec cl-sec--gallery" aria-labelledby="cl-gallery-title">
        <div class="cl-wrap cl-wrap--wide">
          <p class="cl-sec__label" data-az-reveal>
            <span class="cl-sec__numeral">VI</span>
            <span class="cl-sec__name">Galeri</span>
          </p>

          <h2 id="cl-gallery-title" class="cl-head cl-mask" data-az-reveal data-cl-variant="mask">
            <span>Potongan <em>kenangan</em></span>
          </h2>

          <p class="cl-lede" data-az-reveal style="--cl-i: 1">
            Sentuh foto untuk melihat lebih dekat. Gunakan panah atau geser untuk berpindah.
          </p>

          <div class="cl-gallery" data-az-reveal style="--cl-i: 2">
            <div class="cl-gallery__clip" data-cl-variant="img">
              <AzureGallery :items="view.gallery" theme-class="ciela-lightbox" />
            </div>
          </div>
        </div>
      </section>

      <!-- VIDEO ------------------------------------------------------------- -->
      <section v-if="view.video" id="cl-video" class="cl-sec cl-sec--video" aria-labelledby="cl-video-title">
        <div class="cl-wrap">
          <p class="cl-sec__label" data-az-reveal>
            <span class="cl-sec__numeral">VII</span>
            <span class="cl-sec__name">Video</span>
          </p>

          <h2 id="cl-video-title" class="cl-head cl-mask" data-az-reveal data-cl-variant="mask">
            <span>Sekilas <em>kebersamaan</em></span>
          </h2>

          <div class="cl-video" data-az-reveal style="--cl-i: 1">
            <AzureVideo :video="view.video" />
          </div>
        </div>
      </section>

      <!-- GIFT -------------------------------------------------------------- -->
      <section
        v-if="view.gifts.length || view.giftAddress"
        id="cl-gift"
        class="cl-sec cl-sec--gift"
        aria-labelledby="cl-gift-title"
      >
        <div class="cl-wrap cl-wrap--narrow">
          <p class="cl-sec__label" data-az-reveal>
            <span class="cl-sec__numeral">VIII</span>
            <span class="cl-sec__name">Wedding gift</span>
          </p>

          <h2 id="cl-gift-title" class="cl-head cl-mask" data-az-reveal data-cl-variant="mask">
            <span>Tanda <em>kasih</em></span>
          </h2>

          <p class="cl-lede" data-az-reveal style="--cl-i: 1">
            Doa restu Anda adalah hadiah terbaik. Bila ingin berbagi tanda kasih, kami sediakan dengan penuh syukur.
          </p>

          <ul v-if="view.gifts.length" class="cl-gifts">
            <li
              v-for="(gift, index) in view.gifts"
              :key="`${gift.bank}-${gift.number}-${index}`"
              class="cl-gift"
              data-az-reveal
              :style="{ '--cl-i': index + 2 }"
            >
              <div class="cl-gift__info">
                <p class="cl-gift__bank">{{ gift.bank || 'Rekening' }}</p>
                <p class="cl-gift__number">{{ gift.number }}</p>
                <p v-if="gift.name" class="cl-gift__owner">a.n. {{ gift.name }}</p>
              </div>

              <button
                type="button"
                class="cl-gift__copy"
                :class="{ 'is-copied': copiedIndex === index }"
                :aria-label="`Salin nomor rekening ${gift.bank} ${gift.number}`"
                @click="copyAccount(gift.number, index)"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <template v-if="copiedIndex === index">
                    <path d="m5 13 4 4L19 7" />
                  </template>
                  <template v-else>
                    <rect x="9" y="9" width="11" height="11" rx="2" />
                    <path d="M15 5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15" />
                  </template>
                </svg>
                {{ copiedIndex === index ? 'Tersalin' : 'Salin' }}
              </button>
            </li>
          </ul>

          <div v-if="view.giftAddress" class="cl-gift__address" data-az-reveal>
            <p class="cl-gift__address-label">Kirim hadiah fisik ke</p>
            <p class="cl-gift__address-name">{{ view.giftAddress.name }}</p>
            <p v-if="view.giftAddress.phone" class="cl-gift__address-body">{{ view.giftAddress.phone }}</p>
            <p class="cl-gift__address-body">{{ view.giftAddress.address }}</p>
          </div>
        </div>
      </section>

      <!-- RSVP / UCAPAN ------------------------------------------------------ -->
      <section id="cl-rsvp" class="cl-sec cl-sec--rsvp" aria-label="Ucapan dan doa">
        <AzureRsvp :slug="rsvpSlug" :fallback-wishes="view.wishes" />
      </section>

      <!-- CLOSING ------------------------------------------------------------ -->
      <section id="cl-closing" class="cl-closing" aria-labelledby="cl-closing-title">
        <img
          class="cl-closing__photo"
          :src="closingPhoto"
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
        >
        <div class="cl-closing__veil" aria-hidden="true" />

        <div class="cl-wrap cl-wrap--narrow cl-closing__inner">
          <h2 id="cl-closing-title" class="sr-only">Penutup undangan</h2>

          <div v-if="data.closing.length" class="cl-closing__lines" data-az-reveal>
            <p v-for="(line, i) in data.closing" :key="i">{{ line }}</p>
          </div>

          <p class="cl-names cl-names--closing" data-az-reveal style="--cl-i: 1">
            <span class="cl-names__first">{{ firstName }}</span>
            <span class="cl-names__amp" aria-hidden="true">&amp;</span>
            <span class="cl-names__second">{{ secondName }}</span>
          </p>

          <p v-if="data.dateLabel" class="cl-closing__date" data-az-reveal style="--cl-i: 2">
            {{ data.dateLabel }}
          </p>
        </div>
      </section>

      <!-- FOOTER — lanjut dari warna yang sama, tanpa garis batas. -->
      <div class="cl-footer">
        <InvitationFooter
          bg-color="transparent"
          bg-color-deep="transparent"
          text-color="#F3EFF7"
          accent-color="#E9B9C9"
          label-color="rgba(214,222,238,0.78)"
          wa-icon-color="#1B2740"
          wa-bg-color="#F3EFF7"
          :template-name="templateName"
        />
      </div>
    </main>

    <InvitationMusic
      v-if="data.musicUrl"
      ref="musicRef"
      :src="data.musicUrl"
      bg-color="#33496B"
      icon-color="#F7F4FA"
      avoid-selector="#az-rsvp .az-rsvp__form"
    />

    <a
      v-if="phase === 'opened'"
      ref="backtopEl"
      href="#cl-hero"
      class="az-backtop"
      :class="backtopYielding ? 'az-backtop--yielding' : ''"
      :tabindex="backtopYielding ? -1 : undefined"
      :aria-hidden="backtopYielding ? 'true' : undefined"
      aria-label="Kembali ke awal undangan"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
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
  templateName: 'Lumière',
})

type Phase = 'initial' | 'opening' | 'opened'

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'] as const

const route = useRoute()
const phase = ref<Phase>('initial')
const musicRef = ref<InstanceType<typeof InvitationMusic> | null>(null)
const backtopEl = ref<HTMLElement | null>(null)
const copiedIndex = ref<number | null>(null)
const reveal = useAzureReveal()

/**
 * Tombol "kembali ke atas" melayang di kanan bawah dan bisa menutupi form
 * RSVP di layar sempit. Ia menyingkir saat bertumpuk, sama seperti tombol musik.
 */
const { yielding: backtopYielding } = useFloatingAvoid(backtopEl, () => '#az-rsvp .az-rsvp__form')

const guestName = computed(() => guestFromQuery(route.query.to ?? route.query.kepada))

/**
 * Slug untuk endpoint RSVP. Preview admin tidak punya slug di URL sehingga
 * nilainya kosong dan form RSVP berjalan mode lokal.
 */
const rsvpSlug = computed(() => String(route.params.slug ?? ''))
const view = computed(() => buildAzureGardenViewModel(props.data))
const countdown = useCountdown(props.data.countdownTo || '')
const { days, hours, minutes, seconds, passed, ready } = countdown
const reduceMotion = ref(false)

const firstName = computed(() => view.value.couple.first.shortName || view.value.couple.first.name)
const secondName = computed(() => view.value.couple.second.shortName || view.value.couple.second.name)
const people = computed(() => [view.value.couple.first, view.value.couple.second])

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

/** Hero memakai foto kedua bila ada supaya tidak sama dengan cover. */
const heroPhoto = computed(() =>
  props.data.heroImage
  || props.data.heroSlides?.[1]?.src
  || props.data.heroSlides?.[0]?.src
  || props.data.coverImage
  || closingPhoto.value,
)

const closingPhoto = computed(() =>
  props.data.closingImage
  || props.data.coverImage
  || props.data.heroSlides?.[0]?.src
  || view.value.couple.first.photo,
)

const shortDate = computed(() => props.data.shortDateLabel || props.data.dateLabel || '')

/** Daftar section untuk rail navigasi; numeral mengikuti section yang ada. */
const railItems = computed(() => {
  const items: Array<{ id: string, label: string }> = [
    { id: 'cl-intro', label: 'Pembuka' },
    { id: 'cl-couple', label: 'Mempelai' },
  ]

  if (view.value.hasCountdown) {
    items.push({ id: 'cl-countdown', label: 'Hitung mundur' })
  }

  if (view.value.events.length) {
    items.push({ id: 'cl-events', label: 'Acara' })
  }

  if (view.value.story.length) {
    items.push({ id: 'cl-story', label: 'Cerita' })
  }

  if (view.value.gallery.length) {
    items.push({ id: 'cl-gallery', label: 'Galeri' })
  }

  if (view.value.video) {
    items.push({ id: 'cl-video', label: 'Video' })
  }

  if (view.value.gifts.length || view.value.giftAddress) {
    items.push({ id: 'cl-gift', label: 'Hadiah' })
  }

  items.push({ id: 'cl-rsvp', label: 'Ucapan' })
  items.push({ id: 'cl-closing', label: 'Penutup' })

  return items.map((item, index) => ({ ...item, numeral: ROMAN[index] ?? String(index + 1) }))
})

/** Progres baca (garis tipis di atas) + section aktif pada rail. */
const progress = ref(0)
const activeId = ref('')
let scrollFrame: number | null = null

function syncScroll(): void {
  if (!import.meta.client || scrollFrame !== null) {
    return
  }

  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = null

    const max = document.documentElement.scrollHeight - window.innerHeight
    progress.value = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0

    const marker = window.innerHeight * 0.38
    let current = ''

    for (const item of railItems.value) {
      const el = document.getElementById(item.id)

      if (el && el.getBoundingClientRect().top <= marker) {
        current = item.id
      }
    }

    activeId.value = current
  })
}

function roman(value: number): string {
  return ROMAN[value - 1] ?? String(value)
}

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

  // Klik tombol adalah user gesture → aman untuk memulai audio.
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
      syncScroll()
      // Fokus pindah ke awal konten agar pembaca layar tidak tertinggal di cover.
      document.getElementById('cl-hero')?.focus?.({ preventScroll: true })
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

  window.addEventListener('scroll', syncScroll, { passive: true })
  window.addEventListener('resize', syncScroll, { passive: true })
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

  if (scrollFrame !== null) {
    cancelAnimationFrame(scrollFrame)
    scrollFrame = null
  }

  window.removeEventListener('scroll', syncScroll)
  window.removeEventListener('resize', syncScroll)

  unlockScroll()
})
</script>
