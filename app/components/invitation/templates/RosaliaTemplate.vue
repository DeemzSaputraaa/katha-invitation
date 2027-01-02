<template>
  <!--
    ROSALIA — PINK BLUSH EDITION.
    Konsep yang MEMBEDAKAN Rosalia dari Aurelia & Florena:
    - Panel kiri = kartu undangan cetak: segel monogram melingkar + ornamen kembang
      (Aurelia: teks polos di panel terang; Florena: ilustrasi botanical).
    - Hero BUKAN full-bleed: foto kartu rounded di atas latar blush berbintik kembang,
      ditutup kartu tanggal putih yang menumpuk di bawahnya.
    - Heading serif TEGAK huruf besar ber-tracking (Aurelia italic, Florena serif normal).
    - Urutan section berbeda: Cerita tampil sebelum detail acara.
    - Countdown variant `minimal` di panel wine gelap; galeri editorial berbingkai kartu putih.
    Palet pink
    #FFF6F9 Blush White  → background utama
    #FBE7EF Rosy Blush   → band section alternate
    #F8C4DA Pink Blossom → aksen garis / divider
    #F096BE Rose Pink    → aksen sekunder
    #D4538B Deep Rose    → aksen teks
    #8E2A55 Wine Rose    → panel gelap, teks utama, footer
  -->
  <div class="rosalia bg-[#FFF6F9] text-[#8E2A55]">
    <!-- Opening gate: panel kanan (cover) slide ke atas, panel kiri diam. -->
    <InvitationOpening
      v-if="!opened"
      :guest-name="guestName"
      :data="data"
      :visual="data.coverImage"
      visual-alt="Foto pasangan mempelai"
      accent="#F096BE"
      backdrop-class="bg-transparent"
      left-class="bg-[#8E2A55]"
      overlay-class="bg-[#8E2A55]/55"
      label-class="text-xs font-semibold uppercase tracking-[0.35em] text-[#FBDCE8]"
      names-class="font-serif text-5xl font-semibold leading-[1.05]"
      date-class="text-[11px] uppercase tracking-[0.2em] text-white/90"
      button-class="bg-[#FBDCE8] text-[#8E2A55] hover:bg-white"
      :leaving="closing"
      @open="handleOpen"
    >
      <template #left>
        <RosaliaPanel :data="data" />
      </template>
      <template #under-button>
        <p class="mt-7 max-w-[230px] text-center text-xs leading-relaxed text-white/80">{{ data.venue.name }}</p>
      </template>
    </InvitationOpening>

    <!-- Split landscape: kiri statis (kartu undangan) + kanan kolom HP ikut scroll -->
    <div class="landscape:flex landscape:items-stretch">
      <aside
        class="hidden bg-[#8E2A55] landscape:sticky landscape:top-0 landscape:flex landscape:h-[100svh] landscape:flex-1 landscape:items-center landscape:self-start landscape:overflow-hidden landscape:px-14"
        aria-label="Nama mempelai dan tanggal pernikahan"
      >
        <RosaliaPanel :data="data" />
      </aside>

      <div class="min-w-0 w-full landscape:w-[430px] landscape:shrink-0 landscape:bg-[#FFF6F9] landscape:shadow-2xl">
        <article class="inv-mobile-col mx-auto w-full max-w-2xl">
          <!-- HERO: foto kartu rounded + kartu tanggal menumpuk (bukan full-bleed) -->
          <div class="rosalia-hero-wrap">
            <p class="rosalia-hero-label">{{ data.shortDateLabel }}</p>
            <InvitationHero
              class="rosalia-hero"
              :data="data"
              title-class="font-serif text-5xl font-semibold leading-[1.05] text-white sm:text-6xl"
              eyebrow-class="text-xs font-semibold uppercase tracking-[0.35em] text-[#FBDCE8]"
              date-class="text-[11px] uppercase tracking-[0.2em] text-white/90"
              accent-color="#F8C4DA"
              overlay-bg="linear-gradient(to top, rgba(70,17,42,0.88), rgba(70,17,42,0.28) 60%, rgba(70,17,42,0.18))"
            />
            <div class="rosalia-date-card">
              <p class="rosalia-date font-serif">{{ data.dateLabel }}</p>
              <p class="rosalia-venue">{{ data.venue.name }}</p>
            </div>
          </div>

          <InvitationGreeting :data="data" accent="#F096BE" />

          <!-- Mempelai: variant stacked + foto berbentuk kartu (bukan bulat) -->
          <InvitationCouple
            class="rosalia-couple"
            :data="data"
            variant="stacked"
            accent="#F096BE"
            soft-bg="#FBE7EF"
            name-color="#8E2A55"
            :title-class="heading"
          />

          <!-- Countdown: panel wine gelap, variant minimal -->
          <div class="rosalia-wine">
            <InvitationCountdown
              :data="data"
              variant="minimal"
              title="Menuju Hari Bahagia"
              accent="#F8C4DA"
              number-color="#FFF6F9"
              dark
            />
          </div>

          <!-- Cerita tampil sebelum detail acara (urutan khas Rosalia) -->
          <div class="rosalia-blush">
            <InvitationStory :data="data" variant="timeline" accent="#F096BE" :title-class="heading" />
          </div>

          <InvitationEvent
            :data="data"
            variant="cards"
            accent="#F096BE"
            :title-class="heading"
          />
          <!-- Aturan PRD: Location tepat setelah Event, Verse tepat setelah Location -->
          <InvitationLocation :data="data" accent="#8E2A55" :title-class="heading" />
          <div class="rosalia-blush">
            <InvitationVerse :data="data" accent="#D4538B" />
          </div>

          <!-- Galeri editorial dengan bingkai kartu putih -->
          <InvitationGallery
            class="rosalia-gallery"
            :data="data"
            variant="editorial"
            title="Kenangan Kami"
            :title-class="heading"
            accent="#F096BE"
          />

          <InvitationVideo
            v-if="data.videos?.length"
            :data="data"
            title="Video"
            :title-class="heading"
            accent="#F096BE"
          />

          <div class="rosalia-blush">
            <InvitationGift :data="data" :title-class="heading" accent="#F096BE" />
          </div>

          <InvitationRSVP :data="data" :slug="rsvpSlug" accent="#8E2A55" :title-class="heading" />
          <InvitationWishes
            :data="data"
            :slug="rsvpSlug"
            accent="#8E2A55"
            name-color="#D4538B"
            :title-class="heading"
          />

          <!-- Closing → footer melebur: fadeColor == bgColor (aturan PRD) -->
          <InvitationClosing
            :data="data"
            accent="#F096BE"
            name-color="#FFF6F9"
            :closing-image="data.closingImage ?? data.coverImage"
            fade-color="#8E2A55"
          />
          <InvitationFooter
            bg-color="#8E2A55"
            bg-color-deep="#631F3D"
            text-color="#FFF6F9"
            accent-color="#F8C4DA"
            label-color="rgba(248,196,218,0.9)"
            wa-icon-color="#FFF6F9"
            wa-bg-color="rgba(255,255,255,0.12)"
            :template-name="templateName"
          />
        </article>
      </div>
    </div>

    <!-- Musik latar: dirender sejak awal (di balik opening), autoplay saat dibuka -->
    <InvitationMusic
      v-if="data.musicUrl"
      ref="musicRef"
      :src="data.musicUrl"
      bg-color="#8E2A55"
      icon-color="#FFF6F9"
    />
  </div>
