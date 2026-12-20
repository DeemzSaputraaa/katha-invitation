import type {
  CouplePerson,
  GiftAccount,
  InvitationData,
  InvitationEventItem,
  InvitationVideo,
  StoryItem,
} from '~/types/invitation'

/**
 * Adapter data khusus Azure Garden.
 *
 * Template tidak membaca JSON mentah dan tidak pernah menyimpan konten
 * pelanggan. Semua nilai di sini diturunkan dari `InvitationData` yang sudah
 * dipetakan dari snapshot publik / draft preview admin.
 */

export type AzureGardenRole = 'pria' | 'wanita'

export interface AzureGardenPerson {
  /** Gender mempelai; dipakai template untuk label "The Groom/The Bride". */
  role: AzureGardenRole
  name: string
  shortName: string
  initial: string
  photo: string
  parentLine: string
  instagramUrl: string | null
  instagramLabel: string | null
}

export interface AzureGardenEvent {
  title: string
  date: string
  time: string
  venue: string
  address: string
  mapsUrl: string | null
}

export interface AzureGardenStory {
  year: string
  title: string
  text: string
  photo: string
}

export interface AzureGardenVideo {
  src: string
  title: string
  poster: string
  embedUrl: string | null
}

export interface AzureGardenGift {
  bank: string
  number: string
  name: string
}

export interface AzureGardenWish {
  name: string
  message: string
}

export interface AzureGardenViewModel {
  couple: {
    first: AzureGardenPerson
    second: AzureGardenPerson
    initials: string
  }
  events: AzureGardenEvent[]
  gallery: Array<{ src: string, alt: string, srcset?: string }>
  story: AzureGardenStory[]
  gifts: AzureGardenGift[]
  wishes: AzureGardenWish[]
  video: AzureGardenVideo | null
  giftAddress: InvitationData['giftAddress'] | null
  venueMapsUrl: string | null
  hasCountdown: boolean
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

export function sanitizeGuestName(value: unknown): string {
  if (typeof value !== 'string') {
    return ''
  }

  const cleaned = Array.from(value)
    .map(char => (char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127 ? ' ' : char))
    .join('')

  return cleaned
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120)
}

export function safeHttpUrl(value: string | undefined | null): string | null {
  const raw = value?.trim()

  if (!raw) {
    return null
  }

  try {
    const url = new URL(raw)
    return /^https?:$/.test(url.protocol) ? url.toString() : null
  }
  catch {
    return null
  }
}

export function normalizeInstagram(value: string | undefined | null): { url: string, label: string } | null {
  const raw = value?.trim()

  if (!raw) {
    return null
  }

  const direct = safeHttpUrl(raw)

  if (direct) {
    try {
      const url = new URL(direct)
      const host = url.hostname.replace(/^www\./, '')

      if (host === 'instagram.com' || host === 'instagr.am') {
        const handle = url.pathname.split('/').filter(Boolean)[0] ?? ''
        return handle ? { url: `https://instagram.com/${handle}`, label: `@${handle}` } : null
      }
    }
    catch {
      return null
    }

    return null
  }

  const handle = raw
    .replace(/^@/, '')
    .replace(/^instagram\.com\//i, '')
    .replace(/\/+$/, '')

  if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) {
    return null
  }

  return { url: `https://instagram.com/${handle}`, label: `@${handle}` }
}

export function formatAzureDate(value: string): string {
  const raw = value?.trim()

  if (!raw) {
    return ''
  }

  if (!ISO_DATE.test(raw)) {
    return raw
  }

  const date = new Date(`${raw}T00:00:00+07:00`)

  if (Number.isNaN(date.getTime())) {
    return raw
  }

  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date)
}

export function formatAzureTime(event: Pick<InvitationEventItem, 'time' | 'startTime' | 'endTime'>): string {
  const start = event.startTime?.trim()
  const end = event.endTime?.trim()
  const raw = start ? (end ? `${start} – ${end}` : start) : event.time?.trim() ?? ''

  if (!raw) {
    return ''
  }

  const dotted = raw.replace(/(\d{1,2}):(\d{2})/g, '$1.$2')
  return /\bWIB\b/i.test(dotted) ? dotted : `${dotted} WIB`
}

function parentLine(person: CouplePerson, role: AzureGardenRole): string {
  const father = person.fatherName?.trim()
  const mother = person.motherName?.trim()
  const prefix = role === 'pria' ? 'Putra dari' : 'Putri dari'

  if (father && mother) {
    return `${prefix} Bapak ${father} & Ibu ${mother}`
  }

  if (father) {
    return `${prefix} Bapak ${father}`
  }

  if (mother) {
    return `${prefix} Ibu ${mother}`
  }

  return person.parents?.trim() ?? ''
}

