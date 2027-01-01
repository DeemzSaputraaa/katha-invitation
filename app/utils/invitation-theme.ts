/**
 * Tema template — warna & font yang diatur dari Admin → Template dan disimpan di
 * `templates.defaultThemeConfig`. Satu layout dipakai banyak desain.
 *
 * Layout baru yang mendukung tema: daftarkan di `themeableComponents` dan baca
 * prop `theme` di komponennya.
 */
export interface InvitationTheme {
  background?: string
  text?: string
  accent?: string
  font?: ThemeFontKey
}

export const themeableComponents: string[] = ['sinema']

export function isThemeable(component: string): boolean {
  return themeableComponents.includes(component)
}

/** Warna bawaan layout Sinema. */
export const defaultThemeColors = {
  background: '#15110d',
  text: '#f5f1ea',
  accent: '#d8cbb4',
}

const google = (family: string) => `https://fonts.googleapis.com/css2?family=${family}&display=swap`

/** Pilihan font judul. `classic` = bawaan layout (sudah dimuat bersama template). */
export const themeFonts = {
  classic: { label: 'Klasik (Marcellus)', family: '\'Marcellus\', ui-serif, Georgia, serif', url: null },
  elegant: { label: 'Elegan (Playfair Display)', family: '\'Playfair Display\', ui-serif, Georgia, serif', url: google('Playfair+Display:wght@400;600') },
  royal: { label: 'Megah (Cinzel)', family: '\'Cinzel\', ui-serif, Georgia, serif', url: google('Cinzel:wght@400;600') },
  script: { label: 'Tulisan tangan (Great Vibes)', family: '\'Great Vibes\', cursive', url: google('Great+Vibes') },
} as const

export type ThemeFontKey = keyof typeof themeFonts

const HEX = /^#[0-9a-f]{6}$/i

/** Ambil hanya nilai yang valid; nilai lain diabaikan (pakai bawaan). */
export function normalizeTheme(raw: unknown): InvitationTheme {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const theme: InvitationTheme = {}

  for (const key of ['background', 'text', 'accent'] as const) {
    const value = source[key]
    if (typeof value === 'string' && HEX.test(value)) theme[key] = value.toLowerCase()
  }

  if (typeof source.font === 'string' && Object.hasOwn(themeFonts, source.font)) {
    theme.font = source.font as ThemeFontKey
  }

  return theme
}

export function themeFontUrls(raw: unknown): string[] {
  const { font } = normalizeTheme(raw)
  const url = font ? themeFonts[font].url : null
  return url ? [url] : []
}

/** CSS variable untuk layout Sinema. Nilai kosong = tetap memakai `sinema.css`. */
export function sinemaThemeVars(raw: unknown): Record<string, string> {
  const theme = normalizeTheme(raw)
  const vars: Record<string, string> = {}

  if (theme.background) {
    vars['--sn-dark'] = vars['--sn-shade'] = vars['--az-deep'] = vars['--az-deep-ink'] = theme.background
  }
  if (theme.text) vars['--sn-cream'] = vars['--az-ivory'] = theme.text
  if (theme.accent) vars['--sn-sand'] = vars['--az-gold'] = vars['--sn-heading'] = theme.accent
  if (theme.font) vars['--az-font-display'] = themeFonts[theme.font].family

  return vars
}
