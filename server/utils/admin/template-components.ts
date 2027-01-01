/**
 * Daftar komponen desain yang benar-benar terdaftar di registry frontend.
 * Template katalog baru boleh memiliki slug sendiri, tetapi `component`
 * harus salah satu key ini agar dapat dirender.
 */
export const SUPPORTED_TEMPLATE_COMPONENTS = [
  'aurelia',
  'florena',
  'rosalia',
  'amalia',
  'azure-garden',
  'azure-garden-aria',
  'yusuf-anggi',
  'noir-gold',
  'ciela',
  'vintage-jawa',
  'sinema',
  'amber-vow',
  'harum-ganny',
  'rio-lukma',
  'amalia-fajar',
] as const

export type SupportedTemplateComponent = (typeof SUPPORTED_TEMPLATE_COMPONENTS)[number]

export function isSupportedTemplateComponent(value: string): value is SupportedTemplateComponent {
  return (SUPPORTED_TEMPLATE_COMPONENTS as readonly string[]).includes(value)
}
