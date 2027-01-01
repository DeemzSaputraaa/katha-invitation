<template>
  <!--
    YUSUF & ANGGI — layout split kiri-kanan seperti Azure Garden Aria.
    Desktop/tablet landscape: panel nama diam di kiri, kolom undangan 430px
    di kanan. Portrait/mobile: satu kolom penuh.
    Tema Romantic Garden (Forest Green, Sage Green, Cream White, Beige) tanpa
    ornamen bunga; override ditulis di `assets/css/yusuf-anggi.css`.
  -->
  <!-- `variant` mengganti kelas tema & warna; dipakai ulang oleh Amber Vow. -->
  <div class="azure-garden azure-garden--aria" :class="[variant.themeClass, { 'is-locked': phase !== 'opened' }]">
    <InvitationOpening
      v-if="phase !== 'opened'"
      :data="data"
      :visual="coverVisual"
      :fallback-visual="defaultHeroBg"
      visual-alt="Foto pasangan mempelai"
      :accent="variant.accent"
      backdrop-class="ya-cover-backdrop"
      left-class="az-aria-opening-panel"
      overlay-class="az-aria-cover-overlay"
      content-class="az-aria-cover-content"
      label-class="az-aria-cover-label"
      names-class="az-aria-cover-names"
      date-class="az-aria-cover-date"
      button-class="az-cover__button az-aria-cover-button"
      :divider="false"
      :leaving="phase === 'opening'"
      @open="handleOpen"
    >
      <template #left>
        <AzureAriaPanel :data="data" :view="view" :florals="false" :show-monogram="false" :background-image="data.leftCoverImage || data.coverImage" />
      </template>

      <template #under-button>
        <p v-if="guestName" class="az-aria-cover-guest">
          Kepada <strong>{{ guestName }}</strong>
        </p>
        <p v-else class="az-aria-cover-note">Mohon doa restu untuk hari bahagia kami</p>
      </template>
    </InvitationOpening>

    <div class="az-aria-layout">
      <!-- KIRI — panel nama, diam saat konten kanan digulir. -->
      <aside class="az-aria-aside" aria-label="Teks wedding mempelai">
        <AzureAriaPanel :data="data" :view="view" :florals="false" :show-monogram="false" :background-image="data.leftCoverImage || data.coverImage" />
      </aside>

      <!-- KANAN — kolom selebar HP berisi seluruh alur undangan. -->
      <div class="az-aria-col">
        <main :inert="phase !== 'opened' ? true : undefined" class="az-aria-main" aria-label="Undangan pernikahan">
          <!-- HERO (OPENING) ------------------------------------------------- -->
          <section
            id="az-opening"
            class="az-opening ya-hero"
            :class="{ 'ya-hero--entering': phase !== 'initial', 'ya-hero--text': heroTextReady }"
            tabindex="-1"
            aria-labelledby="az-opening-title"
          >
            <div class="ya-hero__stage">
              <!-- Varian dengan video: diputar sekali saat dibuka, lalu
                   berhenti di adegan terakhir. Menggantikan foto & ornamen. -->
              <video
                v-if="heroVideo"
                ref="heroVideoEl"
                class="ya-hero__video"
                :src="heroVideo"
                :poster="defaultHeroBg"
                muted
                playsinline
                preload="auto"
                aria-hidden="true"
                @timeupdate="onHeroTimeUpdate"
                @error="showHeroText"
              />
              <img
                v-else-if="heroPhoto"
                ref="heroPhotoEl"
                class="ya-hero__photo"
                :src="heroPhoto"
                alt=""
                aria-hidden="true"
                width="900"
                height="1573"
                fetchpriority="high"
                decoding="async"
                @error="heroPhotoFailed = true"
              >
              <span class="ya-hero__wash" aria-hidden="true" />

              <!-- Ornamen bunga: satu komposisi di sisi KANAN, lalu sisi kiri
                   memakai daftar yang sama dan dicerminkan (scaleX(-1)).
                   Layer ini berada di ATAS kartu (z-index 3). -->
              <div v-if="!heroVideo" class="ya-hero__florals" aria-hidden="true">
                <div
                  v-for="side in ['right', 'left']"
                  :key="side"
                  class="ya-hero__florals-side"
                  :class="`ya-hero__florals-side--${side}`"
                >
                  <img
                    v-for="(floral, index) in heroFlorals"
                    :key="`${floral.src}-${index}`"
                    class="ya-hero__floral"
                    :class="`ya-hero__floral--${floral.swayKind}`"
                    :src="floral.src"
                    :style="floral.style"
                    alt=""
                    width="1080"
                    height="1080"
                    loading="eager"
                    decoding="async"
                  >
                </div>
              </div>

              <!-- Merak di kiri; kepala dan badan adalah lapisan gambar terpisah. -->
              <div v-if="!heroVideo" class="ya-hero__birds" aria-hidden="true">
                <div class="ya-hero__peacock">
                  <img class="ya-hero__peacock-body" src="/images/templates/yusuf-anggi/birds/merak-badan.webp" alt="" width="480" height="822" decoding="async">
                  <img class="ya-hero__peacock-head" src="/images/templates/yusuf-anggi/birds/merak-kepala.webp" alt="" width="480" height="822" decoding="async">
                </div>
              </div>

              <!-- Tanpa `data-az-reveal`: kartu ini punya koreografi sendiri
                   (fade in setelah latar muncul), lihat `yusuf-anggi.css`. -->
              <div class="ya-hero__arch">
                <!-- Garis tepi kartu: digambar dengan animasi stroke-dashoffset
                     sehingga tepinya seperti ditarik mengelilingi kartu. -->
                <svg
                  class="ya-hero__arch-line"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path
                    pathLength="100"
                    vector-effect="non-scaling-stroke"
                    d="M0 40A50 40 0 0 1 100 40V95.4A7 4.6 0 0 1 93 100H7A7 4.6 0 0 1 0 95.4Z"
                  />
                </svg>

                <span class="ya-hero__crest" aria-hidden="true">
                  <svg viewBox="0 0 120 48" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round">
                    <path d="M6 48V30a54 54 0 0 1 108 0v18" />
                    <path d="M16 48V31a44 44 0 0 1 88 0v17" opacity=".5" />
                    <path d="M60 6c0 6 5 8 5 13a5 5 0 0 1-10 0c0-5 5-7 5-13Z" />
                    <path d="M38 16c-7 4-11 10-13 17" opacity=".55" />
                    <path d="M82 16c7 4 11 10 13 17" opacity=".55" />
                  </svg>
                </span>

                <p class="ya-hero__monogram" aria-hidden="true">{{ view.couple.initials }}</p>

                <p class="ya-hero__label">
                  {{ data.invitationLabel || 'The Wedding Of' }}
                </p>

                <h1 id="az-opening-title" class="ya-hero__names">
                  <span>{{ data.couple.person1.shortName || data.couple.person1.name }}</span>
                  <em>&amp;</em>
                  <span>{{ data.couple.person2.shortName || data.couple.person2.name }}</span>
                </h1>

                <p v-if="data.dateLabel" class="ya-hero__date">{{ data.dateLabel }}</p>
              </div>
            </div>

            <div v-if="heroIntroVisible" id="az-hero-intro" class="az-container ya-hero__intro">
              <p v-if="data.greeting" class="az-opening__greeting" data-az-reveal>
                {{ data.greeting }}
              </p>
              <div v-if="data.opening.length" class="az-opening__body" data-az-reveal style="--az-i: 1">
                <p v-for="(line, i) in data.opening" :key="i">{{ line }}</p>
              </div>
              <blockquote v-if="data.verse?.text" class="az-opening__verse" data-az-reveal style="--az-i: 2">
                <p>“{{ data.verse.text }}”</p>
                <cite v-if="data.verse.source">{{ data.verse.source }}</cite>
              </blockquote>
            </div>
          </section>

          <!-- COUPLE -------------------------------------------------------- -->
          <section id="az-couple" class="az-section az-section--ivory" aria-labelledby="az-couple-title">
            <div class="az-container">
              <div class="az-layout">
                <div class="az-layout__rail" data-az-reveal>
                  <span class="az-rail__index">01</span>
                  <span class="az-rail__line" aria-hidden="true" />
                  <span class="az-rail__label">Mempelai</span>
                </div>
                <div>
                  <h2 id="az-couple-title" class="az-heading" data-az-reveal>
                    Dua nama, <em>satu cerita</em>
                  </h2>
                  <div class="az-rule" data-az-reveal style="--az-i: 1" aria-hidden="true">
                    <span /><i>✦</i><span />
                  </div>

                  <div class="az-couple">
                    <article
                      v-for="(person, index) in [view.couple.first, view.couple.second]"
                      :key="person.role"
                      class="az-person"
                      data-az-reveal
                      :style="{ '--az-i': index + 2 }"
                    >
                      <div class="az-person__portrait">
                        <img
                          v-if="person.photo"
                          :src="person.photo"
                          :alt="`Foto ${person.name}`"
                          width="460"
                          height="620"
                          loading="lazy"
                          decoding="async"
                        >
                        <span v-else class="az-person__initial" role="img" :aria-label="`Inisial ${person.name || person.role}`">
                          {{ person.initial }}
                        </span>
                      </div>
                      <h3 class="az-person__name">{{ person.name || '—' }}</h3>
                      <p v-if="person.shortName && person.shortName !== person.name" class="az-person__nickname">
                        {{ person.shortName }}
                      </p>
                      <p v-if="person.parentLine" class="az-person__parents">{{ person.parentLine }}</p>
                      <a
                        v-if="person.instagramUrl"
                        :href="person.instagramUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="az-person__ig"
                        :aria-label="`Instagram ${person.name} (${person.instagramLabel})`"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
                          <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
                          <circle cx="12" cy="12" r="3.8" />
                          <circle cx="17" cy="7" r="1" fill="currentColor" stroke="none" />
                        </svg>
                        {{ person.instagramLabel }}
                      </a>
                    </article>

                    <div class="az-couple__amp" aria-hidden="true">
                      <span>&amp;</span>
                      <i />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- COUNTDOWN ----------------------------------------------------- -->
          <section
            v-if="view.hasCountdown"
            id="az-countdown"
            class="az-section az-section--deep"
            aria-labelledby="az-countdown-title"
          >
            <div class="az-container">
              <div class="az-countdown">
                <p class="az-rail__index" data-az-reveal>{{ data.shortDateLabel || 'Hari Bahagia' }}</p>
                <h2 id="az-countdown-title" class="az-heading" data-az-reveal style="--az-i: 1">
                  Menuju <em>hari bahagia</em>
                </h2>
                <p class="az-countdown__date" data-az-reveal style="--az-i: 2">{{ data.dateLabel }}</p>

                <div class="az-countdown__grid" role="timer" aria-label="Hitung mundur menuju hari pernikahan" data-az-reveal style="--az-i: 3">
                  <div v-for="unit in countdownUnits" :key="unit.label" class="az-countdown__cell">
                    <p class="az-countdown__value">{{ unit.value }}</p>
                    <p class="az-countdown__unit">{{ unit.label }}</p>
                  </div>
                </div>

                <p v-if="ready && passed" class="az-countdown__passed" role="status">
                  Hari bahagia telah berlangsung — terima kasih atas doa restunya.
                </p>
              </div>
            </div>
          </section>

          <!-- EVENTS -------------------------------------------------------- -->
          <!-- Latar hero yang diam saat digulir (lihat `.ya-fixed-bg`). -->
          <section v-if="view.events.length" id="az-events" class="az-section az-section--pale" aria-labelledby="az-events-title">
            <div v-if="!heroVideo" class="ya-fixed-bg" aria-hidden="true">
              <img :src="heroPhoto" alt="" loading="lazy" decoding="async">
            </div>
            <div class="az-container">
              <div class="az-layout az-layout--reverse">
                <div class="az-layout__rail" data-az-reveal>
                  <span class="az-rail__index">02</span>
                  <span class="az-rail__line" aria-hidden="true" />
                  <span class="az-rail__label">Rangkaian Acara</span>
                </div>
                <div>
                  <h2 id="az-events-title" class="az-heading" data-az-reveal>
                    Akad &amp; <em>resepsi</em>
                  </h2>
                  <p class="az-lede" data-az-reveal style="--az-i: 1">
                    Merupakan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir pada rangkaian acara berikut.
                  </p>

                  <div class="az-events">
                    <article
                      v-for="(event, index) in view.events"
                      :key="`${event.title}-${index}`"
                      class="az-event"
                      data-az-reveal
                      :style="{ '--az-i': index + 2 }"
                    >
                      <h3 class="az-event__title">{{ event.title || 'Acara' }}</h3>
                      <p v-if="event.date" class="az-event__date">{{ event.date }}</p>
                      <p v-if="event.time" class="az-event__time">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="8.5" />
                          <path d="M12 7.5V12l3 1.8" />
                        </svg>
                        {{ event.time }}
                      </p>
                      <p v-if="event.venue" class="az-event__venue">{{ event.venue }}</p>
                      <p v-if="event.address" class="az-event__address">{{ event.address }}</p>
                      <a
                        v-if="event.mapsUrl"
                        :href="event.mapsUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="az-event__maps"
                        :aria-label="`Buka lokasi ${event.venue || event.title} di Google Maps`"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z" />
                          <circle cx="12" cy="10" r="2.6" />
                        </svg>
                        Lihat Lokasi
                      </a>
                    </article>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- STORY --------------------------------------------------------- -->
          <section v-if="view.story.length" id="az-story" class="az-section az-section--ivory" aria-labelledby="az-story-title">
            <div class="az-container">
              <div class="az-layout">
                <div class="az-layout__rail" data-az-reveal>
                  <span class="az-rail__index">03</span>
                  <span class="az-rail__line" aria-hidden="true" />
                  <span class="az-rail__label">Love Story</span>
                </div>
                <div>
                  <h2 id="az-story-title" class="az-heading" data-az-reveal>
                    Perjalanan <em>kami</em>
                  </h2>
                  <p class="az-lede" data-az-reveal style="--az-i: 1">
                    Setiap bab kecil yang membawa kami sampai di hari ini.
                  </p>

                  <ol class="az-story">
                    <li
                      v-for="(story, index) in view.story"
                      :key="`${story.year}-${index}`"
                      class="az-story__item"
                      data-az-reveal
                      :style="{ '--az-i': index + 2 }"
                    >
                      <span class="az-story__dot" aria-hidden="true" />
                      <p v-if="story.year" class="az-story__year">{{ story.year }}</p>
                      <h3 v-if="story.title" class="az-story__title">{{ story.title }}</h3>
                      <p v-if="story.text" class="az-story__text">{{ story.text }}</p>
                      <figure v-if="story.photo" class="az-story__photo">
                        <img
                          :src="story.photo"
                          :alt="story.title ? `Foto cerita ${story.title}` : 'Foto cerita perjalanan kami'"
                          width="760"
                          height="570"
                          loading="lazy"
                          decoding="async"
                        >
                      </figure>
                    </li>
                  </ol>
                </div>
              </div>
            </div>
          </section>

          <!-- GALLERY ------------------------------------------------------- -->
          <section v-if="view.gallery.length" id="az-gallery" class="az-section az-section--pale" aria-labelledby="az-gallery-title">
            <div class="az-container">
              <div class="az-layout az-layout--reverse">
                <div class="az-layout__rail" data-az-reveal>
                  <span class="az-rail__index">04</span>
                  <span class="az-rail__line" aria-hidden="true" />
                  <span class="az-rail__label">Galeri</span>
                </div>
                <div>
                  <h2 id="az-gallery-title" class="az-heading" data-az-reveal>
                    Potongan <em>kenangan</em>
                  </h2>
                  <p class="az-lede" data-az-reveal style="--az-i: 1">
                    Sentuh foto untuk melihat lebih dekat. Gunakan panah atau geser untuk berpindah.
                  </p>
                  <div data-az-reveal style="--az-i: 2">
                    <AzureGallery :items="view.gallery" :theme-class="`${variant.themeClass}-lightbox`" />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- VIDEO --------------------------------------------------------- -->
          <section v-if="view.video" id="az-video" class="az-section az-section--ivory" aria-labelledby="az-video-title">
            <div class="az-container">
              <div class="az-layout">
                <div class="az-layout__rail" data-az-reveal>
                  <span class="az-rail__index">05</span>
                  <span class="az-rail__line" aria-hidden="true" />
                  <span class="az-rail__label">Video</span>
                </div>
                <div>
                  <h2 id="az-video-title" class="az-heading" data-az-reveal>
                    Sekilas <em>kebersamaan</em>
                  </h2>
                  <div data-az-reveal style="--az-i: 1">
                    <AzureVideo :video="view.video" />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- GIFT ---------------------------------------------------------- -->
          <section v-if="view.gifts.length || view.giftAddress" id="az-gift" class="az-section az-section--pale" aria-labelledby="az-gift-title">
            <div v-if="!heroVideo" class="ya-fixed-bg" aria-hidden="true">
              <img :src="heroPhoto" alt="" loading="lazy" decoding="async">
            </div>
            <div class="az-container">
              <div class="az-layout az-layout--reverse">
                <div class="az-layout__rail" data-az-reveal>
                  <span class="az-rail__index">06</span>
                  <span class="az-rail__line" aria-hidden="true" />
                  <span class="az-rail__label">Wedding Gift</span>
                </div>
                <div>
                  <h2 id="az-gift-title" class="az-heading" data-az-reveal>
                    Tanda <em>kasih</em>
                  </h2>
                  <p class="az-lede" data-az-reveal style="--az-i: 1">
                    Doa restu Anda adalah hadiah terbaik. Bila ingin berbagi tanda kasih, kami sediakan dengan penuh syukur.
                  </p>

                  <div v-if="view.gifts.length" class="az-gift">
                    <button
                      v-for="(gift, index) in view.gifts"
                      :key="`${gift.bank}-${gift.number}-${index}`"
                      type="button"
                      class="az-gift__card"
                      data-az-reveal
                      :style="{ '--az-i': index + 2 }"
                      :aria-label="`Salin nomor rekening ${gift.bank} ${gift.number}`"
                      @click="copyAccount(gift.number, index)"
                    >
                      <span class="az-gift__bank">{{ gift.bank || 'Rekening' }}</span>
                      <span class="az-gift__number">{{ gift.number }}</span>
                      <span v-if="gift.name" class="az-gift__owner">a.n. {{ gift.name }}</span>
                      <span class="az-gift__copy" :class="{ 'is-copied': copiedIndex === index }">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <template v-if="copiedIndex === index">
                            <path d="m5 13 4 4L19 7" />
                          </template>
                          <template v-else>
                            <rect x="9" y="9" width="11" height="11" rx="2" />
                            <path d="M15 5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15" />
                          </template>
                        </svg>
                        {{ copiedIndex === index ? 'Tersalin' : 'Salin nomor' }}
                      </span>
                    </button>
                  </div>

                  <div v-if="view.giftAddress" class="az-gift__address" data-az-reveal>
                    <p class="az-gift__address-label">Kirim hadiah fisik ke</p>
                    <p class="az-gift__address-name">{{ view.giftAddress.name }}</p>
                    <p v-if="view.giftAddress.phone" class="az-gift__address-body">{{ view.giftAddress.phone }}</p>
                    <p class="az-gift__address-body">{{ view.giftAddress.address }}</p>
                  </div>

                  <p class="az-gift__note" data-az-reveal>
                    Terima kasih atas perhatian dan kasih sayang yang Anda berikan.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <!-- RSVP / UCAPAN -------------------------------------------------- -->
          <AzureRsvp :slug="rsvpSlug" :fallback-wishes="view.wishes" />

          <!-- CLOSING ------------------------------------------------------- -->
          <section id="az-closing" class="az-closing" aria-labelledby="az-closing-title">
            <img
              v-if="data.closingImage || data.coverImage"
              :src="data.closingImage || data.coverImage"
              alt=""
              aria-hidden="true"
              width="1400"
              height="1800"
              loading="lazy"
              decoding="async"
              class="az-closing__photo"
            >
            <div class="az-container az-closing__inner">
              <h2 id="az-closing-title" class="sr-only">Penutup undangan</h2>
              <div v-if="data.closing.length" class="az-closing__lines" data-az-reveal>
                <p v-for="(line, i) in data.closing" :key="i">{{ line }}</p>
              </div>
              <p class="az-closing__names" data-az-reveal style="--az-i: 1">
                <span>{{ data.couple.person1.shortName || data.couple.person1.name }}</span>
                <em>&amp;</em>
                <span>{{ data.couple.person2.shortName || data.couple.person2.name }}</span>
              </p>
              <p v-if="data.dateLabel" class="az-closing__date" data-az-reveal style="--az-i: 2">
                {{ data.dateLabel }}
              </p>
            </div>
          </section>

          <!-- Footer: gradasi navy → deep blue → teal-blue yang menyatu dengan
            foto/glow closing di atasnya (lihat `.az-footer` di azure-garden.css). -->
          <div class="az-footer">
            <InvitationFooter
              bg-color="transparent"
              bg-color-deep="transparent"
              :text-color="variant.cream"
              :accent-color="variant.accent"
              label-color="rgba(248,248,245,0.78)"
              :wa-icon-color="variant.deep"
              :wa-bg-color="variant.cream"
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
      :bg-color="variant.deep"
      :icon-color="variant.cream"
      avoid-selector="#az-rsvp .az-rsvp__form"
    />

    <a
      v-if="phase === 'opened'"
      ref="backtopEl"
      href="#az-opening"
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
import { yusufAnggiFlorals } from '~/data/yusuf-anggi-florals'
import { useCountdown } from '~/composables/useCountdown'
import { useAzureReveal } from '~/composables/useAzureReveal'
import InvitationOpening from '../sections/InvitationOpening.vue'
import InvitationFooter from '../sections/InvitationFooter.vue'
import InvitationMusic from '../sections/InvitationMusic.vue'
import AzureAriaPanel from './azure/AzureAriaPanel.vue'
import AzureGallery from './azure/AzureGallery.vue'
import AzureRsvp from './azure/AzureRsvp.vue'
import AzureVideo from './azure/AzureVideo.vue'

