<template>
  <div class="az-aria-panel" :style="panelStyle">
    <div v-if="florals" class="az-aria-panel__florals" aria-hidden="true">
      <FloralDecoration
        class="az-aria-panel__floral az-aria-panel__floral--tl"
        name="corner-top-left"
        :width="124"
        :width-tablet="164"
        :width-desktop="206"
        :rotate="-4"
        origin="top left"
        :opacity="0.3"
        on-dark
      />
      <FloralDecoration
        class="az-aria-panel__floral az-aria-panel__floral--br"
        name="stem-delphinium"
        :width="82"
        :width-tablet="108"
        :width-desktop="132"
        :rotate="8"
        origin="bottom right"
        :opacity="0.26"
        flip
        on-dark
      />
    </div>

    <div class="az-aria-panel__inner">
      <p class="az-aria-panel__label">{{ data.invitationLabel || 'The Wedding Of' }}</p>

      <div v-if="showMonogram" class="az-aria-panel__monogram" aria-hidden="true">
        {{ view.couple.initials }}
      </div>

      <p class="az-aria-panel__names">
        <span>{{ data.couple.person1.name }}</span>
        <em>&amp;</em>
        <span>{{ data.couple.person2.name }}</span>
      </p>

      <div class="az-aria-panel__rule" aria-hidden="true">
        <span />
        <i>✦</i>
        <span />
      </div>

      <p class="az-aria-panel__date">{{ data.dateLabel }}</p>
      <p v-if="data.venue.name" class="az-aria-panel__venue">{{ data.venue.name }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { InvitationData } from '~/types/invitation'
import type { AzureGardenViewModel } from '~/utils/azure-garden'
import FloralDecoration from './FloralDecoration.vue'

const props = withDefaults(defineProps<{
  data: InvitationData
  view: AzureGardenViewModel
  /** Tampilkan ornamen bunga di panel (default true). */
  florals?: boolean
  /** Tampilkan monogram inisial mempelai (default true). */
  showMonogram?: boolean
  /** Foto latar panel kiri (opsional). */
  backgroundImage?: string
}>(), {
  florals: true,
  showMonogram: true,
  backgroundImage: '',
})

const panelStyle = computed<Record<string, string> | undefined>(() => {
  const image = props.backgroundImage?.trim()

  if (!image) {
    return undefined
  }

  const safeImage = image.replace(/["\\]/g, '\\$&')
  return { '--ya-panel-image': `url("${safeImage}")` }
})
</script>
