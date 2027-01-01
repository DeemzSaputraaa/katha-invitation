<template>
  <section id="paket" aria-labelledby="paket-heading" class="scroll-mt-20 bg-leaf-soft">
    <div class="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20 lg:py-28">
      <UiSectionHeading
        id="paket-heading"
        title="Pilih Paket Sesuai Acaramu"
        subtitle="Semua paket sudah termasuk RSVP, peta lokasi, dan musik."
      />

      <!-- HP: satu paket tampil penuh, dipilih lewat tombol ini. -->
      <div class="mx-auto mt-8 grid max-w-md grid-cols-3 rounded-full bg-white p-1 md:hidden" role="group" aria-label="Pilih paket">
        <button
          v-for="plan in pricingPlans"
          :key="plan.id"
          type="button"
          :aria-pressed="activePlan === plan.id ? 'true' : 'false'"
          class="min-h-11 rounded-full text-sm font-bold transition-colors"
          :class="activePlan === plan.id ? 'bg-leaf-deep text-white' : 'text-stone-700'"
          @click="activePlan = plan.id"
        >
          {{ plan.name }}
        </button>
      </div>

      <div v-reveal class="mt-4 grid gap-4 md:mt-12 md:grid-cols-3 lg:gap-6">
        <article
          v-for="plan in pricingPlans"
          :key="plan.id"
          :class="[
            'mx-auto w-full max-w-md flex-col rounded-2xl border p-6 md:flex md:max-w-none md:p-5 lg:p-8',
            activePlan === plan.id ? 'flex' : 'hidden',
            plan.highlighted
              ? 'border-transparent bg-gradient-to-b from-[#0E4438] to-[#09332C] text-white shadow-xl shadow-leaf/30'
              : 'border-stone-200 bg-white hover:border-brand/30',
          ]"
        >
          <div class="flex items-center justify-between gap-2">
            <h3
              :class="[
                'font-serif text-2xl font-semibold md:text-xl lg:text-2xl',
                plan.highlighted ? 'text-[#F7DFBA]' : 'text-stone-950',
              ]"
            >
              {{ plan.name }}
            </h3>
            <span
              v-if="plan.highlighted"
              class="rounded-full bg-[#F0531C] px-3 py-1 text-xs font-bold text-white shadow-md md:px-2 lg:px-3"
            >
              Populer
            </span>
          </div>
          <p :class="['mt-4 text-[15px] leading-relaxed', plan.highlighted ? 'text-stone-200' : 'text-stone-600']">
            {{ plan.description }}
          </p>
          <ul class="mt-6 flex-1 space-y-3 text-[15px]">
            <li
              v-for="feat in plan.features"
              :key="feat"
              class="flex items-start gap-2.5"
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 17 17"
                fill="none"
                aria-hidden="true"
                class="mt-0.5 shrink-0"
              >
                <path
                  d="M3.5 8.8l3.2 3.2 6.8-7.5"
                  :stroke="plan.highlighted ? '#F7DFBA' : '#C9480F'"
                  stroke-width="1.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
              <span :class="plan.highlighted ? 'text-stone-100' : 'text-stone-700'">{{ feat }}</span>
            </li>
          </ul>
          <a
            :href="planLinks[plan.id]"
            target="_blank"
            rel="noopener"
            :class="[
              'mt-8 inline-flex items-center justify-center rounded-full px-6 py-3.5 text-[15px] font-bold transition',
              plan.highlighted
                ? 'bg-white text-brand-ink shadow-lg hover:bg-brand-soft'
                : 'bg-brand text-white shadow-md shadow-brand/25 hover:bg-brand-deep',
            ]"
          >
            {{ plan.cta }}
          </a>
        </article>
      </div>

      <p class="mx-auto mt-6 lg:mt-8 max-w-xl text-center text-sm leading-relaxed text-stone-700">
        Butuh sesuatu yang berbeda? Paket dapat disesuaikan dengan kebutuhan acaramu,
        <a :href="waGeneral" target="_blank" rel="noopener" class="font-bold text-brand-deep underline decoration-brand/40 decoration-2 underline-offset-4 hover:decoration-brand">tanya dulu, gratis.</a>
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { pricingPlans } from '~/data/pricing'
import { useWhatsApp } from '~/composables/useWhatsApp'

const { planInterest, general } = useWhatsApp()

/** Paket yang tampil di HP; mulai md ketiganya berdampingan. */
const activePlan = ref(pricingPlans.find(plan => plan.highlighted)?.id ?? 'basic')

const planLinks = computed<Record<string, string>>(() => ({
  basic: planInterest('Basic'),
  premium: planInterest('Premium'),
  custom: planInterest('Custom'),
}))

const waGeneral = general('Halo Katha, saya ingin bertanya tentang paket undangan digital.')
</script>