const props = withDefaults(defineProps<{
  data: InvitationData
  templateName?: string
  variant?: { themeClass: string, deep: string, cream: string, accent: string, heroBg?: string, heroVideo?: string }
}>(), {
  templateName: 'Emerald Vow',
  variant: () => ({ themeClass: 'yusuf-anggi', deep: '#2F4F2F', cream: '#F8F8F5', accent: '#D7C9B1' }),
})

type Phase = 'initial' | 'opening' | 'opened'

const route = useRoute()
const phase = ref<Phase>('initial')
const musicRef = ref<InstanceType<typeof InvitationMusic> | null>(null)
const backtopEl = ref<HTMLElement | null>(null)
const copiedIndex = ref<number | null>(null)
const reveal = useAzureReveal()

/**
 * Tombol "kembali ke atas" juga melayang di kanan bawah, sehingga pada layar
 * sempit ia bisa menutupi form RSVP (pilihan kehadiran, tombol Kirim). Ia
 * menyingkir saat bertumpuk, dengan aturan yang sama seperti tombol musik.
 */
const { yielding: backtopYielding } = useFloatingAvoid(backtopEl, () => '#az-rsvp .az-rsvp__form')

const guestName = computed(() => guestFromQuery(route.query.to ?? route.query.kepada))

/**
 * Slug untuk endpoint RSVP. Diambil dari route karena satu template yang sama
 * dipakai banyak undangan. Preview admin tidak punya slug di URL sehingga
 * nilainya kosong dan form RSVP berjalan mode lokal (tidak menulis ke database).
 */
