<template>
  <section id="fitur" aria-labelledby="fitur-heading" class="scroll-mt-20 bg-paper-deep">
    <div class="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20 lg:py-28">
      <UiSectionHeading
        id="fitur-heading"
        title="Apa saja yang ada di dalamnya?"
        subtitle="Setiap undangan dilengkapi fitur interaktif yang membuat momenmu makin berkesan."
      />

      <!-- Contoh isi tiap fitur hanya ilustrasi (aria-hidden); judul & teksnya yang dibaca. -->
      <ul v-reveal class="mt-8 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-4 lg:grid-cols-4">
        <li class="relative col-span-2 min-h-60 overflow-hidden rounded-2xl sm:min-h-80 lg:row-span-2">
          <img src="/images/gallery/berdua5.jpg" alt="" loading="lazy" decoding="async" class="absolute inset-0 h-full w-full object-cover object-[center_30%]">
          <div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-5 pt-20 text-white sm:p-7 sm:pt-24">
            <h3 class="font-serif text-2xl font-semibold">Galeri Foto</h3>
            <p class="mt-1 text-sm text-white/85 sm:text-[15px]">Abadikan dan tampilkan momen terbaik kalian.</p>
          </div>
        </li>

        <li class="col-span-2 flex flex-col items-center justify-center rounded-2xl bg-leaf-deep p-5 text-center text-white sm:p-7">
          <h3 class="font-serif text-xl font-semibold">Hitung Mundur</h3>
          <div class="mt-4 flex gap-6 sm:gap-10" aria-hidden="true">
            <div v-for="unit in countdown" :key="unit.label">
              <p class="text-[32px] font-bold leading-none tabular-nums text-gold sm:text-5xl">{{ unit.value }}</p>
              <p class="mt-1.5 text-[13px] text-white/75">{{ unit.label }}</p>
            </div>
          </div>
        </li>

        <li class="rounded-2xl bg-brand-soft p-4 sm:p-6">
          <h3 class="font-serif text-lg font-semibold leading-snug text-stone-950 sm:text-xl">RSVP &amp; Ucapan</h3>
          <p class="mt-1.5 text-sm leading-relaxed text-stone-700">Tamu konfirmasi hadir dan kirim doa.</p>
          <p class="mt-4 inline-flex items-center whitespace-nowrap rounded-full bg-brand px-3 py-1.5 text-xs sm:text-[13px] font-bold text-white" aria-hidden="true">Ya, saya hadir</p>
        </li>

        <li class="flex flex-col overflow-hidden rounded-2xl bg-leaf-soft p-4 sm:p-6">
          <h3 class="font-serif text-lg font-semibold leading-snug text-stone-950 sm:text-xl">Google Maps</h3>
          <p class="mt-1.5 text-sm leading-relaxed text-stone-700">Lokasi acara mudah ditemukan.</p>
          <svg viewBox="0 0 200 70" class="-mx-4 -mb-4 mt-auto w-[calc(100%+2rem)] max-w-none pt-2 sm:-mx-6 sm:-mb-6 sm:w-[calc(100%+3rem)]" fill="none" aria-hidden="true">
            <path d="M-5 52C40 30 70 66 110 44S170 18 210 30M60 75 84 20M150 75 138 10" stroke="#2E4B3C" stroke-opacity=".22" stroke-width="5" />
            <path d="M112 47s13-11 13-20a13 13 0 1 0-26 0c0 9 13 20 13 20Z" fill="#C9480F" />
            <circle cx="112" cy="27" r="4.5" fill="#fff" />
          </svg>
        </li>

        <li class="rounded-2xl border border-stone-200 bg-white p-4 sm:p-6 lg:col-span-2">
          <h3 class="font-serif text-lg font-semibold leading-snug text-stone-950 sm:text-xl">Love Story</h3>
          <p class="mt-1.5 text-sm leading-relaxed text-stone-700">Ceritakan perjalanan kalian hingga hari bahagia.</p>
          <ol class="mt-6 hidden grid-cols-3 lg:grid" aria-hidden="true">
            <li v-for="item in story" :key="item" class="relative border-t-2 border-gold pt-3 text-sm font-medium text-stone-700 before:absolute before:-top-[7px] before:left-0 before:h-3 before:w-3 before:rounded-full before:bg-brand">
              {{ item }}
            </li>
          </ol>
        </li>

        <li class="rounded-2xl bg-gold-soft p-4 sm:p-6 lg:col-span-2">
          <h3 class="font-serif text-lg font-semibold leading-snug text-stone-950 sm:text-xl">Amplop Digital</h3>
          <p class="mt-1.5 text-sm leading-relaxed text-stone-700">Tamu bisa kirim hadiah tanpa repot.</p>
          <div class="mt-5 hidden max-w-sm items-center justify-between rounded-xl bg-white px-4 py-3 text-sm lg:flex" aria-hidden="true">
            <span class="font-semibold tabular-nums text-stone-900">BCA 123 456 7890</span>
            <span class="font-bold text-brand-ink">Salin</span>
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
const countdown = [
  { value: '128', label: 'Hari' },
  { value: '06', label: 'Jam' },
  { value: '42', label: 'Menit' },
  { value: '15', label: 'Detik' },
]
const story = ['Pertama bertemu', 'Lamaran', 'Hari bahagia']
</script>
