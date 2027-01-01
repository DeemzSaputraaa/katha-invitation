/**
 * Font web (Google Fonts) per halaman.
 *
 * Sebelumnya keempat stylesheet font dimuat di SEMUA halaman (permintaan
 * render-blocking) padahal tiap halaman hanya memakai satu pasang. Modul ini
 * memetakan halaman/template ke stylesheet yang benar-benar dipakai:
 *
 *   landing, /katalog, halaman auth/admin -> Fraunces + Plus Jakarta Sans
 *   aurelia, florena, rosalia, budi-sinta -> Fraunces + Plus Jakarta Sans
 *   azure-garden, azure-garden-aria, yusuf-anggi -> Cormorant Garamond + Manrope
 *   noir-gold                             -> Cinzel + Jost
 *   ciela                                 -> Prata + Outfit
 *   amalia                                -> tanpa Google Fonts (woff2 lokal)
 *
 * Brand platform Katha memakai dua keluarga font saja: Fraunces (serif
 * display) dan Plus Jakarta Sans (sans). Font tambahan hanya untuk template
 * undangan yang memang memilikinya. Pemetaan ini dijaga sinkron oleh
 * `tests/unit/invitation-fonts.test.ts`.
 */

/** URL stylesheet Google Fonts yang dikenal. */
export const fontLinks = {
  landing:
    'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..700&family=Plus+Jakarta+Sans:ital,wght@0,400..800;1,400..800&display=swap',
  editorial:
    'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..700&family=Plus+Jakarta+Sans:ital,wght@0,400..800;1,400..800&display=swap',
  azure:
    'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Manrope:wght@400;500;600;700&display=swap',
  noir:
    'https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700&family=Jost:ital,wght@0,300;0,400;0,500;0,600;1,400&display=swap',
  ciela:
    'https://fonts.googleapis.com/css2?family=Prata&family=Outfit:wght@300;400;500;600&display=swap',
  harum:
    'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,400&family=Great+Vibes&family=Poppins:wght@300;400;500;600&display=swap',
  rio:
    'https://fonts.googleapis.com/css2?family=Great+Vibes&family=Playfair+Display:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap',
  vintage:
    'https://fonts.googleapis.com/css2?family=Viaoda+Libre&family=Pinyon+Script&family=EB+Garamond:ital,wght@0,400;0,600;1,400&display=swap',
  sinema:
    'https://fonts.googleapis.com/css2?family=Marcellus&family=Allison&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&display=swap',
} as const

export type FontKey = keyof typeof fontLinks

/** Key font per slug template. `null` = template memakai font lokal saja. */
export const templateFontKeys: Record<string, FontKey | null> = {
  aurelia: 'editorial',
  florena: 'editorial',
  rosalia: 'editorial',
  'azure-garden': 'azure',
  'azure-garden-aria': 'azure',
  'yusuf-anggi': 'azure',
  'noir-gold': 'noir',
  ciela: 'ciela',
  'vintage-jawa': 'vintage',
  sinema: 'sinema',
  'amber-vow': 'azure',
  amalia: null,
  'harum-ganny': 'harum',
  'rio-lukma': 'rio',
  'amalia-fajar': null,
}

/**
 * URL stylesheet yang perlu dimuat untuk sebuah template.
 *
 * Slug yang tidak dikenal (mis. template baru yang belum dipetakan) memakai
 * pasangan font landing agar tampilan tetap wajar, bukan jatuh ke font sistem.
 */
export function templateFontUrls(templateSlug: string): string[] {
  const slug = templateSlug.trim().toLowerCase()

  if (!Object.hasOwn(templateFontKeys, slug)) {
    return [fontLinks.landing]
  }

  const key = templateFontKeys[slug] ?? null

  return key === null ? [] : [fontLinks[key]]
}

/** Tag `<link>` siap pakai untuk `useHead`. */
export function fontLinkTags(urls: string[]) {
  return urls.map(href => ({ rel: 'stylesheet' as const, href }))
}

/** Tag font untuk halaman platform (landing, katalog, auth, admin). */
export function landingFontLinkTags() {
  return fontLinkTags([fontLinks.landing])
}