const rsvpSlug = computed(() => String(route.params.slug ?? ''))
const view = computed(() => buildAzureGardenViewModel(props.data))

/**
 * Latar hero: foto yang diatur admin (`heroImage`) bila ada; bila kosong
 * memakai ilustrasi taman klasik bawaan template di `public/images/...`.
 * Dengan begitu admin cukup mengunggah "Foto background hero" untuk
 * menggantinya, tanpa mengubah kode.
 */
const defaultHeroBg = props.variant.heroBg || '/images/templates/yusuf-anggi/hero-bg.webp'

const heroVideoEl = ref<HTMLVideoElement | null>(null)
const heroVideo = computed(() => (props.variant.heroVideo
  ? props.data.backgroundVideo?.trim() || props.variant.heroVideo
  : ''))

/** Detik video saat nama & tanggal mulai tampil (hanya varian bervideo). */
const HERO_TEXT_AT = 6
/** Video berhenti di detik ini; frame terakhirnya menjadi latar hero. */
const HERO_VIDEO_END = 9.3
const heroTextReady = ref(false)
let heroTextTimer: ReturnType<typeof setTimeout> | null = null

function showHeroText(): void {
  heroTextReady.value = true
}

function onHeroTimeUpdate(): void {
  const video = heroVideoEl.value

  if (!video) {
    return
  }

  if (video.currentTime >= HERO_TEXT_AT) {
    showHeroText()
  }

  if (video.currentTime >= HERO_VIDEO_END && !video.paused) {
    video.pause()
    video.currentTime = HERO_VIDEO_END
  }
}

