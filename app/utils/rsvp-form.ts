import type { RsvpAttendance, RsvpSubmitPayload } from '~/types/rsvp'

/** Batas jumlah tamu yang sama dengan kontrak validasi server. */
export const RSVP_GUEST_COUNT_MAX = 20

export interface RsvpFormValues {
  guestName: string
  message: string
  attendance: RsvpAttendance | ''
  guestCount: number
}

export interface RsvpFormFieldErrors {
  guestName?: string
  guestCount?: string
}

export interface RsvpFormValidationResult {
  valid: boolean
  fieldErrors: RsvpFormFieldErrors
  formError: string
  payload: RsvpSubmitPayload | null
}

/**
 * Status selain hadir tidak pernah membawa jumlah tamu. Nilai hadir selalu
 * dibulatkan ke 1–20 agar payload tetap sah walaupun input HTML dimanipulasi.
 */
export function normalizeGuestCount(attendance: RsvpAttendance | '', guestCount: number): number {
  if (attendance !== 'hadir') {
    return 0
  }

  const count = Math.trunc(Number(guestCount))

  if (!Number.isFinite(count)) {
    return 1
  }

  return Math.min(RSVP_GUEST_COUNT_MAX, Math.max(1, count))
}

/**
 * Memetakan label pilihan form RSVP lama (Aurelia/Florena/Rosalia) ke tiga
 * status kontrak API. Nilai kosong/tidak dikenal dianggap belum dipilih.
 */
export function attendanceFromLegacyLabel(label: string): RsvpAttendance | '' {
  if (label === 'Hadir') return 'hadir'
  if (label === 'Ragu') return 'ragu'
  if (label === 'Berhalangan') return 'tidak_hadir'
  return ''
}

/**
 * Validasi form RSVP Azure Garden. Fungsi murni ini dipakai bersama oleh
 * template dan regression test sehingga aturan tiga status tidak tersebar.
 */
export function validateRsvpForm(values: RsvpFormValues): RsvpFormValidationResult {
  const fieldErrors: RsvpFormFieldErrors = {}
  const guestName = values.guestName.trim()

  if (!guestName) {
    fieldErrors.guestName = 'Nama wajib diisi agar ucapan Anda dikenali.'
  }

  if (!values.attendance) {
    return {
      valid: false,
      fieldErrors,
      formError: 'Pilih dulu apakah Anda bisa hadir.',
      payload: null,
    }
  }

  if (values.attendance === 'hadir') {
    if (!Number.isInteger(values.guestCount) || values.guestCount < 1) {
      fieldErrors.guestCount = 'Jumlah tamu minimal 1 orang.'
    }
    else if (values.guestCount > RSVP_GUEST_COUNT_MAX) {
      fieldErrors.guestCount = `Jumlah tamu maksimal ${RSVP_GUEST_COUNT_MAX} orang.`
    }
  }

  if (!guestName || fieldErrors.guestCount) {
    return { valid: false, fieldErrors, formError: '', payload: null }
  }

  return {
    valid: true,
    fieldErrors,
    formError: '',
    payload: {
      guestName,
      message: values.message.trim(),
      attendance: values.attendance,
      // Server tetap menormalkan nilai ini; kontrak klien dibuat eksplisit.
      guestCount: normalizeGuestCount(values.attendance, values.guestCount),
    },
  }
}
