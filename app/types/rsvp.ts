/**
 * Kontrak RSVP antara halaman undangan dan API.
 *
 * Tiga status kehadiran disediakan agar tamu yang belum memutuskan tetap bisa
 * mengirim ucapan tanpa memilih hadir/tidak hadir.
 */
export type RsvpAttendance = 'hadir' | 'tidak_hadir' | 'ragu'

export interface RsvpItem {
  id: string
  guestName: string
  message: string
  attendance: RsvpAttendance
  /** Jumlah tamu yang hadir termasuk pengirim; 0 bila tidak hadir/ragu. */
  guestCount: number
  createdAt: string
}

export interface RsvpSummary {
  hadir: number
  tidakHadir: number
  ragu: number
  total: number
}

export interface RsvpFeedPayload {
  items: RsvpItem[]
  summary: RsvpSummary
  nextCursor: string | null
}

export interface RsvpSubmitPayload {
  guestName: string
  message: string
  attendance: RsvpAttendance
  /** Opsional agar template lama tanpa input jumlah tamu tetap kompatibel. */
  guestCount?: number
}

/** Baris ucapan untuk moderasi di admin (termasuk yang disembunyikan). */
export interface AdminRsvpItem extends RsvpItem {
  isVisible: boolean
  invitation: {
    id: string
    slug: string
    title: string
  }
}

export interface AdminRsvpListPayload {
  items: AdminRsvpItem[]
  summary: RsvpSummary
  hidden: number
}

/** Satu halaman meja moderasi lintas undangan + angka agregat. */
export interface AdminRsvpFeedPayload {
  items: AdminRsvpItem[]
  totals: {
    total: number
    visible: number
    hidden: number
    hadir: number
    tidakHadir: number
    ragu: number
  }
}

/** Label yang dipakai konsisten di feed tamu maupun tabel admin. */
export const RSVP_ATTENDANCE_LABEL: Record<RsvpAttendance, string> = {
  hadir: 'Hadir',
  tidak_hadir: 'Tidak hadir',
  ragu: 'Masih ragu',
}

/**
 * Jarak waktu dalam bahasa Indonesia. Dipakai feed ucapan supaya tamu melihat
 * "3 hari lalu" alih-alih tanggal mentah.
 */
export function formatRsvpRelativeTime(value: string, now = Date.now()): string {
  const timestamp = Date.parse(value)

  if (Number.isNaN(timestamp)) {
    return ''
  }

  const diffSeconds = Math.max(0, Math.round((now - timestamp) / 1000))

  if (diffSeconds < 60) {
    return 'baru saja'
  }

  const minutes = Math.floor(diffSeconds / 60)
  if (minutes < 60) {
    return `${minutes} menit lalu`
  }

  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    return `${hours} jam lalu`
  }

  const days = Math.floor(hours / 24)
  if (days < 30) {
    return `${days} hari lalu`
  }

  const months = Math.floor(days / 30)
  if (months < 12) {
    return `${months} bulan lalu`
  }

  return `${Math.floor(months / 12)} tahun lalu`
}