/** Foto hero yang gagal dimuat (mis. URL media lama) jatuh ke latar bawaan. */
const heroPhotoEl = ref<HTMLImageElement | null>(null)
const heroPhotoFailed = ref(false)
const heroPhoto = computed(() => {
  if (heroPhotoFailed.value) {
    return defaultHeroBg
  }

  return props.data.heroImage?.trim() || defaultHeroBg
})

onMounted(() => {
  // Error SSR bisa terjadi sebelum hidrasi sempat memasang listener `error`.
  const el = heroPhotoEl.value

  if (el && el.complete && el.naturalWidth === 0) {
    heroPhotoFailed.value = true
  }
})

/**
 * Foto cover opening. Bila admin belum mengisi atau URL-nya tidak tersedia,
 * pakai latar taman bawaan supaya cover tetap menutup hero di belakangnya
 * (tanpa ini cover transparan dan teks hero menumpuk dengan teks cover).
 */
const coverVisual = computed(() => props.data.coverImage?.trim() || defaultHeroBg)

/**
 * Ornamen bunga hero. Satu daftar dipakai untuk sisi kanan (apa adanya) dan
 * sisi kiri (dicerminkan lewat CSS), jadi komposisinya otomatis simetris.
 *
 * Tiap bunga membawa variabel goyang sendiri (`--ya-floral-sway-*`) supaya
 * gerakannya tidak seragam: amplitudo, durasi, dan fasenya berbeda-beda.
 */
