<template>
  <section v-if="activeVideo" aria-label="Video undangan" class="px-6 py-14 sm:py-16">
    <div class="landscape:grid landscape:grid-cols-[240px_1fr] landscape:items-start landscape:gap-10">
      <div class="mb-8 landscape:mb-0 landscape:sticky landscape:top-24 landscape:self-start">
        <h2
          v-if="title"
          :class="[titleClass ?? 'font-serif text-4xl font-medium sm:text-5xl', 'landscape:[writing-mode:vertical-rl]']"
        >
          {{ title }}
        </h2>
        <div
          class="mt-4 h-px w-12 landscape:mt-6 landscape:h-20 landscape:w-px"
          :style="{ background: accent }"
          aria-hidden="true"
        />
      </div>

      <div class="min-w-0">
        <div class="mx-auto max-w-2xl overflow-hidden rounded-2xl bg-stone-950 shadow-xl ring-1 ring-black/10">
          <div class="aspect-video w-full">
            <iframe
              v-if="embedUrl"
              :src="embedUrl"
              :title="activeVideo.title || 'Video undangan'"
              class="h-full w-full"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowfullscreen
            />
            <video
              v-else
              :src="activeVideo.src"
              :poster="activeVideo.poster"
              controls
              playsinline
              preload="metadata"
              class="h-full w-full bg-black object-contain"
            >
              Browser Anda tidak mendukung pemutaran video.
            </video>
          </div>
        </div>

        <p
          v-if="activeVideo.title"
          class="mx-auto mt-4 max-w-2xl text-center font-serif text-xl italic"
          :class="dark ? 'text-stone-200' : 'text-stone-600'"
        >
          {{ activeVideo.title }}
        </p>

        <div v-if="videos.length > 1" class="mx-auto mt-5 flex max-w-2xl flex-wrap justify-center gap-2">
          <button
            v-for="(video, index) in videos"
            :key="video.src + index"
            type="button"
            class="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition"
            :class="index === selected
              ? 'border-transparent text-white shadow-sm'
              : (dark ? 'border-stone-700 text-stone-300 hover:border-stone-500' : 'border-stone-300 text-stone-600 hover:border-stone-400')"
            :style="index === selected ? { background: accent } : undefined"
            :aria-pressed="index === selected"
            @click="selected = index"
          >
            {{ video.title || `Video ${index + 1}` }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { InvitationSectionProps, InvitationVideo } from '~/types/invitation'

const props = withDefaults(
  defineProps<InvitationSectionProps & { title?: string }>(),
  {
    accent: '#A4834F',
    dark: false,
    title: 'Video',
  },
)

const selected = ref(Math.max(0, Number(props.data.activeVideoIndex) || 0))

const videos = computed<InvitationVideo[]>(() => props.data.videos ?? [])

const activeVideo = computed<InvitationVideo | undefined>(
  () => videos.value[selected.value] ?? videos.value[0],
)

/**
 * Tautan YouTube/Vimeo perlu diubah menjadi URL embed. URL file langsung
 * (mp4/webm) atau path media internal tetap dirender lewat elemen <video>.
 */
const embedUrl = computed(() => {
  const src = activeVideo.value?.src

  if (!src) {
    return null
  }

  let url: URL

  try {
    url = new URL(src)
  }
  catch {
    return null
  }

  if (!/^https?:$/.test(url.protocol)) {
    return null
  }

  const host = url.hostname.replace(/^www\./, '')

  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0]
    return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null
  }

  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
    const id = url.searchParams.get('v') ?? url.pathname.match(/\/(?:embed|shorts)\/([^/?#]+)/)?.[1]
    return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null
  }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = url.pathname.split('/').filter(segment => /^\d+$/.test(segment))[0]
    return id ? `https://player.vimeo.com/video/${id}` : null
  }

  return null
})
</script>
