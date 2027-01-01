import type { CouplePerson, InvitationData } from '~/types/invitation'

/** Satu animasi masuk saat elemen terlihat (padanan tween GSAP `from` di source asli). */
export interface ScrollTween {
  selector: string
  from: Keyframe | ((index: number) => Keyframe)
  duration?: number
  delay?: (index: number) => number
  easing?: string
}

const pad = (value: number) => String(value).padStart(2, '0')

/** Logika bersama template hasil port: Harum & Ganny, Riyo & Lukma, Amalia & Fajar. */
export function useRecreatedTemplate(data: () => InvitationData) {
  const route = useRoute()
  const first = computed(() => data().couple.person1.shortName || data().couple.person1.name)
  const second = computed(() => data().couple.person2.shortName || data().couple.person2.name)
  const slug = computed(() => String(route.params.slug ?? ''))

  // Nama tamu dipasang setelah hidrasi karena halaman demo diprerender.
  const guestName = ref('')
  onMounted(() => {
    watch(() => route.query.to, (value) => {
      guestName.value = typeof value === 'string' ? value.trim().slice(0, 120) : ''
    }, { immediate: true })
  })

  const { days, hours, minutes, seconds, ready, passed } = useCountdown(data().countdownTo)
  const countdown = computed(() => [
    { label: 'Hari', value: ready.value ? pad(days.value) : '00' },
    { label: 'Jam', value: ready.value ? pad(hours.value) : '00' },
    { label: 'Menit', value: ready.value ? pad(minutes.value) : '00' },
    { label: 'Detik', value: ready.value ? pad(seconds.value) : '00' },
  ])

  const eventDate = computed(() => {
    const date = new Date(data().countdownTo)
    if (!Number.isFinite(date.getTime())) {
      return { weekday: '', day: '', month: data().dateLabel, year: '', dotted: data().shortDateLabel }
    }
    const parts = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta', weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
    }).formatToParts(date)
    const part = (type: string) => parts.find(item => item.type === type)?.value ?? ''
    return {
      weekday: part('weekday'),
      day: part('day'),
      month: part('month'),
      year: part('year'),
      dotted: data().shortDateLabel,
    }
  })

  const mapsUrl = computed(() => data().venue.mapsUrl
    || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${data().venue.name} ${data().venue.address}`)}`)
  const mapsEmbedUrl = computed(() => data().venue.mapsUrl.includes('/maps/embed')
    ? data().venue.mapsUrl
    : `https://maps.google.com/maps?q=${encodeURIComponent(`${data().venue.name} ${data().venue.address}`)}&output=embed`)

  /** Memecah "Putri Pertama dari Bapak A & Ibu B" menjadi baris hubungan dan nama orang tua. */
  function parentsOf(person: CouplePerson, fallback: 'pria' | 'wanita') {
    const child = (person.gender ?? fallback) === 'pria' ? 'Putra' : 'Putri'
    const text = person.parents.replace('Putra/Putri', child)
    const match = text.match(/^(.*?\bdari)\s+(.*)$/i)
    return match ? { relation: match[1]!, names: match[2]! } : { relation: '', names: text }
  }

  return { first, second, slug, guestName, countdown, passed, eventDate, mapsUrl, mapsEmbedUrl, parentsOf }
}

/** Pemutar musik: tombol jeda/putar, pilihan lagu, dan jeda saat tab disembunyikan. */
export function useTemplateMusic(data: () => InvitationData) {
  const audio = ref<HTMLAudioElement | null>(null)
  const playing = ref(false)
  const tracks = computed(() => {
    const list = data().musicTracks ?? []
    if (list.length) return list
    return data().musicUrl ? [{ title: 'Musik Undangan', artist: '', src: data().musicUrl! }] : []
  })
  const index = ref(0)
  const track = computed(() => tracks.value[index.value] ?? tracks.value[0])
  let resume = false

  async function play() {
    if (!audio.value || !track.value) return
    audio.value.volume = 0.5
    try { await audio.value.play() }
    catch { playing.value = false }
  }
  function pause() { audio.value?.pause() }
  function toggle() { if (playing.value) pause(); else void play() }
  async function select(next: number) {
    index.value = next
    await nextTick()
    await play()
  }
  function onVisibility() {
    if (document.hidden) { resume = playing.value; pause() }
    else if (resume) void play()
  }
  onMounted(() => document.addEventListener('visibilitychange', onVisibility))
  onUnmounted(() => { document.removeEventListener('visibilitychange', onVisibility); pause() })

  return { audio, playing, tracks, track, index, play, pause, toggle, select }
}

