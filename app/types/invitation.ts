/**
 * Tipe data undangan — KONTEN undangan, terpisah dari DESIGN template.
 *
 * Prinsip: satu komponen TemplateXX.vue dapat dipakai berkali-kali
 * dengan data berbeda (nanti: /budi-aisyah, /andi-rani, dst.).
 * Jangan hardcode nama/tanggal/venue di dalam komponen template.
 */

export type CoupleGender = 'pria' | 'wanita'

export interface CouplePerson {
  name: string
  /** Nama panggilan untuk cover atau monogram; default memakai nama lengkap. */
  shortName?: string
  /**
   * Jenis kelamin mempelai — menentukan label "The Groom/The Bride" dan
   * sapaan "Putra/Putri dari". Boleh dikosongkan: template lalu memakai
   * urutan (person1 = pria, person2 = wanita) seperti sebelumnya.
   */
  gender?: CoupleGender
  parents: string
  fatherName?: string
  motherName?: string
  /** Handle atau URL Instagram (opsional). */
  instagram?: string
  /** Foto portrait mempelai (opsional). */
  photo?: string
}

export interface InvitationEventItem {
  title: string
  date: string
  time: string
  startTime?: string
  endTime?: string
  venue: string
  address: string
  mapsUrl?: string
}

export interface StoryItem {
  year: string
  title: string
  text: string
  photo?: string
}

export interface GalleryItem {
  src: string
  alt: string
  /**
   * Kandidat thumbnail (`srcset`), mis. `...-480.webp 480w, ...-960.webp 960w`.
   * Bila kosong, grid memakai `src` apa adanya.
   */
  srcset?: string
}

export interface GiftAccount {
  bank: string
  number: string
  name: string
}

export interface InvitationVideo {
  /** URL file video internal atau tautan http(s). */
  src: string
  title?: string
  poster?: string
  /** `upload` = file di storage, `link` = tautan eksternal (YouTube/Vimeo/dll). */
  type?: 'upload' | 'link'
}

export interface WishItem {
  name: string
  message: string
}

export interface InvitationVenue {
  name: string
  address: string
  mapsUrl: string
}

export interface InvitationData {
  /** Sapaan pembuka, mis. "Assalamu'alaikum ..." */
  greeting: string
  /** Label kecil cover, mis. "The Wedding Of" */
  invitationLabel: string
  couple: {
    person1: CouplePerson
    person2: CouplePerson
  }
  /** Visual utama cover/panel kanan (foto/placeholder). */
  coverImage: string
  /** Foto latar panel kiri opening (opsional; fallback ke coverImage). */
  leftCoverImage?: string
  /** Foto latar section hero (opsional; hanya dipakai template yang punya hero bg). */
  heroImage?: string
  /** Slide foto untuk section hero (opsional, jika tidak ada pakai coverImage). */
  heroSlides?: GalleryItem[]
  /** Foto closing/penutup (opsional). */
  closingImage?: string
  /** URL musik latar undangan (opsional, diputar loop setelah dibuka). */
  musicUrl?: string
  /** Video latar layar penuh (template Velvet Cinema). */
  backgroundVideo?: string
  /** Pilihan lagu opsional untuk template yang menyediakan pemilih musik. */
  musicTracks?: { title: string; artist?: string; src: string }[]
  /** Label tanggal tampil, mis. "Sabtu, 24 Oktober 2026" */
  dateLabel: string
  shortDateLabel: string
  /** ISO datetime untuk countdown, mis. "2026-10-24T08:00:00+07:00" */
  countdownTo: string
  venue: InvitationVenue
  events: InvitationEventItem[]
  story: StoryItem[]
  gallery: GalleryItem[]
  /** Opsi video (upload/link). Satu video aktif ditampilkan pada section video. */
  videos?: InvitationVideo[]
  /** Indeks video yang ditampilkan (default 0). */
  activeVideoIndex?: number
  gifts: GiftAccount[]
  wishes: WishItem[]
  /** Ayat/kutipan inspiratif (opsional). */
  verse?: {
    source: string
    text: string
  }
  /** Siaran langsung acara (opsional). */
  liveStream?: { url: string, label?: string }
  /** Alamat kirim hadiah fisik (opsional). */
  giftAddress?: {
    name: string
    phone: string
    address: string
  }
  /** Paragraf pembuka setelah greeting */
  opening: string[]
  /** Paragraf penutup */
  closing: string[]
}

/** Satu bab love story yang bisa diatur fotonya dari admin template. */
export interface TemplateDemoStoryItem {
  year: string
  title: string
  text: string
  photo: string
}

/** Override foto demo per template (diatur dari admin). String kosong/array kosong = pakai bawaan. */
export interface TemplateDemoPhotos {
  person1: string
  person2: string
  coverImage: string
  leftCoverImage: string
  heroImage: string
  closingImage: string
  story: TemplateDemoStoryItem[]
  gallery: string[]
}

/** Props umum semua invitation sections. */
export interface InvitationSectionProps {
  data: InvitationData
  /** Override class heading section (tipografi khas tiap template). */
  titleClass?: string
  /** Warna aksen (hex) untuk garis, badge, tombol. */
  accent?: string
  /** Varian gelap — teks/border menyesuaikan. */
  dark?: boolean
}

/** Nama komponen template — key registry. Tambah slug baru saat template baru dibuat. */
export type TemplateComponentName =
  | 'aurelia'
  | 'florena'
  | 'amalia'
  | 'rosalia'
  | 'azure-garden'
  | 'azure-garden-aria'
  | 'yusuf-anggi'
  | 'noir-gold'
  | 'ciela'
  | 'vintage-jawa'
  | 'sinema'
  | 'amber-vow'
  | 'harum-ganny'
  | 'rio-lukma'
  | 'amalia-fajar'

/**
 * Satu undangan = TEMPLATE (desain) + DATA (konten).
 * Template tidak pernah diedit per undangan — data baru cukup ditambahkan
 * sebagai entry di `data/invitations.ts` dengan key = slug URL (mis. "budi-sinta").
 * Contoh: { template: 'aurelia', data: { couple: { person1: 'Budi', ... } } }
 * dirender di URL `/budi-sinta` dengan desain Aurelia.
 */
export interface StaticInvitation {
  /** Template desain yang dipakai (key registry, bukan data). */
  template: TemplateComponentName
  /** Data/konten undangan. */
  data: InvitationData
}

/**
 * Katalog template — SATU-SATUNYA source of truth.
 * Dipakai landing catalog DAN template route.
 */
export interface CatalogTemplate {
  id: string
  slug: string
  name: string
  category: string
  description: string
  previewImage: string
  component: TemplateComponentName
  /** true = hanya portofolio/katalog, tidak bisa dipesan/dipakai ulang. */
  portfolioOnly?: boolean
  /** true = tidak ditampilkan di katalog, tetapi datanya tetap ada. */
  hidden?: boolean
  /** Link website asli untuk portofolio (opsional). */
  externalUrl?: string
}
