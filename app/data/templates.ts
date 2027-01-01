import type { CatalogTemplate, TemplateComponentName } from '~/types/invitation'

/**
 * Katalog template — SATU-SATUNYA source of truth.
 * Dipakai landing catalog DAN template route (/[slug]).
 *
 * Kontrak field ini yang akan dipakai Laravel API di masa depan,
 * jadi JANGAN ubah nama field tanpa migrasi:
 *   id / slug / name / category / description / previewImage
 * Field `component` adalah key registry komponen Vue (frontend-only,
 * tidak perlu dikirim API — API cukup kirim slug).
 */

export type TemplateCategory =
  | 'Wedding'
  | 'Elegant'
  | 'Minimalist'
  | 'Floral'
  | 'Modern'
  | 'Traditional'

export type { CatalogTemplate }

export const templateCategories = ['Semua', 'Elegant', 'Floral'] as const

export type TemplateFilter = (typeof templateCategories)[number]

function entry(
  id: string,
  slug: TemplateComponentName,
  name: string,
  category: TemplateCategory,
  description: string,
  opts?: Partial<Pick<CatalogTemplate, 'portfolioOnly' | 'externalUrl' | 'previewImage' | 'hidden'>>,
): CatalogTemplate {
  return {
    id,
    slug,
    name,
    category,
    description,
    previewImage: `/images/templates/preview/${slug}.webp`,
    component: slug,
    ...opts,
  }
}

