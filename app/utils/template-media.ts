import type { TemplateComponentName } from '~/types/invitation'

/**
 * Kapabilitas media per template.
 *
 * Tiap template punya kebutuhan foto yang berbeda. Admin hanya boleh
 * menampilkan field media yang benar-benar dirender template tersebut agar
 * tidak ada pengaturan yang tidak berefek (mis. foto hero pada template tanpa
 * hero background).
 */
export interface TemplateMediaCapabilities {
  /** Foto latar panel kiri opening (hanya template layout split berpanel foto). */
  leftCoverImage: boolean
  /** Template punya background foto pada section hero yang bisa diganti. */
  heroBackground: boolean
  /** Template menampilkan foto penutup (closing). */
  closingImage: boolean
  /** Template merender foto pada tiap item love story. */
  storyPhotos: boolean
  /** Template menampilkan galeri foto. */
  gallery: boolean
  /** Template memakai video sebagai latar layar penuh. */
  backgroundVideo?: boolean
}

const DEFAULT_CAPABILITIES: TemplateMediaCapabilities = {
  leftCoverImage: false,
  heroBackground: false,
  closingImage: true,
  storyPhotos: true,
  gallery: true,
}

/**
 * Peta kapabilitas berdasarkan `component` template (key registry).
 * Template baru wajib menambahkan entri di sini agar field medianya muncul.
 */
const CAPABILITIES: Record<TemplateComponentName, TemplateMediaCapabilities> = {
  // Aurelia: hero slideshow (heroSlides), story timeline, galeri, closing.
  aurelia: { leftCoverImage: false, heroBackground: true, closingImage: true, storyPhotos: true, gallery: true },
  // Florena: hero slideshow, story editorial, galeri masonry, closing.
  florena: { leftCoverImage: false, heroBackground: true, closingImage: true, storyPhotos: true, gallery: true },
  // Rosalia: hero kartu, story timeline, galeri editorial, closing.
  rosalia: { leftCoverImage: false, heroBackground: true, closingImage: true, storyPhotos: true, gallery: true },
  // Amalia: hero ilustrasi statis, closing ilustrasi, story & galeri.
  amalia: { leftCoverImage: false, heroBackground: false, closingImage: true, storyPhotos: true, gallery: true },
  // Azure Garden: opening teks + ornamen (tanpa hero bg foto), story foto, galeri, closing.
  'azure-garden': { leftCoverImage: false, heroBackground: false, closingImage: true, storyPhotos: true, gallery: true },
  'azure-garden-aria': { leftCoverImage: false, heroBackground: false, closingImage: true, storyPhotos: true, gallery: true },
  // Yusuf & Anggi: panel kiri opening memakai foto (leftCoverImage) dan hero
  // memakai foto latar (heroImage, fallback coverImage).
  'yusuf-anggi': { leftCoverImage: true, heroBackground: true, closingImage: true, storyPhotos: true, gallery: true },
  // Noir Gold: cover + band foto (heroSlides), story foto, galeri, closing.
  'noir-gold': { leftCoverImage: false, heroBackground: true, closingImage: true, storyPhotos: true, gallery: true },
  // Ciela: hero foto (heroSlides), story foto, galeri, closing.
  ciela: { leftCoverImage: false, heroBackground: true, closingImage: true, storyPhotos: true, gallery: true },
  // Vintage Jawa: foto ayat (heroImage), story, galeri, panel kiri, closing.
  'vintage-jawa': { leftCoverImage: true, heroBackground: true, closingImage: true, storyPhotos: true, gallery: true },
  // Sinema: video latar (poster heroImage), story, galeri, panel kiri; tanpa foto penutup.
  sinema: { leftCoverImage: true, heroBackground: true, closingImage: false, storyPhotos: true, gallery: true, backgroundVideo: true },
  // Amber Vow: hero video (bisa diganti), tanpa foto hero.
  'amber-vow': { leftCoverImage: true, heroBackground: false, closingImage: true, storyPhotos: true, gallery: true, backgroundVideo: true },
  // Harum & Ganny: sampul, slide hero dari galeri, latar ayat (heroImage), closing.
  'harum-ganny': { leftCoverImage: false, heroBackground: true, closingImage: true, storyPhotos: false, gallery: true },
  // Riyo & Lukma: hero memakai video bawaan, tanpa galeri; cerita berupa teks.
  'rio-lukma': { leftCoverImage: false, heroBackground: false, closingImage: true, storyPhotos: false, gallery: false },
  // Amalia & Fajar: foto cutout pada hero (cover) dan penutup, tanpa galeri/cerita.
  'amalia-fajar': { leftCoverImage: false, heroBackground: false, closingImage: true, storyPhotos: false, gallery: false },
}

export function getTemplateMediaCapabilities(component?: string | null): TemplateMediaCapabilities {
  if (!component) {
    return { ...DEFAULT_CAPABILITIES }
  }

  const key = component.trim().toLowerCase() as TemplateComponentName
  return { ...(CAPABILITIES[key] ?? DEFAULT_CAPABILITIES) }
}
