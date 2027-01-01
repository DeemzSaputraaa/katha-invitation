import { z } from 'zod'
import { validateInvitationSlug } from '../slug'

/** Panjang teks maksimum agar payload JSONB tidak tumbuh tanpa batas. */
const text = (max: number) => z.string().trim().max(max)
const requiredText = (max: number, label: string) =>
  z.string().trim().min(1, `${label} wajib diisi.`).max(max, `${label} terlalu panjang.`)

/**
 * Referensi media boleh berupa path internal (`/api/v1/media/...`) atau URL
 * absolut http(s). String kosong dipakai untuk field opsional yang belum diisi.
 */
const mediaRef = (label: string) =>
  z
    .string()
    .trim()
    .max(2000, `${label} terlalu panjang.`)
    .refine(
      value => value === '' || value.startsWith('/') || /^https?:\/\//i.test(value),
      `${label} harus berupa path internal atau URL http(s).`,
    )

const optionalUrl = (label: string) =>
  z
    .string()
    .trim()
    .max(2000, `${label} terlalu panjang.`)
    .refine(
      value => value === '' || /^https?:\/\//i.test(value),
      `${label} harus berupa URL http(s) yang valid.`,
    )

const themeConfigSchema = z.record(z.string(), z.unknown())

const templateDemoStorySchema = z
  .object({
    year: text(40),
    title: text(160),
    text: text(4000),
    photo: mediaRef('Foto cerita').optional(),
  })
  .strict()

const templateDemoPhotosSchema = z
  .object({
    person1: mediaRef('Foto mempelai pria').optional(),
    person2: mediaRef('Foto mempelai wanita').optional(),
    coverImage: mediaRef('Foto utama').optional(),
    leftCoverImage: mediaRef('Foto cover kiri').optional(),
    heroImage: mediaRef('Foto hero').optional(),
    closingImage: mediaRef('Foto penutup').optional(),
    story: z.array(templateDemoStorySchema).max(50).optional(),
    gallery: z.array(mediaRef('Foto galeri')).max(200).optional(),
  })
  .strict()

const couplePersonSchema = z
  .object({
    name: text(160),
    shortName: text(80).optional(),
    // String kosong = belum ditentukan (template memakai urutan person1/person2).
    gender: z.union([z.enum(['pria', 'wanita']), z.literal('')]).optional(),
    parents: text(500),
    fatherName: text(160).optional(),
    motherName: text(160).optional(),
    instagram: text(120).optional(),
    photo: mediaRef('Foto mempelai').optional(),
  })
  .strict()

const eventSchema = z
  .object({
    title: text(120),
    date: text(120),
    time: text(120),
    startTime: text(40).optional(),
    endTime: text(40).optional(),
    venue: text(180),
    address: text(1000),
    mapsUrl: optionalUrl('Link Google Maps').optional(),
  })
  .strict()

const storySchema = z
  .object({
    year: text(40),
    title: text(160),
    text: text(4000),
    photo: mediaRef('Foto cerita').optional(),
  })
  .strict()

const gallerySchema = z
  .object({
    src: mediaRef('Foto galeri'),
    alt: text(255),
  })
  .strict()

const videoSchema = z
  .object({
    src: mediaRef('Video'),
    title: text(180).optional(),
    poster: mediaRef('Poster video').optional(),
    type: z.enum(['upload', 'link']).optional(),
  })
  .strict()

const giftSchema = z
  .object({
    bank: text(120),
    number: text(60),
    name: text(160),
  })
  .strict()

/**
 * Kontrak konten undangan untuk validasi runtime. Bentuk ini sengaja
 * kompatibel dengan `InvitationContent` pada schema Drizzle.
 */
export const invitationContentSchema = z
  .object({
    greeting: text(500),
    invitationLabel: text(120),
    couple: z
      .object({
        person1: couplePersonSchema,
        person2: couplePersonSchema,
      })
      .strict(),
    coverImage: mediaRef('Foto utama'),
    leftCoverImage: mediaRef('Foto cover kiri').optional(),
    heroImage: mediaRef('Foto hero').optional(),
    heroSlides: z.array(z.object({ src: mediaRef('Foto hero'), alt: text(255) }).strict()).max(20).optional(),
    closingImage: mediaRef('Foto penutup').optional(),
    musicUrl: mediaRef('Musik latar').optional(),
    backgroundVideo: mediaRef('Video latar').optional(),
    musicTracks: z
      .array(z.object({ title: text(180), artist: text(160).optional(), src: mediaRef('Lagu') }).strict())
      .max(20)
      .optional(),
    dateLabel: text(160),
    shortDateLabel: text(80),
    countdownTo: text(80),
    venue: z
      .object({
        name: text(180),
        address: text(1000),
        mapsUrl: optionalUrl('Link Google Maps'),
      })
      .strict(),
    events: z.array(eventSchema).max(20),
    story: z.array(storySchema).max(50),
    gallery: z.array(gallerySchema).max(200),
    videos: z.array(videoSchema).max(20).optional(),
    activeVideoIndex: z.number().int().min(0).max(20).optional(),
    gifts: z.array(giftSchema).max(20),
    verse: z.object({ source: text(160), text: text(2000) }).strict().optional(),
    giftAddress: z
      .object({ name: text(160), phone: text(40), address: text(1000) })
      .strict()
      .optional(),
    opening: z.array(text(2000)).max(20),
    closing: z.array(text(2000)).max(20),
  })
  .strict()

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Slug minimal 3 karakter.')
  .max(120, 'Slug maksimal 120 karakter.')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.')