export const templates: CatalogTemplate[] = [
  entry(
    'tpl-aurelia',
    'aurelia',
    'Celestine',
    'Elegant',
    'Editorial mewah dengan serif italic anggun di atas soft blue. Untuk pernikahan gedung yang sophisticated.',
  ),
  entry(
    'tpl-florena',
    'florena',
    'Evergreen',
    'Floral',
    'Romantis dan hangat dengan dedaunan botanical, hijau sage, krem, serta aksen terracotta. Untuk perayaan bernuansa taman.',
  ),
  entry(
    'tpl-rosalia',
    'rosalia',
    'Rosé Royale',
    'Elegant',
    'Blush pink romantis dengan panel wine rose dan segel monogram, kartu tanggal menumpuk di bawah foto, dan galeri berbingkai kartu putih. Untuk pernikahan yang hangat dan personal.',
  ),
  entry(
    'tpl-azure-garden',
    'azure-garden',
    'Sapphire Bloom',
    'Floral',
    'Botanical biru premium dengan ilustrasi watercolor, bingkai tipis keemasan, dan komposisi editorial. Untuk pernikahan taman yang tenang dan berkelas.',
  ),
  entry(
    'tpl-azure-garden-aria',
    'azure-garden-aria',
    'Sapphire Serenade',
    'Floral',
    'Sapphire Bloom dalam layout split Celestine: panel nama yang tenang di kiri dan alur undangan botanical biru di kolom kanan. Untuk pernikahan taman yang intim dan berkelas.',
  ),
  entry(
    'tpl-noir-gold',
    'noir-gold',
    'Onyx Imperial',
    'Elegant',
    'Editorial monokrom: foto pasangan full-bleed, tipografi Cinzel yang tegas, dan aksen gold di atas kanvas hitam-putih. Tanpa ornamen bunga, untuk pernikahan modern yang berkelas.',
  ),
  entry(
    'tpl-ciela',
    'ciela',
    'Lumière',
    'Elegant',
    'Kolom editorial terpusat tanpa ornamen bunga: tipografi Prata, lockup nama bertingkat, permukaan blush dan biru senja yang bersih, plus animasi masuk berlapis. Untuk pernikahan yang tenang dan personal.',
  ),
  entry(
    'tpl-vintage-jawa',
    'vintage-jawa',
    'Kraton Heritage',
    'Floral',
    'Nuansa Jawa klasik: marun, krem, dan emas dengan bingkai lengkung dan oval, bunga sudut yang naik dan bergoyang, serta siluet candi. Untuk pernikahan adat yang hangat.',
  ),
  entry(
    'tpl-sinema',
    'sinema',
    'Velvet Cinema',
    'Modern',
    'Latar video penuh layar dengan teks putih, nama pasangan besar, foto mempelai berlabel vertikal, dan alur sinematik.',
  ),
  entry(
    'tpl-amber-vow',
    'amber-vow',
    'Amber Vow',
    'Floral',
    'Layout split seperti Emerald Vow dalam warna cokelat keemasan, dengan video hero bernuansa Jawa: air terjun, gunungan, wayang, dan joglo.',
  ),
  entry(
    'tpl-yusuf-anggi',
    'yusuf-anggi',
    'Emerald Vow',
    'Floral',
    'Layout split kiri-kanan seperti Sapphire Serenade: panel nama yang tenang di kiri dan alur undangan di kolom kanan. Dengan tema visual yang dapat disesuaikan.',
  ),
  entry(
    'tpl-amalia',
    'amalia',
    'Amalia',
    'Floral',
    'Portofolio hasil nyata Amalia & Fajar: kaligrafi romantis, pink lembut, dan bingkai floral klasik. Hanya katalog, tidak dijual/dipakai ulang.',
    {
      hidden: true,
      portfolioOnly: true,
      externalUrl: 'https://pernikahan-amalia-fajar.vercel.app/',
      previewImage: '/images/templates/amalia.webp',
    },
  ),
  entry(
    'tpl-harum-ganny-reuse',
    'harum-ganny',
    'Ivory Memoir',
    'Floral',
    'Sampul foto penuh, hero slideshow, kartu coklat-ivory, galeri, dan amplop digital.',
  ),
  entry(
    'tpl-rio-lukma-reuse',
    'rio-lukma',
    'Midnight Butterfly',
    'Elegant',
    'Sampul penuh bunga, hero video dengan kupu-kupu, countdown, dan ucapan berlatar biru tua.',
  ),
  entry(
    'tpl-amalia-fajar-reuse',
    'amalia-fajar',
    'Blossom Gate',
    'Floral',
    'Pintu floral pembuka, kaligrafi pink-biru, partikel emas, dan bingkai kertas bunga.',
  ),
  // entry(
  //   'tpl-khitanan',
  //   'amalia',
  //   'Khitanan',
  //   'Traditional',
  //   'Undangan khitanan bernuansa islami dengan sentuhan ornamen tradisional yang hangat untuk merayakan hari istimewa keluarga.',
  //   {
  //     portfolioOnly: true,
  //     externalUrl: 'https://tirta-fatih.vercel.app/',
  //     previewImage: 'https://tirta-fatih.vercel.app/images/tirta1.png',
  //   },
  // ),
  entry(
    'tpl-harum-ganny',
    'amalia',
    'Harum & Ganny',
    'Floral',
    'Undangan pernikahan Harum & Ganny dengan suasana romantis, foto pasangan yang manis, dan detail acara yang tertata apik.',
    {
      hidden: true,
      portfolioOnly: true,
      externalUrl: 'https://harum-ganny.katha.web.id/',
      previewImage: 'https://harum-ganny.katha.web.id/images/foto1.png',
    },
  ),
  entry(
    'tpl-rio-lukma',
    'amalia',
    'Rio & Lukma',
    'Elegant',
    'Undangan pernikahan Rio & Lukma dengan tampilan elegan dan nuansa hangat untuk membagikan momen bahagia bersama keluarga dan sahabat.',
    {
      hidden: true,
      portfolioOnly: true,
      externalUrl: 'https://rio-lukma.vercel.app/',
      previewImage: 'https://riyo-lukma.vercel.app/images/berdua.jpeg',
    },
  ),
]

/** Entri yang tampil di katalog; `templates` tetap lengkap untuk routing dan demo. */
export const catalogTemplates = templates.filter(t => !t.hidden)

/** Alamat demo mengikuti nama template: "Rosé Royale" → `rose-royale`. */
function urlName(name: string): string {
  return name.normalize('NFD').replace(/[\u0300-\u036F]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

/** Alamat publik → slug internal yang dipakai data & database (`emerald-vow` → `yusuf-anggi`). */
export const demoUrlSlugs: Record<string, string> = Object.fromEntries(
  catalogTemplates.map(template => [urlName(template.name), template.slug]),
)

export function resolveDemoSlug(urlSlug: string): string {
  return demoUrlSlugs[urlSlug] ?? urlSlug
}

/** Path demo sebuah template. Template buatan admin tetap memakai slug-nya. */
export function demoPath(slug: string): string {
  const template = catalogTemplates.find(item => item.slug === slug)
  return `/${template ? urlName(template.name) : slug}`
}

export function getTemplateBySlug(slug: string): CatalogTemplate | undefined {
  return templates.find((t) => t.slug === slug)
}
