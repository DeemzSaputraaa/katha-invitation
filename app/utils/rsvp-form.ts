import type { RsvpAttendance, RsvpSubmitPayload } from '~/types/rsvp'

export interface RsvpFormValues {
  guestName: string
  message: string
  attendance: RsvpAttendance | ''
}

export interface RsvpFormFieldErrors {
  guestName?: string
}

export interface RsvpFormValidationResult {
  valid: boolean
  fieldErrors: RsvpFormFieldErrors
  formError: string
  payload: RsvpSubmitPayload | null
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
 *
 * Konfirmasi kehadiran hanya berisi status (hadir / tidak hadir / masih ragu).
 * Jumlah tamu tidak lagi ditanyakan ke tamu — kolom `guestCount` di API tetap
 * ada (default 1 untuk hadir) agar data & integrasi lama tidak rusak.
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

  if (!guestName) {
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
    },
  }
}
