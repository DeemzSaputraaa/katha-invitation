import { describe, expect, it } from 'vitest'
import {
  createInvitationBodySchema,
  createTemplateBodySchema,
  getPublishBlockingErrors,
  invitationContentSchema,
  resolveMediaKind,
} from '../../server/utils/admin/validation'
import { createDefaultInvitationContent } from '../../server/utils/admin/invitation-content'

function validContent() {
  const content = createDefaultInvitationContent()
  content.couple.person1.name = 'Budi'
  content.couple.person2.name = 'Sinta'
  content.dateLabel = 'Sabtu, 24 Oktober 2026'
  content.shortDateLabel = '24 . 10 . 2026'
  content.countdownTo = '2026-10-24T01:00:00.000Z'
  content.coverImage = '/api/v1/media/2026/10/00000000-0000-0000-0000-000000000001.jpg'
  content.events[0]!.venue = 'Masjid Al-Ikhlas'
  content.gallery = [{ src: '/api/v1/media/2026/10/00000000-0000-0000-0000-000000000001.jpg', alt: 'Foto' }]
  return content
}

describe('validasi konten undangan admin', () => {
  it('menerima konten lengkap dan menolak field tak dikenal', () => {
    expect(invitationContentSchema.safeParse(validContent()).success).toBe(true)
    expect(invitationContentSchema.safeParse({ ...validContent(), extra: true }).success).toBe(false)
  })

  it('menolak referensi media dengan skema berbahaya', () => {
    const content = validContent()
    content.coverImage = 'javascript:alert(1)'
    expect(invitationContentSchema.safeParse(content).success).toBe(false)

    content.coverImage = 'data:image/png;base64,AAAA'
    expect(invitationContentSchema.safeParse(content).success).toBe(false)
  })

  it('menolak indeks video di luar batas', () => {
    const content = validContent()
    content.activeVideoIndex = 21
    expect(invitationContentSchema.safeParse(content).success).toBe(false)
  })

  it('memberi error publikasi untuk draft default yang masih kosong', () => {
    const errors = getPublishBlockingErrors(invitationContentSchema.parse(createDefaultInvitationContent()))
    expect(errors).toContain('Nama lengkap kedua mempelai wajib diisi.')
    expect(errors).toContain('Foto utama undangan wajib diisi.')
    expect(errors.length).toBeGreaterThan(0)
  })

  it('tidak memberi error publikasi untuk konten lengkap', () => {
    const parsed = invitationContentSchema.parse(validContent())
    expect(getPublishBlockingErrors(parsed)).toEqual([])
  })

  it('memvalidasi slug undangan dan template', () => {
    expect(createInvitationBodySchema.safeParse({
      templateId: '7f9f9a0e-2d00-4b4f-9a3f-8d4a4e4e1a11',
      title: 'Budi & Sinta',
      slug: 'budi-sinta-2026',
    }).success).toBe(true)

    expect(createInvitationBodySchema.safeParse({
      templateId: '7f9f9a0e-2d00-4b4f-9a3f-8d4a4e4e1a11',
      title: 'Budi & Sinta',
      slug: 'Budi_Sinta',
    }).success).toBe(false)

    // Slug demo/platform tidak boleh dipakai undangan pelanggan karena akan
    // bertabrakan dengan route yang sudah ada.
    expect(createInvitationBodySchema.safeParse({
      templateId: '7f9f9a0e-2d00-4b4f-9a3f-8d4a4e4e1a11',
      title: 'Budi & Sinta',
      slug: 'budi-sinta',
    }).success).toBe(false)

    expect(createInvitationBodySchema.safeParse({
      templateId: 'bukan-uuid',
      title: 'Budi & Sinta',
      slug: 'budi-sinta-2026',
    }).success).toBe(false)

    // Halaman alur akun (Phase 4) juga dicadangkan: undangan pelanggan tidak
    // boleh menimpa /verifikasi-email, /lupa-password, atau /reset-password.
    for (const reserved of ['verifikasi-email', 'lupa-password', 'reset-password']) {
      expect(createInvitationBodySchema.safeParse({
        templateId: '7f9f9a0e-2d00-4b4f-9a3f-8d4a4e4e1a11',
        title: 'Budi & Sinta',
        slug: reserved,
      }).success).toBe(false)
    }

    expect(createTemplateBodySchema.safeParse({
      slug: 'aurelia-premium',
      component: 'aurelia',
      name: 'Aurelia Premium',
      category: 'Elegant',
      description: 'Deskripsi.',
      previewImage: '',
    }).success).toBe(true)

    const templateWithDemoPhotos = {
      slug: 'aurelia-premium',
      component: 'aurelia',
      name: 'Aurelia Premium',
      category: 'Elegant',
      description: 'Deskripsi.',
      previewImage: '',
      demoPhotos: {
        person1: '/api/v1/media/demo-pria.webp',
        person2: 'https://cdn.example.com/demo-wanita.webp',
        coverImage: '',
        leftCoverImage: '/api/v1/media/demo-cover-kiri.webp',
        heroImage: '/api/v1/media/demo-hero.webp',
        closingImage: '/api/v1/media/demo-closing.webp',
        story: [
          { year: '2019', title: 'Pertemuan', text: 'Cerita', photo: '/api/v1/media/demo-story.webp' },
        ],
        gallery: ['/api/v1/media/demo-galeri-1.webp', 'https://cdn.example.com/demo-galeri-2.webp'],
      },
    }

    expect(createTemplateBodySchema.safeParse(templateWithDemoPhotos).success).toBe(true)
    expect(createTemplateBodySchema.safeParse({
      ...templateWithDemoPhotos,
      demoPhotos: { ...templateWithDemoPhotos.demoPhotos, person1: 'javascript:alert(1)' },
    }).success).toBe(false)
    expect(createTemplateBodySchema.safeParse({
      ...templateWithDemoPhotos,
      demoPhotos: {
        ...templateWithDemoPhotos.demoPhotos,
        story: [{ year: '2019', title: 'Pertemuan', text: 'Cerita', photo: 'javascript:alert(1)' }],
      },
    }).success).toBe(false)
    expect(createTemplateBodySchema.safeParse({
      ...templateWithDemoPhotos,
      demoPhotos: {
        ...templateWithDemoPhotos.demoPhotos,
        gallery: ['/api/v1/media/demo-galeri-1.webp', 'javascript:alert(1)'],
      },
    }).success).toBe(false)
  })
})

describe('aturan media admin', () => {
  it('mengenali gambar, video, dan audio yang diizinkan', () => {
    expect(resolveMediaKind('image/jpeg')).toBe('image')
    expect(resolveMediaKind('image/avif')).toBe('image')
    expect(resolveMediaKind('video/mp4')).toBe('video')
    expect(resolveMediaKind('audio/mpeg')).toBe('audio')
  })

  it('menolak tipe file yang tidak diizinkan', () => {
    expect(resolveMediaKind('application/pdf')).toBeNull()
    expect(resolveMediaKind('image/svg+xml')).toBeNull()
    expect(resolveMediaKind('text/html')).toBeNull()
  })
})
