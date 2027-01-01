<!-- Port dari source asli Riyo & Lukma (Next.js). CSS: app/assets/css/rio-lukma.css -->
<template>
  <div ref="root" class="tpl-rio-lukma">
    <div v-if="!cover.opened.value" class="page rl-cover" :class="{ 'is-leaving': cover.opening.value }">
      <section class="opening opening-full">
        <div class="opening-overlay" />
        <img v-for="f in coverFlowers" :key="f.class" :src="`${asset}/${f.file}.webp`" alt="" :class="f.class" aria-hidden="true">
        <div class="cover-content fade-in">
          <div class="cover-top">
            <p class="cover-script">The Wedding of</p>
            <h1 class="cover-names">{{ data.couple.person1.name }} &amp; {{ data.couple.person2.name }}</h1>
            <div v-if="data.coverImage" class="rl-arch"><img :src="data.coverImage" :alt="`Foto ${first} dan ${second}`"></div>
          </div>
          <div class="cover-bottom">
            <div v-if="guestName" class="cover-guest-wrap"><p class="cover-dear">Kepada Yth.</p><p class="cover-guest">{{ guestName }}</p></div>
            <button type="button" class="button cover-btn" @click="cover.open">Buka Undangan ›</button>
          </div>
        </div>
      </section>
    </div>

    <div class="page" :inert="!cover.opened.value">
      <section class="hero-slider">
        <video class="hs-video-bg" autoplay loop muted playsinline preload="auto" :poster="data.heroImage || undefined"><source :src="`${asset}/hero.mp4`" type="video/mp4"></video>
        <div class="hs-overlay" />
        <img v-for="f in heroFlowers" :key="f.class" :src="`${asset}/${f.file}.webp`" alt="" :class="f.class" aria-hidden="true">
        <div class="hs-butterfly-wrap" aria-hidden="true"><img :src="`${asset}/kupu-kupu.webp`" alt="" class="hs-butterfly-wings"></div>
        <div class="hs-butterfly-wrap-2" aria-hidden="true"><img :src="`${asset}/kupu-kupu.webp`" alt="" class="hs-butterfly-wings-2"></div>
        <div class="hs-flowers-bottom" aria-hidden="true">
          <img :src="`${asset}/elementbunga3.webp`" alt="" class="hs-flower hs-flower-left">
          <img :src="`${asset}/elementbunga4.webp`" alt="" class="hs-flower hs-flower-right">
        </div>
        <div class="hs-content">
          <p class="hs-label">Wedding Invitation</p>
          <h1 class="hs-names"><span>{{ data.couple.person1.name }}</span><span class="hs-amp">&amp;</span><span>{{ data.couple.person2.name }}</span></h1>
          <div class="hs-divider"><span class="hs-line" /><p class="hs-date">{{ data.shortDateLabel }}</p><span class="hs-line" /></div>
        </div>
      </section>

      <section id="quote" class="section rl-quote">
        <div class="rl-quote__wrap">
          <div class="card rl-quote__card" data-rl="0.1">
            <h3>بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيم</h3>
            <template v-if="data.verse?.text">
              <p class="section-lead">"{{ data.verse.text }}"</p>
              <p class="rl-quote__source">({{ data.verse.source }})</p>
            </template>
          </div>
        </div>
      </section>

      <section id="mempelai" class="section">
        <div class="container rl-center">
          <div data-rl="0.1">
            <p class="pill" style="margin-bottom: 16px">Sang Mempelai</p>
            <h2 class="section-title">Pasangan Berbahagia</h2>
            <p class="section-lead" style="margin: 0 auto 40px">{{ data.opening.join(' ') }}</p>
          </div>
          <div class="mempelai-grid" style="gap: clamp(40px, 5vw, 60px); margin-top: 10px">
            <template v-for="(person, i) in couple" :key="i">
              <div v-if="i === 1" class="mempelai-ampersand"><span class="rl-amp">&amp;</span></div>
              <div :data-rl="i ? '0.3' : '0.2'">
                <div class="mempelai-wrapper rl-person">
                  <div class="rl-person__photo">
                    <img v-if="person.data.photo" class="rl-person__img" :src="person.data.photo" :alt="person.data.name" loading="lazy">
                    <img class="rl-person__frame" :src="`${asset}/frame.webp`" alt="" aria-hidden="true">
                  </div>
                  <h3>{{ person.short }}</h3>
                  <h4>{{ person.data.name }}</h4>
                  <p>{{ person.parents.relation }}<br><strong>{{ person.parents.names }}</strong></p>
                </div>
              </div>
            </template>
          </div>
        </div>
      </section>

      <section id="save-the-date" class="section save-the-date-section rl-paper">
        <div class="rl-veil" />
        <div class="container rl-paper__content">
          <div data-rl="0.1">
            <div style="padding: clamp(10px, 3vw, 20px) 0">
              <div style="display: flex; justify-content: center"><p class="pill" style="margin-bottom: 16px">Save The Date</p></div>
              <h2 class="section-title">Hitung Mundur Menuju Hari Bahagia</h2>
              <p class="section-lead" style="margin: 0 auto 40px">Tandai tanggal ini dan jadilah bagian dari momen paling berharga dalam hidup kami.</p>
              <div class="save-the-date-date"><span>{{ eventDate.weekday }}</span><span class="save-the-date-bullet">✦</span><span>{{ eventDate.day }} {{ eventDate.month }} {{ eventDate.year }}</span></div>
              <div class="countdown" role="timer"><div v-for="unit in countdown" :key="unit.label" class="countdown-card"><h4>{{ Number(unit.value) }}</h4><p>{{ unit.label }}</p></div></div>
            </div>
          </div>
        </div>
      </section>

      <section id="acara" class="section">
        <div class="container rl-center">
          <div data-rl="0.1">
            <p class="pill" style="margin-bottom: 16px">Jadwal Acara</p>
            <h2 class="section-title">Waktu &amp; Tempat</h2>
            <p class="section-lead" style="margin: 0 auto 40px">Dengan memohon rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir pada acara:</p>
          </div>
          <div class="acara-grid">
            <div data-rl="0.25">
              <div class="acara-card">
                <div class="acara-card-inner" style="min-height: 528px; padding: 24px 18px; justify-content: center">
                  <p class="acara-day">{{ eventDate.weekday }}</p>
                  <p class="acara-date">{{ eventDate.day }}</p>
                  <p class="acara-month">{{ eventDate.month.toUpperCase() }} {{ eventDate.year }}</p>
                  <p v-for="event in data.events" :key="event.title" class="acara-time"><template v-if="data.events.length > 1">{{ event.title }} · </template>Pukul : {{ event.time }}</p>
                  <div class="acara-divider"><span class="acara-divider-line" /></div>
                  <p class="acara-location"><strong>Tempat :</strong><br>{{ data.venue.name }}<br>{{ data.venue.address }}</p>
                </div>
              </div>
            </div>
            <div data-rl="0.15">
              <div class="acara-card">
                <div class="acara-card-inner" style="padding: 24px">
                  <iframe :src="mapsEmbedUrl" style="border: 0; width: 100%; height: 420px; border-radius: 12px" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Peta lokasi acara" />
                  <div style="margin-top: 16px"><a :href="mapsUrl" target="_blank" rel="noopener noreferrer" class="acara-btn">Lihat Lokasi</a></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section v-if="data.story.length" id="story" class="section" style="padding-block: clamp(40px, 5vw, 60px)">
        <div class="container">
          <div style="text-align: center; max-width: 700px; margin: 0 auto">
            <div data-rl="0.1">
              <p class="pill" style="margin-bottom: 16px">True Story</p>
              <h2 class="section-title">Perjalanan Cinta Kami</h2>
              <p v-for="item in data.story" :key="item.title + item.text" class="rl-story">"{{ item.text }}"</p>
            </div>
          </div>
        </div>
      </section>

      <section v-if="data.gifts.length || data.giftAddress?.address" id="gift" class="section rl-paper">
        <div class="rl-veil" />
        <div class="container rl-paper__content">
          <div data-rl="0.1">
            <div class="rl-gift">
              <h2>WEDDING GIFT</h2>
              <p class="rl-gift__lead">Doa restu Anda merupakan karunia yang sangat berarti bagi kami, dan jika memberi adalah ungkapan tanda kasih, Anda dapat memberi kado secara cashless.</p>
              <button type="button" class="rl-gift__toggle" :aria-expanded="giftOpen" @click="giftOpen = !giftOpen">{{ giftOpen ? 'Tutup' : '➔ Klik Disini' }} <span :class="{ 'is-open': giftOpen }">▼</span></button>
              <div class="rl-gift__panel" :class="{ 'is-open': giftOpen }" :inert="!giftOpen">
                <div class="rl-gift__cards">
                  <div v-for="gift in data.gifts" :key="gift.number" class="rl-bankcard">
                    <strong>{{ gift.bank }}</strong><i class="rl-bankcard__chip" aria-hidden="true" /><span>{{ gift.number }}</span><small>{{ gift.name }}</small>
                    <button type="button" @click="copy(gift.number)">{{ copied === gift.number ? 'Berhasil disalin!' : 'Copy' }}</button>
                  </div>
                  <div v-if="data.giftAddress?.address" class="rl-parcel">
                    <img :src="`${asset}/hadiah.svg`" alt="">
                    <h3>Kirim Hadiah</h3>
                    <div>Nama Penerima : {{ data.giftAddress.name }}</div>
                    <div>No. HP : {{ data.giftAddress.phone }}</div>
                    <div>Alamat : {{ data.giftAddress.address }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="rsvp" class="rl-wishes">
        <div class="rl-wishes__wrap">
          <div data-rl="0.1">
            <h2>WISHES</h2>
            <p class="rl-wishes__lead">Berikan ucapan harapan dan do'a kepada kedua mempelai</p>
          </div>
          <div data-rl="0.2" class="rl-wishes__row">
            <div class="rl-glass">
              <p class="rl-muted">{{ wishes.summary.value.total }} Comments</p>
              <div class="rl-stats">
                <div class="is-yes"><strong>{{ wishes.summary.value.hadir }}</strong><span>Hadir</span></div>
                <div class="is-no"><strong>{{ wishes.summary.value.tidakHadir }}</strong><span>Tidak Hadir</span></div>
              </div>
              <form class="rl-form" @submit.prevent="wishes.send">
                <input v-model="wishes.form.name" aria-label="Nama" placeholder="Nama" maxlength="120" required>
                <textarea v-model="wishes.form.message" aria-label="Ucapan" placeholder="Ucapan" rows="4" maxlength="1000" required />
                <select v-model="wishes.form.attendance" aria-label="Konfirmasi Kehadiran" required>
                  <option value="" disabled>Konfirmasi Kehadiran</option><option value="hadir">Hadir</option><option value="tidak_hadir">Tidak Hadir</option><option value="ragu">Masih Ragu</option>
                </select>
                <button type="submit" :disabled="wishes.submitting.value">Kirim</button>
                <p v-if="wishes.error.value" role="alert" class="is-error">{{ wishes.error.value }}</p>
                <p v-else-if="wishes.sent.value" role="status" class="is-sent">Terima kasih! Ucapan Anda sudah terkirim 💌</p>
              </form>
            </div>
            <div class="rl-glass rl-list hide-scrollbar">
              <h3>Ucapan &amp; Doa</h3>
              <p v-if="wishes.loading.value" class="rl-muted">Memuat ucapan...</p>
              <p v-else-if="!wishes.items.value.length" class="rl-muted">Belum ada ucapan.</p>
              <div v-for="item in wishes.items.value" :key="item.id" class="rl-wish">
                <div class="rl-wish__icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="white"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div>
                <div style="flex: 1">
                  <p class="rl-wish__name"><span>- {{ item.guestName }}</span><span :class="`is-${item.attendance}`">{{ item.attendance === 'hadir' ? '✓ Hadir' : item.attendance === 'tidak_hadir' ? '✕ Tidak Hadir' : '? Masih Ragu' }}</span></p>
                  <p class="rl-wish__message">{{ item.message }}</p>
                  <span class="rl-wish__time">{{ timeAgo(item.createdAt) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="section rl-paper rl-closing">
        <div class="rl-veil" />
        <div class="rl-closing__content">
          <div v-if="data.closingImage" class="rl-closing__photo" data-rl="0.1" :style="{ backgroundImage: `url('${data.closingImage}')` }" role="img" :aria-label="`Foto ${first} dan ${second}`" />
          <p data-rl="0.3"><template v-for="line in data.closing" :key="line">{{ line }}<br><br></template></p>
          <h2 data-rl="0.5">{{ first }} &amp; {{ second }}</h2>
        </div>
        <img :src="`${asset}/corner.webp`" alt="" class="rl-corner rl-corner--left" data-rl-corner>
        <img :src="`${asset}/corner.webp`" alt="" class="rl-corner rl-corner--right" data-rl-corner>
      </section>

      <InvitationFooter bg-color="#2f3e55" text-color="#fdf8f5" accent-color="#c6a36f" wa-icon-color="#fdf8f5" :template-name="templateName" />
    </div>

    <button v-if="music.track.value && cover.opened.value" type="button" class="music-btn" :class="{ playing: music.playing.value }" :aria-label="music.playing.value ? 'Jeda Musik' : 'Putar Musik'" @click="music.toggle">
      <div class="vinyl"><div class="vinyl-inner" /></div>
      <div class="music-icon">
        <svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12"><path :d="music.playing.value ? 'M6 4h4v16H6V4zm8 0h4v16h-4V4z' : 'M8 5v14l11-7z'" /></svg>
      </div>
    </button>
    <audio :ref="el => { music.audio.value = el as HTMLAudioElement }" :src="music.track.value?.src" loop preload="auto" @play="music.playing.value = true" @pause="music.playing.value = false" />
  </div>
</template>

<script setup lang="ts">
import type { InvitationData } from '~/types/invitation'
import InvitationFooter from '../sections/InvitationFooter.vue'

const props = withDefaults(defineProps<{ data: InvitationData; templateName?: string }>(), { templateName: 'Midnight Butterfly' })
const data = computed(() => props.data)
const { first, second, slug, guestName, countdown, eventDate, mapsUrl, mapsEmbedUrl, parentsOf } = useRecreatedTemplate(() => props.data)
const music = useTemplateMusic(() => props.data)
const cover = useTemplateCover(() => void music.play(), 500)
const wishes = useTemplateWishes(() => props.data, () => slug.value)
const asset = '/images/templates/rio-lukma'

const couple = computed(() => ([props.data.couple.person1, props.data.couple.person2]).map((person, i) => ({
  data: person,
  short: person.shortName || person.name,
  parents: parentsOf(person, i === 0 ? 'pria' : 'wanita'),
})))

const topFlowers = [
  { file: 'atas1', class: 'opening-flower-atas opening-flower-atas1-kiri' },
  { file: 'atas2', class: 'opening-flower-atas opening-flower-atas2-kiri' },
  { file: 'atas1', class: 'opening-flower-atas opening-flower-atas1-kanan' },
  { file: 'atas2', class: 'opening-flower-atas opening-flower-atas2-kanan' },
]
const heroFlowers = topFlowers
const coverFlowers = [
  ...topFlowers,
  { file: 'sudutkiri', class: 'opening-flower-sudut opening-flower-sudut-kiri' },
  { file: 'bawah2', class: 'opening-flower-bawah2 opening-flower-bawah2-left' },
  { file: 'bawah', class: 'opening-flower-bawah opening-flower-bawah-left' },
  { file: 'bunga4', class: 'opening-flower-bottom' },
  { file: 'bawah', class: 'opening-flower-bawah opening-flower-bawah-right' },
  { file: 'bawah2', class: 'opening-flower-bawah2 opening-flower-bawah2-right' },
  { file: 'sudutkanan', class: 'opening-flower-sudut opening-flower-sudut-kanan' },
]

const giftOpen = ref(false)
const copied = ref('')
async function copy(value: string) {
  await navigator.clipboard.writeText(value)
  copied.value = value
  setTimeout(() => { copied.value = '' }, 2000)
}

const root = ref<HTMLElement | null>(null)
const rise = { opacity: 0, transform: 'translateY(40px)' }
useScrollTweens(root, [
  ...['0.1', '0.15', '0.2', '0.25', '0.3', '0.5'].map(delay => ({ selector: `[data-rl="${delay}"]`, from: rise, delay: () => Number(delay) * 1000 })),
  { selector: '[data-rl-corner]', from: { opacity: 0 }, duration: 1200, delay: () => 600 },
])
</script>

<style>
.tpl-rio-lukma { --font-heading: 'Playfair Display'; --font-body: 'Plus Jakarta Sans'; --font-script: 'Great Vibes'; }
.tpl-rio-lukma .rl-cover { position: fixed; inset: 0; z-index: 80; overflow-y: auto; transition: opacity .5s ease, transform .5s ease; }
.tpl-rio-lukma .rl-cover.is-leaving { opacity: 0; transform: scale(1.04); pointer-events: none; }
.tpl-rio-lukma button.cover-btn { border: 0; cursor: pointer; }
.tpl-rio-lukma .rl-arch { width: min(62vw, 36svh, 320px); aspect-ratio: 4 / 5; margin: 12px auto 0; padding: 7px; background: #f5f0e8; border-radius: 999px 999px 4px 4px; }
.tpl-rio-lukma .rl-arch img { width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
.tpl-rio-lukma .rl-center { text-align: center; }
.tpl-rio-lukma .rl-quote { position: relative; z-index: 10; display: flex; justify-content: center; padding-top: clamp(20px, 5vw, 40px); padding-bottom: 20px; }
.tpl-rio-lukma .rl-quote__wrap { width: 95%; max-width: 1500px; text-align: center; }
.tpl-rio-lukma .rl-quote__card { background: #fff; padding: clamp(20px, 3vw, 35px) clamp(20px, 5vw, 60px); display: flex; flex-direction: column; gap: 14px; align-items: center; }
.tpl-rio-lukma .rl-quote__card h3 { font-family: var(--font-heading), serif; font-size: clamp(1.5rem, 4vw, 2.2rem); margin: 0; color: var(--deep); font-weight: 400; }
.tpl-rio-lukma .rl-quote__card .section-lead { margin: 0; max-width: 100%; font-size: clamp(.95rem, 1.5vw, 1.05rem); line-height: 1.7; color: #444; }
.tpl-rio-lukma .rl-quote__source { font-weight: 600; color: var(--deep); letter-spacing: .15em; font-size: .85rem; text-transform: uppercase; }
.tpl-rio-lukma .rl-amp { font-family: var(--font-script), cursive; font-size: clamp(3.5rem, 8vw, 5rem); color: var(--gold); opacity: .8; text-shadow: 0 4px 12px rgba(0, 0, 0, .3); }
.tpl-rio-lukma .rl-person { display: flex; flex-direction: column; align-items: center; text-align: center; }
.tpl-rio-lukma .rl-person__photo { position: relative; width: min(350px, 85vw); aspect-ratio: 1; margin: -30px 0 -10px; }
.tpl-rio-lukma .rl-person__img { position: absolute; left: 21.3%; top: 13.4%; width: 57.9%; height: 73.6%; object-fit: cover; object-position: center top; border-radius: 50%; }
.tpl-rio-lukma .rl-person__frame { position: absolute; inset: 0; width: 100%; height: 100%; }
/* Judul tebal seperti aslinya (preflight Tailwind menghapus tebal bawaan heading). */
.tpl-rio-lukma :is(.section-title, .rl-gift h2, .rl-wishes h2, .rl-list h3) { font-weight: 700; }
.tpl-rio-lukma .rl-person h3 { font-family: var(--font-script), cursive; font-size: clamp(3.5rem, 8vw, 4.5rem); color: var(--accent); margin: 0 0 -10px; font-weight: 400; transform: rotate(-2deg); }
.tpl-rio-lukma .rl-person h4 { font-family: var(--font-heading), serif; font-size: clamp(1.6rem, 4vw, 2.2rem); color: var(--ink); margin: 0 0 24px; font-weight: 500; letter-spacing: 1px; }
.tpl-rio-lukma .rl-person p { color: var(--ink-soft); line-height: 1.7; font-size: clamp(.9rem, 1.5vw, 1.05rem); }
.tpl-rio-lukma .rl-person strong { color: var(--accent); font-size: clamp(.95rem, 1.6vw, 1.1rem); display: block; margin-top: 6px; font-weight: 500; }
.tpl-rio-lukma .rl-paper { position: relative; padding: clamp(40px, 8vw, 80px) 0; background: url('/images/templates/rio-lukma/background.webp') center / cover; }
.tpl-rio-lukma .rl-veil { position: absolute; inset: 0; background: rgba(253, 248, 245, .7); }
.tpl-rio-lukma .rl-paper__content { position: relative; z-index: 2; text-align: center; max-width: 850px; margin: 0 auto; }
.tpl-rio-lukma .rl-story { color: var(--ink-soft); line-height: 1.8; font-size: clamp(.95rem, 1.5vw, 1.1rem); font-style: italic; margin-top: 20px; }
.tpl-rio-lukma .rl-gift { padding: clamp(30px, 5vw, 60px); border-radius: 24px; border: 2px solid rgba(198, 163, 111, .4); background: rgba(255, 255, 255, .6); backdrop-filter: blur(10px); box-shadow: 0 10px 40px rgba(0, 0, 0, .05); }
.tpl-rio-lukma .rl-gift h2 { font-family: var(--font-heading), serif; font-size: clamp(1.8rem, 4vw, 2.8rem); color: var(--deep); margin-bottom: 20px; letter-spacing: 2px; }
.tpl-rio-lukma .rl-gift__lead { color: var(--deep); font-size: clamp(.95rem, 1.8vw, 1.15rem); line-height: 1.8; margin-bottom: 32px; font-family: var(--font-heading), serif; font-weight: 500; }
.tpl-rio-lukma .rl-gift__toggle { padding: 14px 32px; background: var(--deep); color: #fff; border: 0; border-radius: 30px; font-size: .95rem; font-weight: 600; cursor: pointer; letter-spacing: 1px; display: inline-flex; align-items: center; gap: 10px; box-shadow: 0 6px 20px rgba(198, 163, 111, .4); }
.tpl-rio-lukma .rl-gift__toggle span { display: inline-block; transition: transform .4s ease; font-size: .85rem; }
.tpl-rio-lukma .rl-gift__toggle span.is-open { transform: rotate(180deg); }
.tpl-rio-lukma .rl-gift__panel { overflow: hidden; max-height: 0; opacity: 0; transform: translateY(-20px); transition: max-height .6s cubic-bezier(.4, 0, .2, 1), opacity .5s ease, transform .5s ease; }
.tpl-rio-lukma .rl-gift__panel.is-open { max-height: 2000px; opacity: 1; transform: none; margin-top: 40px; }
.tpl-rio-lukma .rl-gift__cards { display: flex; flex-wrap: wrap; justify-content: center; gap: 24px; }
.tpl-rio-lukma .rl-bankcard, .tpl-rio-lukma .rl-parcel { position: relative; flex: 1 1 300px; max-width: 380px; min-height: 230px; border-radius: 16px; padding: clamp(12px, 3vw, 24px); box-shadow: 0 10px 30px rgba(0, 0, 0, .08); display: flex; flex-direction: column; align-items: center; justify-content: center; }
.tpl-rio-lukma .rl-bankcard { background: #1d4b7e; color: #fff; align-items: flex-start; justify-content: flex-start; text-align: left; aspect-ratio: 1.59; min-height: 0; padding: 18px 22px; }
.tpl-rio-lukma .rl-bankcard strong { align-self: flex-end; font-size: 1.15rem; text-transform: uppercase; }
.tpl-rio-lukma .rl-bankcard__chip { width: 62px; height: 52px; margin-top: 6%; border-radius: 9px; background: linear-gradient(90deg, transparent 32%, #1d4b7e 32% 38%, transparent 38% 62%, #1d4b7e 62% 68%, transparent 68%), linear-gradient(transparent 46%, #1d4b7e 46% 54%, transparent 54%), #f9b23c; }
.tpl-rio-lukma .rl-bankcard span { margin-top: auto; max-width: 100%; white-space: nowrap; font-size: clamp(.95rem, 4.4vw, 1.2rem); letter-spacing: .04em; }
.tpl-rio-lukma .rl-bankcard button { position: absolute; left: 22px; top: 16px; padding: 6px 12px; background: #9aa3af; color: #fff; border: 0; border-radius: 6px; cursor: pointer; font-size: .8rem; font-weight: 600; }
.tpl-rio-lukma .rl-parcel { background: linear-gradient(135deg, rgba(255, 255, 255, .95), rgba(245, 245, 245, .95)); color: #444; font-size: clamp(.7rem, 2.5vw, .9rem); line-height: 1.6; font-weight: 500; }
.tpl-rio-lukma .rl-parcel img { width: 32px; height: 32px; }
.tpl-rio-lukma .rl-parcel h3 { font-family: var(--font-heading), serif; font-size: 1.2rem; color: #455061; margin: 4px 0 12px; font-weight: 700; }
.tpl-rio-lukma .rl-wishes { background: var(--deep); padding: clamp(40px, 8vw, 80px) 0; }
.tpl-rio-lukma .rl-wishes__wrap { max-width: 1100px; margin: 0 auto; padding: 0 clamp(16px, 4vw, 32px); text-align: center; }
.tpl-rio-lukma .rl-wishes h2 { font-family: var(--font-heading), serif; font-size: clamp(2rem, 5vw, 3rem); color: #fff; letter-spacing: 4px; margin-bottom: 12px; }
.tpl-rio-lukma .rl-wishes__lead { color: rgba(255, 255, 255, .8); margin-bottom: 40px; font-weight: 500; }
.tpl-rio-lukma .rl-wishes__row { display: flex; gap: 24px; align-items: flex-start; flex-wrap: wrap; text-align: left; }
.tpl-rio-lukma .rl-glass { flex: 1 1 280px; min-width: 260px; background: rgba(255, 255, 255, .08); border: 1px solid rgba(255, 255, 255, .18); border-radius: 20px; padding: clamp(20px, 4vw, 32px); backdrop-filter: blur(8px); }
.tpl-rio-lukma .rl-muted { color: rgba(255, 255, 255, .5); font-size: .85rem; margin-bottom: 10px; text-align: center; }
.tpl-rio-lukma .rl-stats { display: flex; gap: 12px; margin-bottom: 24px; text-align: center; }
.tpl-rio-lukma .rl-stats div { flex: 1; border-radius: 12px; padding: 12px 8px; display: flex; flex-direction: column; font-weight: 600; font-size: .85rem; }
.tpl-rio-lukma .rl-stats strong { font-size: 1.6rem; }
.tpl-rio-lukma .rl-stats .is-yes { background: #d4edda; color: #2e7d32; }
.tpl-rio-lukma .rl-stats .is-no { background: #fce4e4; color: #c62828; }
.tpl-rio-lukma .rl-form { display: flex; flex-direction: column; gap: 12px; }
.tpl-rio-lukma .rl-form :is(input, textarea, select) { padding: 12px 14px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, .2); font: inherit; font-size: .92rem; background: rgba(255, 255, 255, .92); width: 100%; color: #222; }
.tpl-rio-lukma .rl-form button { padding: 13px; background: rgba(255, 255, 255, .15); color: #fff; border: 2px solid rgba(255, 255, 255, .4); border-radius: 10px; font-weight: 700; cursor: pointer; letter-spacing: 1px; }
.tpl-rio-lukma .rl-form .is-error { color: #ff8a80; text-align: center; }
.tpl-rio-lukma .rl-form .is-sent { color: #a5d6a7; text-align: center; }
.tpl-rio-lukma .rl-list { max-height: 500px; overflow-y: auto; }
.tpl-rio-lukma .rl-list h3 { color: #fff; font-family: var(--font-heading), serif; font-size: 1.2rem; margin-bottom: 20px; text-align: center; }
.tpl-rio-lukma .rl-wish { display: flex; gap: 12px; align-items: flex-start; padding-block: 10px 18px; border-bottom: 1px solid rgba(255, 255, 255, .1); overflow-wrap: anywhere; }
.tpl-rio-lukma .rl-wish__icon { width: 34px; height: 34px; border-radius: 50%; background: rgba(255, 255, 255, .15); border: 1.5px solid rgba(255, 255, 255, .3); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.tpl-rio-lukma .rl-wish__name { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 6px; font-size: .8rem; color: rgba(255, 255, 255, .55); font-weight: 700; }
.tpl-rio-lukma .rl-wish__name .is-hadir { color: #81c784; }
.tpl-rio-lukma .rl-wish__name .is-tidak_hadir { color: #ef9a9a; }
.tpl-rio-lukma .rl-wish__message { margin-bottom: 6px; font-size: .92rem; color: rgba(255, 255, 255, .88); line-height: 1.6; }
.tpl-rio-lukma .rl-wish__time { font-size: .78rem; color: rgba(255, 255, 255, .38); }
.tpl-rio-lukma .rl-closing { padding: clamp(60px, 10vw, 100px) 20px; text-align: center; overflow: hidden; }
.tpl-rio-lukma .rl-closing__content { position: relative; z-index: 2; max-width: 800px; margin: 0 auto; }
.tpl-rio-lukma .rl-closing__photo { width: clamp(200px, 50vw, 260px); aspect-ratio: 3 / 4; margin: 0 auto 40px; background: center / cover; border-radius: 150px 150px 0 0; border: 6px solid var(--deep); box-shadow: 0 15px 40px rgba(0, 0, 0, .15); }
.tpl-rio-lukma .rl-closing p { font-family: var(--font-body), sans-serif; color: var(--deep); font-size: clamp(.85rem, 3.5vw, 1rem); line-height: 1.6; font-weight: 500; padding: 0 20px; }
.tpl-rio-lukma .rl-closing h2 { font-family: var(--font-heading), serif; color: var(--deep); font-size: clamp(1.6rem, 5vw, 2.4rem); font-weight: 700; letter-spacing: 2px; text-transform: uppercase; }
.tpl-rio-lukma .rl-corner { position: absolute; bottom: 0; z-index: 1; width: clamp(120px, 30vw, 300px); pointer-events: none; }
.tpl-rio-lukma .rl-corner--left { left: 0; transform: scale(-1, -1); }
.tpl-rio-lukma .rl-corner--right { right: 0; transform: scaleY(-1); }
</style>