/**
 * Slug undangan menolak kata yang sudah dipakai route platform/demo.
 * Template katalog tetap memakai `slugSchema` karena slug template memang
 * harus boleh sama dengan route demo-nya (mis. `azure-garden`).
 */
const invitationSlugSchema = slugSchema.superRefine((value, ctx) => {
  const result = validateInvitationSlug(value)

  if (!result.valid) {
    ctx.addIssue({
      code: 'custom',
      message: result.reason ?? 'Slug undangan tidak valid.',
    })
  }
})

export const createTemplateBodySchema = z
  .object({
    slug: slugSchema,
    component: requiredText(80, 'Komponen desain'),
    name: requiredText(120, 'Nama template'),
    category: requiredText(60, 'Kategori'),
    description: requiredText(2000, 'Deskripsi'),
    previewImage: mediaRef('Thumbnail template'),
    demoPhotos: templateDemoPhotosSchema.optional(),
    defaultThemeConfig: themeConfigSchema.optional(),
    isActive: z.boolean().optional(),
    sortOrder: z.number().int().min(-1000).max(1000).optional(),
  })
  .strict()

export const updateTemplateBodySchema = createTemplateBodySchema.partial().strict()

export const createInvitationBodySchema = z
  .object({
    templateId: z.string().uuid('Template tidak valid.'),
    title: requiredText(180, 'Judul undangan'),
    slug: invitationSlugSchema,
    expiresAt: z.string().trim().max(40).nullable().optional(),
  })
  .strict()

export const updateInvitationBodySchema = z
  .object({
    templateId: z.string().uuid('Template tidak valid.').optional(),
    title: requiredText(180, 'Judul undangan').optional(),
    slug: invitationSlugSchema.optional(),
    draftContent: invitationContentSchema.optional(),
    customThemeConfig: themeConfigSchema.optional(),
    eventDate: z.string().trim().max(40).nullable().optional(),
    expiresAt: z.string().trim().max(40).nullable().optional(),
  })
  .strict()

export type CreateTemplateBody = z.infer<typeof createTemplateBodySchema>
export type UpdateTemplateBody = z.infer<typeof updateTemplateBodySchema>
export type CreateInvitationBody = z.infer<typeof createInvitationBodySchema>
export type UpdateInvitationBody = z.infer<typeof updateInvitationBodySchema>
export type ValidatedInvitationContent = z.infer<typeof invitationContentSchema>

export const MEDIA_RULES = {
  image: {
    maxBytes: 8 * 1024 * 1024,
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'],
  },
  video: {
    maxBytes: 64 * 1024 * 1024,
    mimeTypes: ['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg'],
  },
  audio: {
    maxBytes: 20 * 1024 * 1024,
    mimeTypes: ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/mp4'],
  },
} as const

export type MediaKind = keyof typeof MEDIA_RULES

export function resolveMediaKind(mimeType: string): MediaKind | null {
  for (const kind of Object.keys(MEDIA_RULES) as MediaKind[]) {
    if ((MEDIA_RULES[kind].mimeTypes as readonly string[]).includes(mimeType)) {
      return kind
    }
  }

  return null
}

/** Validasi tambahan sebelum sebuah draft boleh dipublikasikan. */
export function getPublishBlockingErrors(
  content: ValidatedInvitationContent,
): string[] {
  const errors: string[] = []

  if (!content.couple.person1.name || !content.couple.person2.name) {
    errors.push('Nama lengkap kedua mempelai wajib diisi.')
  }

  if (!content.dateLabel) {
    errors.push('Tanggal acara utama wajib diisi.')
  }

  if (!content.countdownTo || Number.isNaN(Date.parse(content.countdownTo))) {
    errors.push('Tanggal countdown tidak valid.')
  }

  if (content.events.length === 0) {
    errors.push('Minimal satu informasi acara wajib diisi.')
  }

  if (!content.coverImage) {
    errors.push('Foto utama undangan wajib diisi.')
  }

  return errors
}
