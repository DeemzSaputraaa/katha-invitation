/**
 * Daftar slug yang dicadangkan untuk route platform & aset statis
 * agar tidak bertabrakan dengan dynamic route `app/pages/[slug].vue`.
 *
 * Slug demo bawaan juga dicadangkan: `/aurelia`, `/florena`, `/rosalia`,
 * `/azure-garden`, `/azure-garden-aria`, `/yusuf-anggi`, `/noir-gold`,
 * `/ciela`, dan `/amalia` sudah dipakai halaman contoh, sehingga undangan baru
 * tidak boleh mengambilnya.
 */
export const RESERVED_INVITATION_SLUGS = new Set([
  'api',
  'admin',
  'auth',
  'login',
  'logout',
  'register',
  'dashboard',
  'katalog',
  'templates',
  'checkout',
  'order',
  'orders',
  'pricing',
  'health',
  'images',
  'assets',
  '_nuxt',
  'favicon.ico',
  'robots.txt',
  'sitemap.xml',
  // Halaman alur akun. Undangan publik tidak boleh memakai slug
  // ini karena route halaman akan bertabrakan.
  'verifikasi-email',
  'lupa-password',
  'reset-password',
  // Template katalog (route demo `/<template-slug>`).
  'aurelia',
  'florena',
  'rosalia',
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
  // Alamat demo berdasarkan nama template.
  'celestine',
  'evergreen',
  'rose-royale',
  'sapphire-bloom',
  'sapphire-serenade',
  'onyx-imperial',
  'lumiere',
  'kraton-heritage',
  'velvet-cinema',
  'emerald-vow',
  'ivory-memoir',
  'midnight-butterfly',
  'blossom-gate',
  // Undangan demo statis.
  'amalia',
  'budi-sinta',
  'tyas-alfian',
])

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

export interface SlugValidationResult {
  valid: boolean
  normalized: string
  reason?: string
}

export function validateInvitationSlug(raw: string): SlugValidationResult {
  const normalized = normalizeSlug(raw)

  if (normalized.length < 3 || normalized.length > 120) {
    return {
      valid: false,
      normalized,
      reason: 'Slug undangan harus terdiri dari 3 hingga 120 karakter.',
    }
  }

  if (!SLUG_PATTERN.test(normalized)) {
    return {
      valid: false,
      normalized,
      reason: 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung (-).',
    }
  }

  if (RESERVED_INVITATION_SLUGS.has(normalized)) {
    return {
      valid: false,
      normalized,
      reason: 'Slug ini dicadangkan oleh sistem dan tidak dapat digunakan.',
    }
  }

  return { valid: true, normalized }
}
