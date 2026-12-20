<template>
  <div
    class="az-cover"
    :class="{ 'is-leaving': leaving, 'has-photo': Boolean(data.coverImage) }"
    role="dialog"
    aria-modal="true"
    aria-labelledby="az-cover-title"
    @keydown.tab.prevent="openButton?.focus()"
  >
    <img
      v-if="data.coverImage"
      :src="data.coverImage"
      :alt="`Foto ${data.couple.person1.name} dan ${data.couple.person2.name}`"
      width="1400"
      height="2000"
      fetchpriority="high"
      class="az-cover__photo"
    >
    <div class="az-cover__wash" aria-hidden="true" />
    <div class="az-cover__grain" aria-hidden="true" />

    <div class="az-floral-layer az-cover__florals">
      <FloralDecoration
        class="az-floral--cover-tl"
        name="corner-top-left"
        :width="132"
        :width-tablet="178"
        :width-desktop="214"
        :rotate="-4"
        origin="top left"
        :opacity="0.42"
        loading="eager"
        fetchpriority="high"
        :z-index="1"
        on-dark
      />
      <FloralDecoration
        class="az-floral--cover-br"
        name="spray-pale-blooms"
        :width="150"
        :width-tablet="'clamp(96px, 50vw - 300px, 196px)'"
        :width-desktop="'clamp(150px, 50vw - 300px, 238px)'"
        :rotate="7"
        origin="bottom right"
        :opacity="0.38"
        flip
        loading="eager"
        fetchpriority="high"
        :z-index="1"
        on-dark
      />
    </div>

    <div class="az-cover__inner">
      <div class="az-cover__guest az-cover__reveal" style="--az-delay: 80ms">
        <span>Kepada</span>
        <strong>{{ guestName }}</strong>
      </div>

      <div class="az-cover__frame az-cover__reveal" style="--az-delay: 180ms">
        <p class="az-cover__kicker">{{ data.invitationLabel || 'The Wedding Of' }}</p>

        <div class="az-cover__monogram" aria-hidden="true">
          <span>{{ view.couple.initials }}</span>
        </div>

        <h1 id="az-cover-title" class="az-cover__names">
          <span>{{ data.couple.person1.name }}</span>
          <em>&amp;</em>
          <span>{{ data.couple.person2.name }}</span>
        </h1>

        <div class="az-cover__rule" aria-hidden="true">
          <span />
          <i>✦</i>
          <span />
        </div>

        <p class="az-cover__date">{{ data.dateLabel }}</p>
        <p v-if="data.venue.name" class="az-cover__venue">{{ data.venue.name }}</p>

        <button
          ref="openButton"
          type="button"
          class="az-cover__button"
          @click="emit('open')"
        >
          <span>Buka Undangan</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5 12h14m-5-5 5 5-5 5" />
          </svg>
        </button>
      </div>

      <p class="az-cover__note az-cover__reveal" style="--az-delay: 320ms">
        Mohon doa restu untuk hari bahagia kami
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { InvitationData } from '~/types/invitation'
import type { AzureGardenViewModel } from '~/utils/azure-garden'
import FloralDecoration from './FloralDecoration.vue'

defineProps<{
  data: InvitationData
  view: AzureGardenViewModel
  guestName: string
  leaving?: boolean
}>()

const emit = defineEmits<{ open: [] }>()

const openButton = ref<HTMLButtonElement | null>(null)

onMounted(() => {
  // Fokus awal pada tombol utama cover agar pengguna keyboard/screen reader
  // langsung tahu interaksi pertama yang tersedia.
  openButton.value?.focus({ preventScroll: true })
})
</script>