function toPerson(person: CouplePerson, role: AzureGardenRole): AzureGardenPerson {
  const name = person.name?.trim() ?? ''
  const shortName = person.shortName?.trim() || name.split(/\s+/)[0] || ''
  const instagram = normalizeInstagram(person.instagram)

  return {
    role,
    name,
    shortName,
    initial: (shortName.charAt(0) || name.charAt(0) || '?').toUpperCase(),
    photo: person.photo?.trim() ?? '',
    parentLine: parentLine(person, role),
    instagramUrl: instagram?.url ?? null,
    instagramLabel: instagram?.label ?? null,
  }
}

function toEvent(event: InvitationEventItem, fallbackMapsUrl: string | null): AzureGardenEvent {
  return {
    title: event.title?.trim() ?? '',
    date: formatAzureDate(event.date ?? ''),
    time: formatAzureTime(event),
    venue: event.venue?.trim() ?? '',
    address: event.address?.trim() ?? '',
    mapsUrl: safeHttpUrl(event.mapsUrl) ?? fallbackMapsUrl,
  }
}

function toVideo(video: InvitationVideo | undefined): AzureGardenVideo | null {
  const src = video?.src?.trim()

  if (!src) {
    return null
  }

  return {
    src,
    title: video?.title?.trim() ?? '',
    poster: video?.poster?.trim() ?? '',
    embedUrl: resolveEmbedUrl(src),
  }
}

export function resolveEmbedUrl(src: string): string | null {
  let url: URL

  try {
    url = new URL(src)
  }
  catch {
    return null
  }

  if (!/^https?:$/.test(url.protocol)) {
    return null
  }

  const host = url.hostname.replace(/^www\./, '')

  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0]
    return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null
  }

  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
    const id = url.searchParams.get('v') ?? url.pathname.match(/\/(?:embed|shorts)\/([^/?#]+)/)?.[1]
    return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null
  }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = url.pathname.split('/').filter(segment => /^\d+$/.test(segment))[0]
    return id ? `https://player.vimeo.com/video/${id}` : null
  }

  return null
}

function toStory(story: StoryItem): AzureGardenStory {
  return {
    year: story.year?.trim() ?? '',
    title: story.title?.trim() ?? '',
    text: story.text?.trim() ?? '',
    photo: story.photo?.trim() ?? '',
  }
}

function toGift(gift: GiftAccount): AzureGardenGift {
  return {
    bank: gift.bank?.trim() ?? '',
    number: gift.number?.trim() ?? '',
    name: gift.name?.trim() ?? '',
  }
}

/**
 * Menentukan gender tiap mempelai.
 *
 * Field `gender` pada data customer adalah sumber utama; bila kosong (data
 * lama), urutan dipertahankan seperti konvensi sebelumnya: person1 = pria,
 * person2 = wanita.
 */
export function resolveCoupleRoles(
  person1: Pick<CouplePerson, 'gender'>,
  person2: Pick<CouplePerson, 'gender'>,
): [AzureGardenRole, AzureGardenRole] {
  const genderOf = (person: Pick<CouplePerson, 'gender'>): AzureGardenRole | null =>
    person.gender === 'pria' || person.gender === 'wanita' ? person.gender : null

  const first = genderOf(person1)
  const second = genderOf(person2)

  if (first && second) {
    return [first, second]
  }

  if (first) {
    return [first, first === 'pria' ? 'wanita' : 'pria']
  }

  if (second) {
    return [second === 'pria' ? 'wanita' : 'pria', second]
  }

  return ['pria', 'wanita']
}

export function buildAzureGardenViewModel(
  data: InvitationData,
): AzureGardenViewModel {
  const venueMapsUrl = safeHttpUrl(data.venue?.mapsUrl)
  const gifts = (data.gifts ?? []).map(toGift).filter(gift => gift.bank || gift.number)
  const wishList = (data.wishes ?? []).filter(wish => wish.name?.trim() || wish.message?.trim())
  const giftAddress = data.giftAddress
    && (data.giftAddress.name?.trim() || data.giftAddress.address?.trim())
    ? data.giftAddress
    : null

  const videoIndex = Math.max(0, Number(data.activeVideoIndex) || 0)
  const activeVideo = data.videos?.[videoIndex] ?? data.videos?.[0]

  const [firstRole, secondRole] = resolveCoupleRoles(data.couple.person1, data.couple.person2)
  const first = toPerson(data.couple.person1, firstRole)
  const second = toPerson(data.couple.person2, secondRole)

  return {
    couple: {
      first,
      second,
      initials: `${first.initial}${second.initial}`,
    },
    events: (data.events ?? [])
      .filter(event => event.title?.trim() || event.date?.trim() || event.venue?.trim())
      .map(event => toEvent(event, venueMapsUrl)),
    gallery: (data.gallery ?? []).filter(item => item.src?.trim()),
    story: (data.story ?? []).map(toStory).filter(item => item.title || item.text || item.photo),
    gifts,
    wishes: wishList,
    video: toVideo(activeVideo),
    giftAddress,
    venueMapsUrl,
    hasCountdown: Boolean(data.countdownTo) && !Number.isNaN(Date.parse(data.countdownTo)),
  }
}

export function guestFromQuery(value: unknown, fallback = 'Tamu Undangan'): string {
  return sanitizeGuestName(value) || fallback
}
