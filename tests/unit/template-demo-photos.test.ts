import { describe, expect, it } from 'vitest'
import { applyTemplateDemoPhotos } from '../../app/utils/template-demo'
import { normalizeTemplateDemoPhotos } from '../../server/utils/template-demo-photos'
import type { InvitationData } from '../../app/types/invitation'

function baseData(): InvitationData {
  return {
    greeting: '',
    invitationLabel: '',
    couple: {
      person1: { name: 'A', parents: '', photo: '/default-pria.jpg' },
      person2: { name: 'B', parents: '', photo: '/default-wanita.jpg' },
    },
    coverImage: '/default-cover.jpg',
    dateLabel: '',
    shortDateLabel: '',
    countdownTo: '',
    venue: { name: '', address: '', mapsUrl: '' },
    events: [],
    story: [],
    gallery: [],
    gifts: [],
    wishes: [],
    opening: [],
    closing: [],
  }
}

describe('normalizeTemplateDemoPhotos', () => {
  it('mengembalikan nilai kosong untuk input yang hilang atau tidak valid', () => {
    expect(normalizeTemplateDemoPhotos(null)).toEqual({
      person1: '',
      person2: '',
      coverImage: '',
      leftCoverImage: '',
      heroImage: '',
      closingImage: '',
      story: [],
      gallery: [],
    })
    expect(normalizeTemplateDemoPhotos({
      person1: 123,
      coverImage: '  /cover.webp  ',
      leftCoverImage: ' /cover-kiri.webp ',
      heroImage: ' /hero.webp ',
      closingImage: ' /closing.webp ',
      story: [
        { year: ' 2019 ', title: 'Pertemuan', text: 'Cerita', photo: ' /story.webp ' },
        { year: 2019 },
        'bukan objek',
      ],
      gallery: [' /a.webp ', '', 42, '/b.webp'],
    })).toEqual({
      person1: '',
      person2: '',
      coverImage: '/cover.webp',
      leftCoverImage: '/cover-kiri.webp',
      heroImage: '/hero.webp',
      closingImage: '/closing.webp',
      story: [{ year: '2019', title: 'Pertemuan', text: 'Cerita', photo: '/story.webp' }],
      gallery: ['/a.webp', '/b.webp'],
    })
  })
})

describe('applyTemplateDemoPhotos', () => {
  it('menimpa foto mempelai, cover, cover kiri, hero, closing, cerita, dan galeri tanpa menyentuh field lain', () => {
    const data = baseData()
    applyTemplateDemoPhotos(data, {
      person1: '/demo-pria.webp',
      person2: '/demo-wanita.webp',
      coverImage: '/demo-cover.webp',
      leftCoverImage: '/demo-cover-kiri.webp',
      heroImage: '/demo-hero.webp',
      closingImage: '/demo-closing.webp',
      story: [
        { year: '2019', title: 'Pertemuan', text: 'Cerita', photo: '/demo-story-1.webp' },
        { year: '2024', title: 'Lamaran', text: 'Cerita 2', photo: '' },
      ],
      gallery: ['/demo-galeri-1.webp', '/demo-galeri-2.webp'],
    })

    expect(data.couple.person1.photo).toBe('/demo-pria.webp')
    expect(data.couple.person2.photo).toBe('/demo-wanita.webp')
    expect(data.coverImage).toBe('/demo-cover.webp')
    expect(data.leftCoverImage).toBe('/demo-cover-kiri.webp')
    expect(data.heroImage).toBe('/demo-hero.webp')
    expect(data.heroSlides).toEqual([{ src: '/demo-hero.webp', alt: 'Foto hero undangan' }])
    expect(data.closingImage).toBe('/demo-closing.webp')
    expect(data.story).toEqual([
      { year: '2019', title: 'Pertemuan', text: 'Cerita', photo: '/demo-story-1.webp' },
      { year: '2024', title: 'Lamaran', text: 'Cerita 2', photo: '' },
    ])
    expect(data.gallery).toEqual([
      { src: '/demo-galeri-1.webp', alt: 'Foto galeri 1' },
      { src: '/demo-galeri-2.webp', alt: 'Foto galeri 2' },
    ])
    expect(data.couple.person1.name).toBe('A')
  })

  it('mempertahankan foto bawaan untuk field yang kosong', () => {
    const data = baseData()
    data.gallery = [{ src: '/default-galeri.webp', alt: 'Bawaan' }]
    data.story = [{ year: '2020', title: 'Bawaan', text: 'Cerita bawaan', photo: '/default-story.webp' }]
    applyTemplateDemoPhotos(data, {
      person1: '/demo-pria.webp',
      person2: '',
      coverImage: '',
      leftCoverImage: '',
      heroImage: '',
      closingImage: '',
      story: [],
      gallery: [],
    })

    expect(data.couple.person1.photo).toBe('/demo-pria.webp')
    expect(data.couple.person2.photo).toBe('/default-wanita.jpg')
    expect(data.coverImage).toBe('/default-cover.jpg')
    expect(data.leftCoverImage).toBeUndefined()
    expect(data.heroImage).toBeUndefined()
    expect(data.closingImage).toBeUndefined()
    expect(data.story).toEqual([{ year: '2020', title: 'Bawaan', text: 'Cerita bawaan', photo: '/default-story.webp' }])
    expect(data.gallery).toEqual([{ src: '/default-galeri.webp', alt: 'Bawaan' }])
  })
})
