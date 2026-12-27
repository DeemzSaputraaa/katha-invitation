import type { AdminInvitationContent } from '~/types/admin'
import type { InvitationData } from '~/types/invitation'

/**
 * Mengubah konten JSONB (draft/publik) menjadi bentuk `InvitationData` yang
 * dipakai komponen template. Field yang hanya relevan untuk admin
 * (mis. foto love story) dibuang, dan `wishes` diberi default kosong karena
 * ucapan tamu tidak disimpan pada snapshot undangan.
 */
export function contentToInvitationData(content: AdminInvitationContent): InvitationData {
  return {
    greeting: content.greeting,
    invitationLabel: content.invitationLabel,
    couple: {
      person1: {
        name: content.couple.person1.name,
        shortName: content.couple.person1.shortName,
        gender: content.couple.person1.gender === 'pria' || content.couple.person1.gender === 'wanita'
          ? content.couple.person1.gender
          : undefined,
        parents: content.couple.person1.parents,
        fatherName: content.couple.person1.fatherName,
        motherName: content.couple.person1.motherName,
        instagram: content.couple.person1.instagram,
        photo: content.couple.person1.photo,
      },
      person2: {
        name: content.couple.person2.name,
        shortName: content.couple.person2.shortName,
        gender: content.couple.person2.gender === 'pria' || content.couple.person2.gender === 'wanita'
          ? content.couple.person2.gender
          : undefined,
        parents: content.couple.person2.parents,
        fatherName: content.couple.person2.fatherName,
        motherName: content.couple.person2.motherName,
        instagram: content.couple.person2.instagram,
        photo: content.couple.person2.photo,
      },
    },
    coverImage: content.coverImage,
    leftCoverImage: content.leftCoverImage ?? '',
    heroImage: content.heroImage ?? '',
    heroSlides: content.heroSlides ?? [],
    closingImage: content.closingImage,
    musicUrl: content.musicUrl,
    musicTracks: content.musicTracks ?? [],
    dateLabel: content.dateLabel,
    shortDateLabel: content.shortDateLabel,
    countdownTo: content.countdownTo,
    venue: {
      name: content.venue.name,
      address: content.venue.address,
      mapsUrl: content.venue.mapsUrl,
    },
    events: (content.events ?? []).map(event => ({
      title: event.title,
      date: event.date,
      time: event.time,
      startTime: event.startTime,
      endTime: event.endTime,
      venue: event.venue,
      address: event.address,
      mapsUrl: event.mapsUrl,
    })),
    story: (content.story ?? []).map(story => ({
      year: story.year,
      title: story.title,
      text: story.text,
      photo: story.photo,
    })),
    gallery: (content.gallery ?? []).map(item => ({
      src: item.src,
      alt: item.alt,
      srcset: item.srcset,
    })),
    videos: (content.videos ?? []).map(video => ({
      src: video.src,
      title: video.title,
      poster: video.poster,
      type: video.type,
    })),
    activeVideoIndex: content.activeVideoIndex ?? 0,
    gifts: (content.gifts ?? []).map(gift => ({
      bank: gift.bank,
      number: gift.number,
      name: gift.name,
    })),
    wishes: [],
    verse: content.verse,
    giftAddress: content.giftAddress,
    opening: content.opening ?? [],
    closing: content.closing ?? [],
  }
}
