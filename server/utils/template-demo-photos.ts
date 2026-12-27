export interface NormalizedTemplateDemoPhotos {
  person1: string
  person2: string
  coverImage: string
  leftCoverImage: string
  heroImage: string
  closingImage: string
  story: Array<{ year: string, title: string, text: string, photo: string }>
  gallery: string[]
}

function normalizeStory(value: unknown): NormalizedTemplateDemoPhotos['story'] {
  if (!Array.isArray(value)) {
    return []
  }

  return value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item))
    .map((item) => {
      const text = (key: string) => typeof item[key] === 'string' ? (item[key] as string).trim() : ''

      return {
        year: text('year'),
        title: text('title'),
        text: text('text'),
        photo: text('photo'),
      }
    })
    .filter(item => item.year || item.title || item.text || item.photo)
    .slice(0, 50)
}

/**
 * Menormalkan nilai JSONB `demo_photos` dari database/input agar selalu
 * berbentuk string + array URL galeri yang valid. Nilai yang hilang/tidak
 * valid menjadi kosong (artinya halaman demo memakai foto statis bawaan).
 */
export function normalizeTemplateDemoPhotos(value: unknown): NormalizedTemplateDemoPhotos {
  const raw = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {}

  const gallery = Array.isArray(raw.gallery)
    ? raw.gallery
        .filter((item): item is string => typeof item === 'string')
        .map(item => item.trim())
        .filter(Boolean)
        .slice(0, 200)
    : []

  return {
    person1: typeof raw.person1 === 'string' ? raw.person1.trim() : '',
    person2: typeof raw.person2 === 'string' ? raw.person2.trim() : '',
    coverImage: typeof raw.coverImage === 'string' ? raw.coverImage.trim() : '',
    leftCoverImage: typeof raw.leftCoverImage === 'string' ? raw.leftCoverImage.trim() : '',
    heroImage: typeof raw.heroImage === 'string' ? raw.heroImage.trim() : '',
    closingImage: typeof raw.closingImage === 'string' ? raw.closingImage.trim() : '',
    story: normalizeStory(raw.story),
    gallery,
  }
}