</template>

<script setup lang="ts">
import type { InvitationData } from '~/types/invitation'
import RosaliaPanel from './rosalia/RosaliaPanel.vue'
import InvitationOpening from '../sections/InvitationOpening.vue'
import InvitationHero from '../sections/InvitationHero.vue'
import InvitationGreeting from '../sections/InvitationGreeting.vue'
import InvitationCouple from '../sections/InvitationCouple.vue'
import InvitationCountdown from '../sections/InvitationCountdown.vue'
import InvitationEvent from '../sections/InvitationEvent.vue'
import InvitationLocation from '../sections/InvitationLocation.vue'
import InvitationVerse from '../sections/InvitationVerse.vue'
import InvitationStory from '../sections/InvitationStory.vue'
import InvitationGallery from '../sections/InvitationGallery.vue'
import InvitationVideo from '../sections/InvitationVideo.vue'
import InvitationGift from '../sections/InvitationGift.vue'
import InvitationRSVP from '../sections/InvitationRSVP.vue'
import InvitationWishes from '../sections/InvitationWishes.vue'
import InvitationClosing from '../sections/InvitationClosing.vue'
import InvitationFooter from '../sections/InvitationFooter.vue'
import InvitationMusic from '../sections/InvitationMusic.vue'

withDefaults(defineProps<{ data: InvitationData; templateName?: string }>(), {
  templateName: 'Rosé Royale',
})