const heroFlorals = yusufAnggiFlorals.map((floral, index) => {
  const sway = floral.sway
  const kind = sway?.kind ?? 'sway'
  return {
    src: floral.src,
    swayKind: kind,
    style: {
      '--ya-floral-right': `${floral.right}%`,
      '--ya-floral-bottom': `${floral.bottom}%`,
      '--ya-floral-w': `${floral.w}%`,
      '--ya-floral-alpha': String(floral.opacity ?? 1),
      '--ya-floral-z': String(floral.z ?? 0),
      '--ya-floral-tilt': `${floral.tilt ?? 0}deg`,
      '--ya-floral-sway-deg': `${sway?.deg ?? 1.5}deg`,
      '--ya-floral-sway-dur': `${sway?.dur ?? 6}s`,
      '--ya-floral-sway-delay': `${sway?.delay ?? -index * 0.7}s`,
      // Geser horizontal untuk gerakan `drift`, diturunkan dari amplitudonya.
      '--ya-floral-sway-x': `${((sway?.deg ?? 1.5) * 2.6).toFixed(1)}px`,
    },
  }
})

/** Bagian sambutan (greeting, pembuka, ayat) hanya dirender bila ada isinya. */
const heroIntroVisible = computed(() => Boolean(
  props.data.greeting
  || props.data.opening?.length
  || props.data.verse?.text,
))

