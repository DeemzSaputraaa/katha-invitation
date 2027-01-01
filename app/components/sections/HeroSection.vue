<template>
  <section id="atas" aria-labelledby="hero-heading" class="relative overflow-hidden bg-cream">
    <div class="mx-auto grid max-w-7xl items-center gap-10 px-5 pt-28 sm:px-8 lg:min-h-[min(100svh,860px)] lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:pb-16">
      <div class="text-center lg:text-left">
        <h1
          id="hero-heading"
          class="text-balance font-serif text-[42px] font-semibold leading-[1.05] tracking-tight text-stone-950 sm:text-6xl lg:text-[68px] xl:text-[76px]"
        >
          Undangan Digital yang
          <em class="italic text-brand">Berkesan</em>
        </h1>
        <p class="mx-auto mt-5 max-w-md text-pretty text-base leading-relaxed text-stone-700 sm:text-[17px] lg:mx-0">
          Rayakan momen spesial dengan undangan digital yang elegan,
          personal, dan mudah dibagikan. Cukup kirim satu tautan.
        </p>
        <div class="mt-7 flex justify-center gap-3 lg:justify-start">
          <NuxtLink
            to="/katalog"
            class="inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-8 text-[15px] font-bold text-white transition hover:bg-brand-deep"
          >
            Lihat Template
          </NuxtLink>
          <a
            :href="waGeneral"
            target="_blank"
            rel="noopener"
            class="hidden min-h-12 items-center justify-center rounded-full border border-stone-950/25 px-7 text-[15px] font-bold text-stone-900 transition hover:border-stone-950 sm:inline-flex"
          >
            Tanya via WhatsApp
          </a>
        </div>
      </div>

      <!-- Tiga template asli. Di HP & tablet bagian bawahnya terpotong tepi hero. -->
      <div class="relative mx-auto h-[min(76vw,300px)] w-full max-w-[400px] sm:h-[460px] sm:max-w-[560px] lg:h-auto lg:max-w-none lg:py-6">
        <UiPhoneFrame name="amber-vow" eager class="hero-phone hero-phone--left absolute left-0 top-[12%] w-[38%]" />
        <UiPhoneFrame name="onyx-imperial" eager class="hero-phone hero-phone--right absolute right-0 top-[12%] w-[38%]" />
        <UiPhoneFrame name="emerald-vow" eager alt="Contoh undangan template Emerald Vow di layar HP" class="hero-phone relative mx-auto w-[47%]" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useWhatsApp } from '~/composables/useWhatsApp'

const waGeneral = useWhatsApp().general()
</script>

<style scoped>
.hero-phone {
  --tilt: 0deg;
  rotate: var(--tilt);
  animation: hero-phone-in 900ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
.hero-phone--left { --tilt: -7deg; animation-delay: 140ms; }
.hero-phone--right { --tilt: 7deg; animation-delay: 140ms; }

/* Kedua HP samping membuka seperti kipas dari belakang HP tengah. */
@keyframes hero-phone-in {
  from { translate: 0 60px; rotate: 0deg; }
}

@media (prefers-reduced-motion: reduce) {
  .hero-phone { animation: none; }
}
</style>
