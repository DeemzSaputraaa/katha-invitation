import { describe, expect, it } from 'vitest'
import type { AdminInvitationContent } from '../../app/types/admin'
import { contentToInvitationData } from '../../app/utils/invitation-mapping'
import { buildAzureGardenViewModel } from '../../app/utils/azure-garden'

/**
 * Regression test galeri ringan: `srcset` thumbnail dari server harus ikut
 * sampai ke komponen galeri, supaya grid tidak kembali memuat foto penuh
 * (1067×1600) yang 5× lebih berat.
 */
function contentWithGallery(): AdminInvitationContent {
  return {
    greeting: 'Assalamualaikum',
    invitationLabel: 'The Wedding Of',
    couple: {
      person1: { name: 'Tyas', shortName: 'Tyas', gender: 'wanita', parents: '', fatherName: '', motherName: '', instagram: '', photo: '/invitations/tyas-alfian/mempelai-wanita.jpg' },
      person2: { name: 'Alfian', shortName: 'Alfian', gender: 'pria', parents: '', fatherName: '', motherName: '', instagram: '', photo: '/invitations/tyas-alfian/mempelai-pria.jpg' },
    },
    coverImage: '/invitations/tyas-alfian/cover.jpg',
    leftCoverImage: '',
    heroImage: '',
    heroSlides: [],
    closingImage: '/invitations/tyas-alfian/closing.jpg',
    musicUrl: '/audio/gending-jawa-instrumental.mp3',
    musicTracks: [],
    dateLabel: 'Kamis, 14 Januari 2027',
    shortDateLabel: '14 . 01 . 2027',
    countdownTo: '2027-01-14T08:00:00+07:00',
    venue: { name: '', address: '', mapsUrl: '' },
    events: [],
    story: [],
    gallery: [
      {
        src: '/invitations/tyas-alfian/IMG_9288-1.webp',
        alt: 'Momen 1',
        srcset: '/invitations/tyas-alfian/IMG_9288-1-480.webp 480w, /invitations/tyas-alfian/IMG_9288-1-960.webp 960w',
      },
    ],
    videos: [],
    activeVideoIndex: 0,
    gifts: [],
    verse: { source: '', text: '' },
    giftAddress: { name: '', phone: '', address: '' },
    opening: [''],
    closing: [''],
  }
}

describe('srcset galeri undangan', () => {
  it('contentToInvitationData mempertahankan srcset tiap foto', () => {
    const data = contentToInvitationData(contentWithGallery())

    expect(data.gallery[0]?.src).toBe('/invitations/tyas-alfian/IMG_9288-1.webp')
    expect(data.gallery[0]?.srcset).toContain('-480.webp 480w')
    expect(data.gallery[0]?.srcset).toContain('-960.webp 960w')
  })

  it('view model Azure Garden meneruskan srcset ke komponen galeri', () => {
    const view = buildAzureGardenViewModel(contentToInvitationData(contentWithGallery()))

    expect(view.gallery).toHaveLength(1)
    expect(view.gallery[0]?.srcset).toContain('-480.webp 480w')
  })

  it('foto tanpa srcset tetap tampil memakai src penuh', () => {
    const content = contentWithGallery()
    content.gallery = [{ src: '/invitations/lama/foto.webp', alt: 'Foto lama' }]

    const view = buildAzureGardenViewModel(contentToInvitationData(content))

    expect(view.gallery[0]?.src).toBe('/invitations/lama/foto.webp')
    expect(view.gallery[0]?.srcset).toBeUndefined()
  })
})
