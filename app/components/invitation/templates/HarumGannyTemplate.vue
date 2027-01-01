<!-- Port dari source asli Harum & Ganny (Astro). CSS: app/assets/css/harum-ganny.css -->
<template>
  <div ref="root" class="tpl-harum-ganny" :style="themeStyle">
    <div v-if="!cover.opened.value" class="opening-overlay hg-opening fixed inset-0 z-[60] overflow-hidden bg-ink" :class="{ 'is-leaving': cover.opening.value }" aria-label="Pembuka undangan">
      <div class="absolute inset-0">
        <img v-if="data.coverImage" :src="data.coverImage" :alt="`Foto ${first} dan ${second}`" class="w-full h-full object-cover" fetchpriority="high">
        <div class="absolute inset-0 bg-gradient-to-b from-ink/55 via-ink/35 to-ink/60" />
        <div class="absolute inset-0 bg-gold/5 mix-blend-soft-light" />
      </div>
      <div class="absolute top-6 inset-x-0 text-center text-gold/70 pointer-events-none" aria-hidden="true"><span class="text-lg">❦</span></div>
      <div class="relative z-10 flex items-center justify-center min-h-full px-6 py-8 text-center text-cream">
        <div class="w-full max-w-md opening-shift translate-y-[12vh] sm:translate-y-[14vh]">
          <h1 class="flex flex-wrap items-baseline justify-center gap-x-3 sm:gap-x-4 font-display leading-none text-cream">
            <span class="text-[clamp(2.5rem,11vw,4.5rem)]">{{ first }}</span>
            <span class="font-serif italic text-white decoration-white/60 underline-offset-8 text-[clamp(1.4rem,6vw,2.6rem)] leading-none" aria-hidden="true">&amp;</span>
            <span class="text-[clamp(2.5rem,11vw,4.5rem)]">{{ second }}</span>
          </h1>
          <div class="flex items-center justify-center gap-3 mt-3">
            <span class="h-px w-12 bg-cream/40" /><span class="text-gold text-xs" aria-hidden="true">✦</span><span class="h-px w-12 bg-cream/40" />
          </div>
          <div class="mt-5">
            <p class="font-serif text-cream/60 text-[11px] tracking-[0.35em] uppercase">Dear</p>
            <p class="opening-guest-name mt-1 font-serif font-bold text-cream text-xl sm:text-2xl italic">{{ guestName || '____' }}</p>
          </div>
          <p class="mt-4 text-cream/75 text-sm sm:text-base leading-[1.5] max-w-lg mx-auto">{{ data.opening.join(' ') }}</p>
          <button type="button" class="mt-7 inline-flex items-center justify-center min-h-[50px] px-9 rounded-full border border-cream/30 bg-white/10 text-cream font-medium tracking-[0.2em] uppercase text-xs backdrop-blur-md shadow-lg transition-all duration-300 hover:bg-white/20 active:scale-95" @click="cover.open">Buka Undangan</button>
        </div>
      </div>
    </div>

    <main id="main" :inert="!cover.opened.value">
      <section class="hero-section relative min-h-[100svh] overflow-x-clip" :class="{ 'is-revealed': cover.opening.value }" aria-label="Sambutan dan nama mempelai">
        <div class="hero-bg-fixed" aria-hidden="true">
          <div class="hero-slide-track">
            <div v-for="set in 2" :key="set" class="hero-slide-set">
              <div v-for="(src, i) in slides" :key="i"><img :src="src" alt=""></div>
            </div>
          </div>
          <div class="absolute inset-0 bg-gradient-to-b from-ink/50 via-ink/30 to-ink/70" />
          <div class="absolute inset-0 bg-gold/5 mix-blend-soft-light" />
        </div>
        <div class="hero-particles" aria-hidden="true"><div v-for="p in particles" :key="p.id" class="hero-particle" :style="p.style" /></div>
        <div class="hero-content relative z-10 flex flex-col items-center justify-center text-center px-6 text-cream min-h-[100svh]">
          <h1 class="flex flex-wrap items-baseline justify-center gap-x-3 sm:gap-x-5 font-display leading-none">
            <span class="hero-name hero-name--bride text-[clamp(3.5rem,14vw,7.5rem)]">{{ first }}</span>
            <span class="hero-amp font-serif italic text-white text-[clamp(1.8rem,7vw,4rem)] leading-none" aria-hidden="true">&amp;</span>
            <span class="hero-name hero-name--groom text-[clamp(3.5rem,14vw,7.5rem)]">{{ second }}</span>
          </h1>
          <div class="hero-divider-wrap flex items-center justify-center gap-4 mt-6">
            <span class="hero-divider-line h-px w-14 bg-cream/40" /><span class="hero-ornament text-gold text-lg" aria-hidden="true">❦</span><span class="hero-divider-line h-px w-14 bg-cream/40" />
          </div>
          <p class="hero-date mt-6 font-serif tracking-[0.25em] uppercase text-cream/90 text-sm sm:text-xl">{{ data.dateLabel }}</p>
        </div>
        <div class="hero-divider hero-divider--slanted" aria-hidden="true">
          <svg viewBox="0 0 1440 120" preserveAspectRatio="none" width="100%" height="100%" style="overflow: visible">
            <path class="divider-layer layer-back" d="M-50,22 L1490,14 L1490,150 L-50,150 Z" fill="rgba(250, 247, 240, 0.35)" />
            <path class="divider-layer layer-mid" d="M-50,42 L1490,58 L1490,150 L-50,150 Z" fill="rgba(250, 247, 240, 0.65)" />
            <path class="divider-layer layer-front" d="M-50,56 L1490,88 L1490,150 L-50,150 Z" fill="#faf7f0" />
          </svg>
        </div>
      </section>

      <section class="mempelai-section" aria-label="Profil Mempelai">
        <div class="mempelai__header" data-hg-reveal>
          <p class="mempelai__label">Insya Allah</p>
          <h2 class="mempelai__heading">Kedua Mempelai</h2>
          <div class="mempelai__ornament-line-wrap"><span class="mempelai__ornament-line" /><span class="mempelai__ornament-icon">❦</span><span class="mempelai__ornament-line" /></div>
        </div>
        <div class="mempelai__cards">
          <template v-for="(person, i) in couple" :key="i">
            <div v-if="i === 1" class="mempelai__divider" aria-hidden="true"><span class="mempelai__divider-line" /><span class="mempelai__divider-icon">&amp;</span><span class="mempelai__divider-line" /></div>
            <article class="mempelai__card">
              <div class="mempelai__photo-wrap">
                <img v-if="person.data.photo" :src="person.data.photo" :alt="person.data.name" loading="lazy">
                <div class="mempelai__photo-border" aria-hidden="true" />
              </div>
              <p class="mempelai__role">{{ person.role }}</p>
              <h3 class="mempelai__name">{{ person.data.name }}</h3>
              <p class="mempelai__parents">
                <span class="mempelai__relation">{{ person.parents.relation }}</span>
                <span class="mempelai__parents-names">{{ person.parents.names }}</span>
              </p>
            </article>
          </template>
        </div>
      </section>

      <section class="event-section" aria-label="Detail acara">
        <div class="event__divider event__divider--slanted" aria-hidden="true">
          <svg viewBox="0 0 1440 120" preserveAspectRatio="none" width="100%" height="100%" style="overflow: visible">
            <path class="divider-layer layer-back event__layer-back" d="M-50,22 L1490,14 L1490,150 L-50,150 Z" fill="rgba(250, 247, 240, 0.35)" />
            <path class="divider-layer layer-mid event__layer-mid" d="M-50,42 L1490,58 L1490,150 L-50,150 Z" fill="rgba(250, 247, 240, 0.65)" />
            <path class="divider-layer layer-front event__layer-front" d="M-50,56 L1490,88 L1490,150 L-50,150 Z" fill="#faf7f0" />
          </svg>
        </div>
        <div class="event__wrapper">
          <div class="event__header" data-hg-reveal>
            <p class="event__header-label">Save The Date</p>
            <h2 class="event__header-heading">Detail Acara</h2>
            <div class="event__ornament" aria-hidden="true"><span class="event__ornament-line" /><span class="event__ornament-diamond">◆</span><span class="event__ornament-line" /></div>
            <p class="event__header-desc">Dengan memohon rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir pada acara:</p>
          </div>
          <div class="event__countdown-wrap" data-hg-reveal>
            <p class="event__countdown-label">Menuju Hari Bahagia</p>
            <div v-if="!passed" class="event__countdown" role="timer">
              <template v-for="(unit, i) in countdown" :key="unit.label">
                <span v-if="i" class="event__countdown-sep" aria-hidden="true">:</span>
                <div class="event__countdown-item"><span class="event__countdown-number tabular-nums">{{ unit.value }}</span><span class="event__countdown-unit">{{ unit.label }}</span></div>
              </template>
            </div>
            <p v-else class="event__countdown-past">Acara telah berlangsung</p>
          </div>
          <div class="event__cards">
            <div class="event__card event__card--left">
              <div class="hg-date" :aria-label="data.dateLabel">
                <span class="hg-date__day">{{ eventDate.day }}</span>
                <span class="hg-date__month">{{ eventDate.month }}</span>
                <span class="hg-date__year">{{ eventDate.year }}</span>
              </div>
              <div class="event__ornament event__ornament--card" aria-hidden="true"><span class="event__ornament-line" /><span class="event__ornament-diamond">◆</span><span class="event__ornament-line" /></div>
              <div class="event__schedule">
                <div v-for="event in data.events" :key="event.title" class="event__schedule-block">
                  <span class="event__schedule-name">{{ event.title }}</span>
                  <span class="event__schedule-value">{{ event.time }}</span>
                </div>
                <div class="event__schedule-block">
                  <span class="event__schedule-name">Lokasi</span>
                  <span class="event__schedule-value hg-wrap">{{ data.venue.name }}</span>
                </div>
              </div>
            </div>
            <div class="event__card event__card--right">
              <div class="event__loc-content">
                <p class="event__loc-title">Lokasi Maps</p>
                <p class="event__loc-address">{{ data.venue.address }}</p>
                <div class="event__map-container"><iframe :src="mapsEmbedUrl" width="100%" height="260" style="border: 0" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" title="Peta lokasi acara" /></div>
                <a class="event__btn-maps" :href="mapsUrl" target="_blank" rel="noopener noreferrer">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>
                  BUKA MAPS
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section v-if="data.verse?.text" class="quote-section" aria-label="Ayat pernikahan">
        <div class="quote__card">
          <div class="quote__card-border" aria-hidden="true" />
          <p class="quote__surah">{{ data.verse.source }}</p>
          <div class="quote__divider" aria-hidden="true"><span /><span class="quote__dot" /><span /></div>
          <p class="quote__translation">{{ data.verse.text }}</p>
        </div>
      </section>

      <section v-if="data.gallery.length" class="gallery-section" aria-label="Galeri foto">
        <div class="gallery__inner">
          <p class="gallery__label">Galeri</p>
          <h2 class="gallery__heading font-display">Momen Bahagia</h2>
          <div class="gallery__grid">
            <figure v-for="photo in data.gallery" :key="photo.src" class="gallery__item" role="button" tabindex="0" @click="zoomed = photo.src" @keydown.enter="zoomed = photo.src">
              <img :src="photo.src" :alt="photo.alt" class="gallery__img" loading="lazy">
            </figure>
          </div>
          <figure v-if="data.heroImage" class="gallery__bottom" role="button" tabindex="0" @click="zoomed = data.heroImage!" @keydown.enter="zoomed = data.heroImage!">
            <img :src="data.heroImage" alt="Foto pasangan" class="gallery__img" loading="lazy">
          </figure>
        </div>
        <div class="gallery__lightbox" :class="{ 'is-open': zoomed }" :aria-hidden="!zoomed" @click="zoomed = ''"><img v-if="zoomed" :src="zoomed" alt="" class="gallery__lightbox-img"></div>
      </section>

      <section v-if="data.gifts.length || data.giftAddress?.address" class="gift-section" aria-label="Wedding Gift">
        <div class="gift__inner">
          <p class="gift__label">Wedding Gift</p>
          <h2 class="gift__heading font-display">Kirim Hadiah</h2>
          <p class="gift__text">Tanpa mengurangi rasa hormat, bagi Bapak/Ibu/Saudara/i yang ingin memberikan tanda kasih kepada kedua mempelai, dapat melalui:</p>
          <div class="gift__grid">
            <div v-for="gift in data.gifts" :key="gift.number" class="gift__bank">
              <div class="gift__bank-img hg-bankcard">
                <strong>{{ gift.bank }}</strong>
                <i class="hg-bankcard__chip" aria-hidden="true" />
                <span>{{ gift.number }}</span>
                <small>{{ gift.name }}</small>
              </div>
              <button class="gift__copy-btn" type="button" @click="copy(gift.number)">{{ copied === gift.number ? 'Tersalin!' : `Salin Nomor ${gift.bank}` }}</button>
            </div>
            <div v-if="data.giftAddress?.address" class="gift__card">
              <p class="gift__card-title">Kirim Hadiah Melalui</p>
              <div class="gift__card-row"><span class="gift__card-key">Nama</span><span class="gift__card-value">{{ data.giftAddress.name }}</span></div>
              <div class="gift__card-row"><span class="gift__card-key">No. HP</span><span class="gift__card-value">{{ data.giftAddress.phone }}</span></div>
              <div class="gift__card-row gift__card-row--addr"><span class="gift__card-key">Alamat</span><span class="gift__card-value">{{ data.giftAddress.address }}</span></div>
            </div>
          </div>
          <p class="gift__alt">Atau dapat mengirimkan hadiah secara langsung ke alamat acara.</p>
        </div>
      </section>

      <section class="wishes-section" aria-label="Ucapan dan doa">
        <div class="wishes__inner">
          <p class="wishes__label">Ucapan &amp; Doa</p>
          <h2 class="wishes__heading font-display">Kirim Ucapan</h2>
          <div class="wishes__cards">
            <div class="wishes__card wishes__card--form">
              <form class="wishes__form" @submit.prevent="wishes.send">
                <div class="wishes__field"><label class="wishes__field-label" for="hg-name">Nama</label><input id="hg-name" v-model="wishes.form.name" class="wishes__input" maxlength="120" placeholder="Masukkan nama Anda" required></div>
                <div class="wishes__field">
                  <label class="wishes__field-label" for="hg-attendance">Konfirmasi Kehadiran</label>
                  <select id="hg-attendance" v-model="wishes.form.attendance" class="wishes__select" required>
                    <option value="" disabled>Pilih kehadiran</option><option value="hadir">Hadir</option><option value="tidak_hadir">Tidak Hadir</option>
                  </select>
                </div>
                <div class="wishes__field"><label class="wishes__field-label" for="hg-message">Ucapan / Doa</label><textarea id="hg-message" v-model="wishes.form.message" class="wishes__textarea" rows="3" maxlength="1000" placeholder="Tulis ucapan dan doa Anda..." required /></div>
                <p v-if="wishes.error.value" role="alert">{{ wishes.error.value }}</p>
                <button type="submit" class="wishes__submit" :disabled="wishes.submitting.value">{{ wishes.submitting.value ? 'Mengirim...' : 'Kirim Ucapan' }}</button>
              </form>
            </div>
            <div class="wishes__card wishes__card--list">
              <h3 class="wishes__list-heading">Ucapan &amp; Doa</h3>
              <div class="wishes__list">
                <p v-if="wishes.loading.value" class="wishes__loading">Memuat ucapan...</p>
                <div v-for="item in wishes.items.value" :key="item.id" class="wishes__item">
                  <div class="wishes__avatar" aria-hidden="true">{{ item.guestName.charAt(0).toUpperCase() }}</div>
                  <div class="wishes__item-body">
                    <div class="wishes__item-meta">
                      <span class="wishes__item-name">{{ item.guestName }}</span>
                      <span class="wishes__attendance" :class="item.attendance === 'hadir' ? 'wishes__attendance--hadir' : 'wishes__attendance--tidak'">{{ item.attendance === 'hadir' ? '✓ Hadir' : '✕ Tidak Hadir' }}</span>
                    </div>
                    <p class="wishes__item-text">{{ item.message }}</p>
                    <span class="wishes__time">{{ timeAgo(item.createdAt) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="closing-section" aria-label="Penutup">
        <div class="closing__inner">
          <div class="closing__ornament" aria-hidden="true">❦</div>
          <div class="closing__names">
            <span class="closing__name font-display">{{ first }}</span>
            <span class="closing__ampersand font-serif" aria-hidden="true">&amp;</span>
            <span class="closing__name font-display">{{ second }}</span>
          </div>
          <div class="closing__divider" aria-hidden="true"><span class="closing__divider-line" /><span class="closing__divider-icon">✦</span><span class="closing__divider-line" /></div>
          <p v-for="line in data.closing" :key="line" class="closing__thank-you">{{ line }}</p>
          <p class="closing__wassalam">Wassalamu'alaikum Warahmatullahi Wabarakatuh</p>
        </div>
      </section>

      <InvitationFooter bg-color="#3b2a20" bg-color-deep="#1e1510" text-color="#faf7f0" accent-color="#a67c52" wa-icon-color="#faf7f0" :template-name="templateName" />
    </main>

    <button v-if="music.track.value" type="button" class="music-btn" :class="{ 'music-btn--playing': music.playing.value }" aria-label="Putar atau jeda musik" @click="music.toggle">
      <svg class="music-btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /><line v-if="!music.playing.value" x1="2" y1="2" x2="22" y2="22" stroke-width="2" /></svg>
    </button>
    <audio :ref="el => { music.audio.value = el as HTMLAudioElement }" :src="music.track.value?.src" loop preload="auto" @play="music.playing.value = true" @pause="music.playing.value = false" />
  </div>
</template>

<script setup lang="ts">
import type { InvitationData } from '~/types/invitation'
import InvitationFooter from '../sections/InvitationFooter.vue'

const props = withDefaults(defineProps<{ data: InvitationData; templateName?: string }>(), { templateName: 'Ivory Memoir' })
const data = computed(() => props.data)
const { first, second, slug, guestName, countdown, passed, eventDate, mapsUrl, mapsEmbedUrl, parentsOf } = useRecreatedTemplate(() => props.data)
const music = useTemplateMusic(() => props.data)
const cover = useTemplateCover(() => void music.play(), 900)
const wishes = useTemplateWishes(() => props.data, () => slug.value)

const couple = computed(() => ([props.data.couple.person1, props.data.couple.person2]).map((person, i) => {
  const gender = person.gender ?? (i === 0 ? 'wanita' : 'pria')
  return { data: person, role: gender === 'pria' ? 'Mempelai Pria' : 'Mempelai Wanita', parents: parentsOf(person, gender) }
}))
/** Animasi slider asli membutuhkan tepat empat foto; foto yang kurang diulang. */
const slides = computed(() => {
  const source = props.data.heroSlides?.length
    ? props.data.heroSlides.map(item => item.src)
    : [props.data.heroImage || props.data.coverImage]
  return Array.from({ length: 4 }, (_, i) => source[i % source.length])
})
const themeStyle = computed(() => ({
  '--hg-closing-image': props.data.closingImage ? `url("${props.data.closingImage}")` : 'none',
  '--hg-quote-image': props.data.heroImage ? `url("${props.data.heroImage}")` : 'none',
}))
const particles = Array.from({ length: 24 }, (_, id) => ({ id, style: { left: `${5 + (id * 37) % 90}%`, bottom: '-5%', '--p-size': `${3 + id % 6}px`, animationDelay: `${(id % 8) * 0.4}s`, animationDuration: `${4 + id % 4}s` } }))

const zoomed = ref('')
const copied = ref('')
async function copy(value: string) {
  await navigator.clipboard.writeText(value)
  copied.value = value
  setTimeout(() => { copied.value = '' }, 2000)
}

const root = ref<HTMLElement | null>(null)
useScrollTweens(root, [
  { selector: '[data-hg-reveal]', from: { opacity: 0, transform: 'translateY(30px)' } },
  { selector: '.mempelai__card', from: i => ({ opacity: 0, transform: `translate(${i % 2 ? 50 : -50}px, 20px)` }) },
  { selector: '.event__card', from: { opacity: 0, transform: 'translateY(50px) scale(0.92)' }, delay: i => i * 150 },
  { selector: '.event__countdown-item', from: { opacity: 0, transform: 'translateY(30px) scale(0.8)' }, duration: 800, delay: i => i * 100 },
  { selector: '.quote__card', from: { opacity: 0, transform: 'translateY(30px) scale(0.9)' }, duration: 1100 },
  { selector: '.gallery__item, .gallery__bottom', from: { opacity: 0, transform: 'translateY(20px) scale(0.88)' }, duration: 800 },
  { selector: '.gift__card, .gift__bank', from: { opacity: 0, transform: 'translateY(40px) scale(0.9)' }, delay: i => i * 120 },
  { selector: '.closing__inner > *', from: { opacity: 0, transform: 'translateY(25px)' }, delay: i => i * 150 },
])
</script>

<style>
.tpl-harum-ganny { font-family: 'Poppins', system-ui, sans-serif; background: #faf7f0; color: #7b5e4a; line-height: 1.6; }
.tpl-harum-ganny .hg-opening { transition: transform .9s cubic-bezier(.76, 0, .24, 1); }
.tpl-harum-ganny .hg-opening.is-leaving { transform: translateY(-100%); }
.tpl-harum-ganny .hero-section.is-revealed :is(.hero-name, .hero-amp, .hero-divider-wrap, .hero-date) { animation: hg-hero-in 1.1s cubic-bezier(.16, 1, .3, 1) .9s both; }
.tpl-harum-ganny .hero-section.is-revealed .hero-amp { animation-delay: 1.15s; }
.tpl-harum-ganny .hero-section.is-revealed .hero-name--groom { animation-delay: 1.3s; }
.tpl-harum-ganny .hero-section.is-revealed .hero-divider-wrap { animation-delay: 1.7s; }
.tpl-harum-ganny .hero-section.is-revealed .hero-date { animation-delay: 1.9s; }
@keyframes hg-hero-in { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; } }
.tpl-harum-ganny .hero-particle { animation: hg-particle linear infinite; }
@keyframes hg-particle { 0% { opacity: 0; transform: translateY(0); } 30% { opacity: .7; } 100% { opacity: 0; transform: translateY(-70vh); } }
/* Pengganti gambar tanggal & kartu rekening statis pada website asli. */
.tpl-harum-ganny .hg-date { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; line-height: 1; color: #3b2a20; text-shadow: 0 6px 12px rgba(59, 42, 32, .14); }
.tpl-harum-ganny .hg-date__day { font: 600 8.5rem/1 'Cormorant Garamond', serif; }
.tpl-harum-ganny .hg-date__month { position: relative; font: 400 5.2rem/1 'Great Vibes', cursive; color: #a67c52; margin-top: -1.5rem; }
.tpl-harum-ganny .hg-date__year { font: 600 3.4rem/1 'Cormorant Garamond', serif; }
.tpl-harum-ganny .hg-bankcard { aspect-ratio: 1.59; display: flex; flex-direction: column; align-items: flex-start; padding: 6% 8%; text-align: left; color: #fff; background: #529fd8; }
.tpl-harum-ganny .hg-bankcard strong { align-self: flex-end; font-size: 1.1rem; letter-spacing: .04em; }
.tpl-harum-ganny .hg-bankcard__chip { width: 52px; height: 38px; margin-top: 8%; border-radius: 7px; background: linear-gradient(90deg, transparent 32%, #529fd8 32% 37%, transparent 37% 63%, #529fd8 63% 68%, transparent 68%), linear-gradient(transparent 46%, #529fd8 46% 54%, transparent 54%), #f4b23e; }
.tpl-harum-ganny .hg-bankcard span { margin-top: auto; font-size: 1.25rem; letter-spacing: .12em; }
.tpl-harum-ganny .hg-bankcard small { font-size: .85rem; letter-spacing: .08em; }
/* Foto potret tetap menampilkan wajah saat layar melebar. */
.tpl-harum-ganny .hg-opening img, .tpl-harum-ganny .hero-slide-set img { object-position: center 22%; }
</style>
