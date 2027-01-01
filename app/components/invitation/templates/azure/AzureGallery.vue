<template>
  <div class="az-gallery">
    <div class="az-gallery__grid">
      <figure
        v-for="(item, index) in items"
        :key="`${item.src}-${index}`"
        class="az-gallery__figure"
      >
        <button
          type="button"
          class="az-gallery__button"
          :aria-label="`Buka foto ${index + 1} dari ${items.length}: ${item.alt || 'galeri undangan'}`"
          @click="openAt(index, $event)"
        >
          <img
            :src="item.src"
            :srcset="item.srcset || undefined"
            sizes="(min-width: 720px) 33vw, 50vw"
            :alt="item.alt || `Foto galeri ${index + 1}`"
            width="900"
            height="1200"
            loading="lazy"
            decoding="async"
            class="az-gallery__image"
          >
          <span class="az-gallery__zoom" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.6-3.6M11 8v6M8 11h6" />
            </svg>
          </span>
        </button>
      </figure>
    </div>

    <Teleport to="body">
      <Transition name="az-fade">
        <div
          v-if="current"
          ref="dialogRef"
          class="az-lightbox"
          :class="themeClass"
          :style="themeStyle"
          role="dialog"
          aria-modal="true"
          aria-label="Galeri foto undangan"
          @click.self="close"
          @keydown="onKeydown"
          @touchstart.passive="onTouchStart"
          @touchend.passive="onTouchEnd"
        >
          <div class="az-lightbox__bar">
            <p class="az-lightbox__counter">{{ (openIndex ?? 0) + 1 }} <span>/ {{ items.length }}</span></p>
            <button
              ref="closeRef"
              type="button"
              class="az-lightbox__close"
              aria-label="Tutup galeri"
              @click="close"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          <div class="az-lightbox__stage">
            <button
              type="button"
              class="az-lightbox__nav az-lightbox__nav--prev"
              aria-label="Foto sebelumnya"
              @click="prev"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m15 5-7 7 7 7" />
              </svg>
            </button>

            <figure class="az-lightbox__figure">
              <img
                :src="current.src"
                :alt="current.alt || `Foto galeri ${(openIndex ?? 0) + 1}`"
                class="az-lightbox__image"
              >
              <figcaption v-if="current.alt" class="az-lightbox__caption">{{ current.alt }}</figcaption>
            </figure>

            <button
              type="button"
              class="az-lightbox__nav az-lightbox__nav--next"
              aria-label="Foto berikutnya"
              @click="next"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m9 5 7 7-7 7" />
              </svg>
            </button>
          </div>

          <p class="az-lightbox__hint">Geser atau gunakan tombol panah · Esc untuk menutup</p>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import type { GalleryItem } from '~/types/invitation'
import { createBodyScrollLock } from '~/utils/scroll-lock'

const props = defineProps<{ items: GalleryItem[], themeClass?: string, themeStyle?: Record<string, string> }>()

const openIndex = ref<number | null>(null)
const dialogRef = ref<HTMLElement | null>(null)
const closeRef = ref<HTMLButtonElement | null>(null)
let lastTrigger: HTMLElement | null = null
let touchStartX = 0
let touchStartY = 0

/**
 * Kunci scroll halaman selama lightbox terbuka.
 *
 * Penting: `lockScroll()` dipanggil setiap `openIndex` berubah (termasuk saat
 * pindah foto), jadi kunci ini wajib ref-counted — kalau tidak, nilai
 * "overflow sebelumnya" tertimpa `'hidden'` dan scroll halaman terkunci
 * permanen setelah lightbox ditutup (bug yang pernah terjadi di mobile).
 */
const scrollLock = createBodyScrollLock()

const current = computed<GalleryItem | null>(() => {
  if (openIndex.value === null) {
    return null
  }

  return props.items[openIndex.value] ?? null
})

function lockScroll(): void {
  if (!import.meta.client || scrollLock.isLocked()) {
    return
  }

  scrollLock.lock()
}

function unlockScroll(): void {
  if (!import.meta.client) {
    return
  }

  scrollLock.unlock()
}

function openAt(index: number, event: MouseEvent): void {
  lastTrigger = event.currentTarget as HTMLElement
  openIndex.value = index
}

function close(): void {
  openIndex.value = null
}

function next(): void {
  if (openIndex.value === null || props.items.length === 0) {
    return
  }

  openIndex.value = (openIndex.value + 1) % props.items.length
}

function prev(): void {
  if (openIndex.value === null || props.items.length === 0) {
    return
  }

  openIndex.value = (openIndex.value - 1 + props.items.length) % props.items.length
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
    return
  }

  if (event.key === 'ArrowRight') {
    event.preventDefault()
    next()
    return
  }

  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    prev()
    return
  }

  if (event.key !== 'Tab' || !dialogRef.value) {
    return
  }

  const focusable = Array.from(
    dialogRef.value.querySelectorAll<HTMLElement>('button:not([disabled])'),
  )

  if (focusable.length === 0) {
    return
  }

  const first = focusable[0]
  const last = focusable[focusable.length - 1]

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  }
  else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}

function onTouchStart(event: TouchEvent): void {
  const touch = event.changedTouches[0]

  if (!touch) {
    return
  }

  touchStartX = touch.clientX
  touchStartY = touch.clientY
}

function onTouchEnd(event: TouchEvent): void {
  const touch = event.changedTouches[0]

  if (!touch) {
    return
  }

  const dx = touch.clientX - touchStartX
  const dy = touch.clientY - touchStartY

  if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) {
    return
  }

  if (dx < 0) {
    next()
  }
  else {
    prev()
  }
}

watch(openIndex, async (value) => {
  if (value === null) {
    unlockScroll()
    await nextTick()
    lastTrigger?.focus()
    return
  }

  lockScroll()
  await nextTick()
  closeRef.value?.focus()
})

onUnmounted(() => {
  if (import.meta.client) {
    scrollLock.release()
  }
})
</script>