const countdown = useCountdown(props.data.countdownTo || '')
const { days, hours, minutes, seconds, passed, ready } = countdown
const reduceMotion = ref(false)

const countdownUnits = computed(() => [
  { label: 'Hari', value: ready.value ? String(days.value).padStart(2, '0') : '--' },
  { label: 'Jam', value: ready.value ? String(hours.value).padStart(2, '0') : '--' },
  { label: 'Menit', value: ready.value ? String(minutes.value).padStart(2, '0') : '--' },
  { label: 'Detik', value: ready.value ? String(seconds.value).padStart(2, '0') : '--' },
])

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

  const video = heroVideoEl.value

  if (video && !reduceMotion.value) {
    video.muted = true
    // Ditolak (mis. mode hemat daya): poster tetap tampil, teks langsung muncul.
    video.play().catch(showHeroText)
    // Jaga-jaga bila video tersendat di jaringan lambat.
    heroTextTimer = setTimeout(showHeroText, (HERO_TEXT_AT + 4) * 1000)
  }
  else {
    showHeroText()
  }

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
      // Fokus pindah ke awal konten agar pembaca layar tidak tertinggal di cover.
      document.getElementById('az-opening')?.focus?.({ preventScroll: true })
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
  if (heroTextTimer) {
    clearTimeout(heroTextTimer)
  }

  if (revealTimer) {
    clearTimeout(revealTimer)
  }

  if (copyTimer) {
    clearTimeout(copyTimer)
  }

  unlockScroll()
})
</script>
