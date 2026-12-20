<template>
  <span
    class="az-floral"
    :class="[
      flip ? 'az-floral--flip' : '',
      onDark ? 'az-floral--on-dark' : '',
      hideBelow === 'none' ? '' : `az-floral--hide-${hideBelow}`,
    ]"
    :style="style"
    aria-hidden="true"
  >
    <img
      :src="asset.src"
      :width="asset.width"
      :height="asset.height"
      alt=""
      :loading="loading"
      :fetchpriority="fetchpriority"
      decoding="async"
      draggable="false"
    >
  </span>
</template>

<script setup lang="ts">
import { azureFlorals, type AzureFloralName } from '~/data/azure-florals'

/**
 * Satu ornamen floral dekoratif Azure Garden.
 *
 * Wrapper `.az-floral-layer` di section induk yang mengatur clipping dan
 * `pointer-events`, jadi komponen ini cukup menempatkan satu aset.
 * Semua nilai posisi/rotasi datang dari class placement di azure-garden.css,
 * sedangkan ukuran & rotasi bisa dioverride lewat props agar komposisi tiap
 * section tetap terbaca di satu tempat.
 */
const props = withDefaults(defineProps<{
  /** Key aset di manifest `azureFlorals`. */
  name: AzureFloralName
  /** Lebar dasar (mobile). Angka = px, string dipakai apa adanya. */
  width?: string | number
  /** Lebar mulai breakpoint 720px. */
  widthTablet?: string | number
  /** Lebar mulai breakpoint 900px. */
  widthDesktop?: string | number
  /** Rotasi dalam derajat. */
  rotate?: number
  /** Titik tumpu rotasi. */
  origin?: string
  /** Opasitas ornamen (0–1). */
  opacity?: number
  /** z-index di dalam layer. */
  zIndex?: number
  /** Cermin horizontal; berguna untuk memindah arah lengkung corner. */
  flip?: boolean
  /** Naikkan kecerahan untuk ornamen di atas latar navy. */
  onDark?: boolean
  /** Sembunyikan di bawah breakpoint tertentu. */
  hideBelow?: 'none' | 'mobile' | 'tablet'
  loading?: 'lazy' | 'eager'
  fetchpriority?: 'high' | 'low' | 'auto'
}>(), {
  width: undefined,
  widthTablet: undefined,
  widthDesktop: undefined,
  rotate: 0,
  origin: 'center',
  opacity: 0.5,
  zIndex: 0,
  flip: false,
  onDark: false,
  hideBelow: 'none',
  loading: 'lazy',
  fetchpriority: 'auto',
})

const asset = computed(() => azureFlorals[props.name])

/** Angka dianggap px; string dipakai apa adanya (mis. "clamp(...)"). */
function toLength(value: string | number | undefined): string | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined
  }

  return typeof value === 'number' ? `${value}px` : value
}

const style = computed(() => ({
  '--az-floral-w': toLength(props.width),
  '--az-floral-w-md': toLength(props.widthTablet),
  '--az-floral-w-lg': toLength(props.widthDesktop),
  '--az-floral-rotate': `${props.rotate}deg`,
  '--az-floral-origin': props.origin,
  '--az-floral-alpha': String(props.opacity),
  '--az-floral-z': String(props.zIndex),
}))
</script>
