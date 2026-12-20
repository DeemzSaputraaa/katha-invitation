/**
 * Manifest ornamen floral Azure Garden.
 *
 * Aset sumber berada di `public/templates/bunga-biru/` (library bersama, sudah
 * dirapikan namanya). Untuk template ini dipakai salinan yang sudah di-trim
 * (kanvas 1080x1080 transparan dipotong) dan di-resize ke ±2x ukuran tampil
 * terbesar, supaya tidak ada byte terbuang.
 *
 * `width`/`height` adalah dimensi intrinsik file — dipakai untuk mencegah CLS.
 */
export interface AzureFloralAsset {
  src: string
  width: number
  height: number
}

export const azureFlorals = {
  'corner-top-left': {
    src: '/images/templates/azure-garden/florals/floral-corner-top-left.webp',
    width: 660,
    height: 574,
  },
  'spray-pale-blooms': {
    src: '/images/templates/azure-garden/florals/floral-spray-pale-blooms.webp',
    width: 505,
    height: 580,
  },
  'garland-horizontal': {
    src: '/images/templates/azure-garden/florals/floral-garland-horizontal.webp',
    width: 900,
    height: 244,
  },
  'stem-delphinium': {
    src: '/images/templates/azure-garden/florals/floral-stem-delphinium.webp',
    width: 300,
    height: 780,
  },
  'arc-eucalyptus': {
    src: '/images/templates/azure-garden/florals/floral-arc-eucalyptus.webp',
    width: 549,
    height: 580,
  },
  'spray-periwinkle': {
    src: '/images/templates/azure-garden/florals/floral-spray-periwinkle.webp',
    width: 370,
    height: 480,
  },
  'stem-blue-bells': {
    src: '/images/templates/azure-garden/florals/floral-stem-blue-bells.webp',
    width: 166,
    height: 400,
  },
  'stem-pale-bloom': {
    src: '/images/templates/azure-garden/florals/floral-stem-pale-bloom.webp',
    width: 282,
    height: 440,
  },
} as const satisfies Record<string, AzureFloralAsset>

export type AzureFloralName = keyof typeof azureFlorals
