<template>
  <section id="cara-pesan" aria-labelledby="cara-pesan-heading" class="scroll-mt-20 bg-white">
    <div class="mx-auto grid max-w-7xl gap-8 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_1.25fr] lg:gap-20 lg:py-28">
      <div>
        <UiSectionHeading
          id="cara-pesan-heading"
          align="left"
          title="Dari Pilih Template hingga Siap Dibagikan"
          subtitle="Tiga langkah sederhana, tanpa aplikasi tambahan."
        />
        <NuxtLink
          to="/katalog"
          class="mt-8 hidden min-h-12 items-center rounded-full bg-brand px-7 text-[15px] font-bold text-white transition hover:bg-brand-deep lg:inline-flex"
        >
          Mulai pilih template
        </NuxtLink>
      </div>

      <ol class="divide-y divide-stone-200 border-y border-stone-200">
        <li v-for="(s, i) in steps" :key="s.title" v-reveal class="grid grid-cols-[3rem_1fr] gap-x-3 py-5 sm:grid-cols-[5.5rem_1fr] sm:py-8">
          <span class="font-serif text-[40px] font-semibold italic leading-none text-brand sm:text-7xl" aria-hidden="true">{{ i + 1 }}</span>
          <div>
            <h3 class="text-lg font-bold text-stone-950 sm:text-xl">{{ s.title }}</h3>
            <p class="mt-1.5 max-w-lg text-[15px] leading-relaxed text-stone-600 sm:text-base">{{ s.text }}</p>
          </div>
        </li>
      </ol>
    </div>
  </section>
</template>

<script setup lang="ts">
const steps = [
  {
    title: 'Pilih Template',
    text: 'Jelajahi katalog dan pilih gaya yang paling sesuai dengan momen spesialmu.',
  },
  {
    title: 'Kirim Data',
    text: 'Berikan nama, jadwal acara, foto, dan lokasi via WhatsApp. Kami yang merapikan semuanya.',
  },
  {
    title: 'Siap Dibagikan',
    text: 'Terima tautan personal dalam 1–2 hari, lalu sebarkan ke keluarga dan sahabat.',
  },
]
</script>
