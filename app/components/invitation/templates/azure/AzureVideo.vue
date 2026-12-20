<template>
  <div class="az-video">
    <div class="az-video__frame">
      <div v-if="loading && !error" class="az-video__loading" aria-live="polite">
        <span class="az-video__spinner" aria-hidden="true" />
        <span>Menyiapkan video…</span>
      </div>

      <div v-if="error" class="az-video__error" role="alert">
        <p>Video belum dapat diputar di perangkat ini.</p>
        <a :href="video.src" target="_blank" rel="noopener noreferrer">Buka video di tab baru</a>
      </div>

      <iframe
        v-if="video.embedUrl && !error"
        :src="video.embedUrl"
        :title="video.title || 'Video undangan'"
        class="az-video__media"
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowfullscreen
        @load="loading = false"
      />

      <video
        v-else-if="!error"
        :src="video.src"
        :poster="video.poster || undefined"
        controls
        playsinline
        preload="metadata"
        class="az-video__media"
        @loadedmetadata="loading = false"
        @canplay="loading = false"
        @error="error = true"
      >
        Browser Anda tidak mendukung pemutaran video.
      </video>
    </div>

    <div v-if="video.title || !video.embedUrl" class="az-video__meta">
      <p v-if="video.title" class="az-video__title">{{ video.title }}</p>
      <a
        v-if="!video.embedUrl"
        :href="video.src"
        target="_blank"
        rel="noopener noreferrer"
        class="az-video__link"
      >
        Buka video di tab baru
      </a>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AzureGardenVideo } from '~/utils/azure-garden'

const props = defineProps<{ video: AzureGardenVideo }>()

const loading = ref(!props.video.poster)
const error = ref(false)
let timeout: ReturnType<typeof setTimeout> | null = null

// Embed pihak ketiga bisa gagal memicu `load` (CSP/jaringan). Jangan biarkan
// overlay "Menyiapkan video…" menutupi konten selamanya.
onMounted(() => {
  if (!props.video.embedUrl) {
    return
  }

  timeout = setTimeout(() => {
    loading.value = false
  }, 6000)
})

onBeforeUnmount(() => {
  if (timeout) {
    clearTimeout(timeout)
  }
})
</script>