/** Sampul layar penuh: kunci scroll sampai undangan dibuka. */
export function useTemplateCover(onOpen: () => void, duration: number) {
  const opening = ref(false)
  const opened = ref(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  let previous = ''

  onMounted(() => {
    previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  })
  onUnmounted(() => {
    if (timer) clearTimeout(timer)
    document.body.style.overflow = previous
  })

  function open() {
    if (opening.value) return
    opening.value = true
    window.scrollTo({ top: 0, behavior: 'instant' })
    onOpen()
    timer = setTimeout(() => {
      opened.value = true
      document.body.style.overflow = previous
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : duration)
  }

  return { opening, opened, open }
}

/** Menjalankan animasi masuk sekali saat elemen terlihat di layar. */
export function useScrollTweens(root: Ref<HTMLElement | null>, tweens: ScrollTween[]) {
  let observer: IntersectionObserver | undefined

  onMounted(() => {
    if (!root.value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const pending = new Map<Element, () => void>()
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        pending.get(entry.target)?.()
        observer?.unobserve(entry.target)
      }
    }, { threshold: 0.12 })

    for (const tween of tweens) {
      root.value.querySelectorAll<HTMLElement>(tween.selector).forEach((el, index) => {
        const from = typeof tween.from === 'function' ? tween.from(index) : tween.from
        // Keyframe ditahan di posisi awal sampai elemen terlihat.
        const animation = el.animate([from, {}], {
          duration: tween.duration ?? 1000,
          delay: tween.delay?.(index) ?? 0,
          easing: tween.easing ?? 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'backwards',
        })
        animation.pause()
        pending.set(el, () => animation.play())
        observer!.observe(el)
      })
    }
  })
  onUnmounted(() => observer?.disconnect())
}

/** Ucapan & kehadiran: tersambung ke API RSVP, mode lokal untuk demo/pratinjau. */
export function useTemplateWishes(data: () => InvitationData, slug: () => string) {
  const rsvp = useInvitationRsvp({ slug, fallback: () => data().wishes })
  const form = reactive({ name: '', message: '', attendance: '' as '' | 'hadir' | 'tidak_hadir' | 'ragu' })
  const error = ref('')
  const sent = ref(false)
  onMounted(() => void rsvp.load())

  async function send() {
    error.value = ''
    sent.value = false
    const guestName = form.name.trim()
    const message = form.message.trim()
    if (!guestName || !message || !form.attendance) {
      error.value = 'Lengkapi nama, ucapan, dan konfirmasi kehadiran.'
      return
    }
    const ok = await rsvp.submit({ guestName, message, attendance: form.attendance, guestCount: form.attendance === 'hadir' ? 1 : 0 })
    if (!ok) {
      error.value = rsvp.submitError.value || 'Ucapan gagal dikirim. Coba lagi.'
      return
    }
    Object.assign(form, { name: '', message: '', attendance: '' })
    sent.value = true
  }

  return { ...rsvp, form, error, sent, send }
}

export function timeAgo(value: string): string {
  const diff = Math.floor((Date.now() - new Date(value).getTime()) / 1000)
  if (diff < 60) return 'Baru saja'
  if (diff < 3600) return `${Math.floor(diff / 60)} menit lalu`
  if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`
  if (diff < 2592000) return `${Math.floor(diff / 86400)} hari lalu`
  if (diff < 31536000) return `${Math.floor(diff / 2592000)} bulan lalu`
  return `${Math.floor(diff / 31536000)} tahun lalu`
}
