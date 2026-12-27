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
  opts?: Partial<Pick<CatalogTemplate, 'portfolioOnly' | 'externalUrl' | 'previewImage'>>,
): CatalogTemplate {
  return {
    id,
    slug,
    name,
    category,
    description,
    previewImage: `/images/templates/${slug}.svg`,
    component: slug,
    ...opts,
  }
}

export const templates: CatalogTemplate[] = [
  entry(
    'tpl-aurelia',
    'aurelia',
    'Aurelia',
    'Elegant',
    'Editorial mewah dengan serif italic anggun di atas soft blue. Untuk pernikahan gedung yang sophisticated.',
  ),
  entry(
    'tpl-florena',
    'florena',
    'Florena',
    'Floral',
    'Romantis dan hangat dengan dedaunan botanical, hijau sage, krem, serta aksen terracotta. Untuk perayaan bernuansa taman.',
  ),
  entry(
    'tpl-rosalia',
    'rosalia',
    'Rosalia',
    'Elegant',
    'Blush pink romantis dengan panel wine rose dan segel monogram, kartu tanggal menumpuk di bawah foto, dan galeri berbingkai kartu putih. Untuk pernikahan yang hangat dan personal.',
  ),
  entry(
    'tpl-azure-garden',
    'azure-garden',
    'Azure Garden',
    'Floral',
    'Botanical biru premium dengan ilustrasi watercolor, bingkai tipis keemasan, dan komposisi editorial. Untuk pernikahan taman yang tenang dan berkelas.',
  ),
  entry(
    'tpl-azure-garden-aria',
    'azure-garden-aria',
    'Azure Garden Aria',
    'Floral',
    'Azure Garden dalam layout split Aurelia: panel nama yang tenang di kiri dan alur undangan botanical biru di kolom kanan. Untuk pernikahan taman yang intim dan berkelas.',
    { previewImage: '/images/templates/azure-garden-aria.svg' },
  ),
  entry(
    'tpl-noir-gold',
    'noir-gold',
    'Noir Gold',
    'Elegant',
    'Editorial monokrom: foto pasangan full-bleed, tipografi Cinzel yang tegas, dan aksen gold di atas kanvas hitam-putih. Tanpa ornamen bunga, untuk pernikahan modern yang berkelas.',
    { previewImage: '/images/templates/noir-gold.svg' },
  ),
  entry(
    'tpl-ciela',
    'ciela',
    'Ciela',
    'Elegant',
    'Kolom editorial terpusat tanpa ornamen bunga: tipografi Prata, lockup nama bertingkat, permukaan blush dan biru senja yang bersih, plus animasi masuk berlapis. Untuk pernikahan yang tenang dan personal.',
    { previewImage: '/images/templates/ciela.svg' },
  ),
  entry(
    'tpl-yusuf-anggi',
    'yusuf-anggi',
    'Yusuf & Anggi',
    'Floral',
    'Layout split kiri-kanan seperti Azure Garden Aria: panel nama yang tenang di kiri dan alur undangan di kolom kanan. Contoh pasangan Yusuf & Anggi, dengan tema visual yang dapat disesuaikan.',
    { previewImage: '/images/templates/yusuf-anggi.svg' },
  ),
  entry(
    'tpl-amalia',
    'amalia',
    'Amalia',
    'Floral',
    'Portofolio hasil nyata Amalia & Fajar: kaligrafi romantis, pink lembut, dan bingkai floral klasik. Hanya katalog, tidak dijual/dipakai ulang.',
    {
      portfolioOnly: true,
      externalUrl: 'https://pernikahan-amalia-fajar.vercel.app/',
      previewImage: '/images/templates/amalia.webp',
    },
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
      portfolioOnly: true,
      externalUrl: 'https://rio-lukma.vercel.app/',
      previewImage: 'https://riyo-lukma.vercel.app/images/berdua.jpeg',
    },
  ),
]

export function getTemplateBySlug(slug: string): CatalogTemplate | undefined {
  return templates.find((t) => t.slug === slug)
}