/** Heading khas Rosalia: serif tegak, huruf besar, ber-tracking. */
const heading = 'font-serif text-3xl font-semibold uppercase tracking-[0.1em] sm:text-4xl'

const route = useRoute()
/**
 * Slug untuk endpoint RSVP. Preview admin tidak punya slug di URL sehingga
 * nilainya kosong dan komponen jatuh ke mode demo lokal.
 */
const rsvpSlug = computed(() => String(route.params.slug ?? ''))

const guestName = useGuestName()
const opened = ref(false)
const closing = ref(false)
const musicRef = ref<InstanceType<typeof InvitationMusic> | null>(null)

function handleOpen() {
  if (closing.value || opened.value) return
  // Klik = user gesture → browser mengizinkan audio.play().
  musicRef.value?.play()
  closing.value = true
  if (import.meta.client) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0 })
    setTimeout(() => {
      opened.value = true
    }, reduce ? 0 : 900)
  }
  else {
    opened.value = true
  }
}

if (import.meta.client) {
  onMounted(() => {
    if (!opened.value) document.body.style.overflow = 'hidden'
  })
  watch(opened, (v) => {
    if (v) document.body.style.overflow = ''
  })
  onUnmounted(() => {
    document.body.style.overflow = ''
  })
}
</script>

<style scoped>
/* ── HERO: foto kartu di atas latar blush berbintik kembang ── */
.rosalia-hero-wrap {
  padding: 34px 20px 64px;
  background-color: #fbe7ef;
  background-image:
    radial-gradient(circle at 18% 16%, rgba(240, 150, 190, 0.35) 0 8px, transparent 9px),
    radial-gradient(circle at 80% 34%, rgba(248, 196, 218, 0.55) 0 6px, transparent 7px),
    radial-gradient(circle at 48% 82%, rgba(240, 150, 190, 0.25) 0 10px, transparent 11px);
}
.rosalia-hero-label {
  margin-bottom: 14px;
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: #d4538b;
}
.rosalia-hero {
  height: 74svh !important;
  min-height: 460px !important;
  border-radius: 28px;
  box-shadow: 0 24px 55px rgba(142, 42, 85, 0.22);
}
.rosalia-hero :deep(h2) {
  overflow-wrap: anywhere;
}
.rosalia-date-card {
  position: relative;
  z-index: 1;
  width: calc(100% - 24px);
  max-width: 420px;
  margin: -48px auto 0;
  padding: 18px 16px;
  text-align: center;
  background: #ffffff;
  border: 1px solid #f8c4da;
  border-radius: 20px;
  box-shadow: 0 18px 40px rgba(142, 42, 85, 0.16);
}
.rosalia-date {
  font-size: 24px;
  color: #8e2a55;
}
.rosalia-venue {
  margin-top: 6px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: #d4538b;
}

/* ── Band warna section ── */
.rosalia-wine {
  background: #8e2a55;
  color: #fff6f9;
}
.rosalia-blush {
  background: #fbe7ef;
}

/* ── Mempelai: foto kartu potret, bukan bulat ── */
.rosalia-couple :deep(figure) {
  width: 178px;
  height: 220px;
  border-radius: 26px;
  box-shadow: 0 16px 34px rgba(142, 42, 85, 0.18);
}
.rosalia-couple :deep(figure img) {
  border-radius: 26px;
}

/* ── Galeri: foto seperti cetakan di kartu putih ── */
.rosalia-gallery :deep(figure) {
  padding: 10px;
  background: #ffffff;
  border-radius: 22px;
  outline: 1px solid #f8c4da;
  outline-offset: -1px;
  box-shadow: 0 10px 26px rgba(142, 42, 85, 0.1);
}
.rosalia-gallery :deep(figure img) {
  border-radius: 14px;
}

.rosalia :deep([role='dialog'] button:focus-visible) {
  outline-color: #f096be;
}
</style>
