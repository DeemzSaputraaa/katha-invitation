import type { InvitationContent } from '../../database/schema'

type CouplePerson = InvitationContent['couple']['person1']
type InvitationEvent = InvitationContent['events'][number]

/**
 * Menyusun field `parents` yang dipakai template lama dari nama ayah/ibu.
 * Admin mengisi nama orang tua secara terpisah agar data lebih terstruktur.
 */
export function composeParents(person: Pick<CouplePerson, 'fatherName' | 'motherName'>): string {
  const father = person.fatherName?.trim()
  const mother = person.motherName?.trim()

  if (father && mother) {
    return `Putra/Putri dari Bpk. ${father} & Ibu ${mother}`
  }

  if (father) {
    return `Putra/Putri dari Bpk. ${father}`
  }

  if (mother) {
    return `Putra/Putri dari Ibu ${mother}`
  }

  return ''
}

/** Menyusun label waktu yang dipakai template dari jam mulai/selesai. */
export function composeEventTime(event: Pick<InvitationEvent, 'startTime' | 'endTime' | 'time'>): string {
  const start = event.startTime?.trim()
  const end = event.endTime?.trim()

  if (start && end) {
    return `${start} – ${end}`
  }

  if (start) {
    return start
  }

  return event.time?.trim() ?? ''
}

export function formatIndonesianDate(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date)
}

export function formatShortDate(date: Date): string {
  const parts = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).formatToParts(date)

  const get = (type: string) => parts.find(part => part.type === type)?.value ?? ''
  return `${get('day')} . ${get('month')} . ${get('year')}`
}

/** Konten awal untuk undangan baru; tidak berisi data customer hardcoded. */
export function createDefaultInvitationContent(): InvitationContent {
  return {
    greeting: 'Assalamu’alaikum warahmatullahi wabarakatuh',
    invitationLabel: 'The Wedding Of',
    couple: {
      person1: {
        name: '',
        shortName: '',
        gender: '',
        parents: '',
        fatherName: '',
        motherName: '',
        instagram: '',
        photo: '',
      },
      person2: {
        name: '',
        shortName: '',
        gender: '',
        parents: '',
        fatherName: '',
        motherName: '',
        instagram: '',
        photo: '',
      },
    },
    coverImage: '',
    leftCoverImage: '',
    heroImage: '',
    heroSlides: [],
    closingImage: '',
    musicUrl: '',
    backgroundVideo: '',
    dateLabel: '',
    shortDateLabel: '',
    countdownTo: '',
    venue: {
      name: '',
      address: '',
      mapsUrl: '',
    },
    events: [
      {
        title: 'Akad Nikah',
        date: '',
        time: '',
        startTime: '',
        endTime: '',
        venue: '',
        address: '',
        mapsUrl: '',
      },
      {
        title: 'Resepsi',
        date: '',
        time: '',
        startTime: '',
        endTime: '',
        venue: '',
        address: '',
        mapsUrl: '',
      },
    ],
    story: [],
    gallery: [],
    videos: [],
    activeVideoIndex: 0,
    gifts: [],
    verse: {
      source: '',
      text: '',
    },
    giftAddress: {
      name: '',
      phone: '',
      address: '',
    },
    opening: [''],
    closing: [''],
  }
}

/**
 * Menormalkan konten hasil validasi: field turunan (`parents`, `time`) dan
 * label tanggal disusun ulang agar preview & template lama tetap konsisten.
 */
export function normalizeInvitationContent(content: InvitationContent): InvitationContent {
  const normalized: InvitationContent = {
    ...content,
    couple: {
      person1: {
        ...content.couple.person1,
        parents: composeParents(content.couple.person1),
      },
      person2: {
        ...content.couple.person2,
        parents: composeParents(content.couple.person2),
      },
    },
    events: content.events.map(event => ({
      ...event,
      time: composeEventTime(event),
    })),
    heroSlides: content.heroSlides?.length
      ? content.heroSlides
      : content.gallery.slice(0, 5).map(item => ({ src: item.src, alt: item.alt })),
    heroImage: content.heroImage ?? '',
    leftCoverImage: content.leftCoverImage ?? '',
    closingImage: content.closingImage || content.coverImage,
    story: content.story.map(item => ({ ...item })),
    gallery: content.gallery.map(item => ({ ...item })),
    videos: content.videos?.map(item => ({ ...item })) ?? [],
    gifts: content.gifts.map(item => ({ ...item })),
    opening: content.opening.filter(line => line.trim().length > 0),
    closing: content.closing.filter(line => line.trim().length > 0),
  }

  return normalized
}
