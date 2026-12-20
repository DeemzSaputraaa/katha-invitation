import { describe, expect, it } from 'vitest'
import {
  attendanceFromLegacyLabel,
  validateRsvpForm,
} from '../../app/utils/rsvp-form'

/**
 * Regression test form RSVP Azure Garden (Hadir / Tidak hadir / Masih ragu).
 *
 * Aturan yang dijaga:
 * - nama wajib, status wajib dipilih;
 * - form tamu hanya mengirim status kehadiran (tanpa jumlah tamu);
 * - payload tidak membawa `guestCount` (server memakai default 1 untuk hadir).
 */
describe('validasi form RSVP Azure', () => {
  it('menerima hadir tanpa jumlah tamu', () => {
    const result = validateRsvpForm({
      guestName: '  Rina  ',
      message: '  Selamat ya!  ',
      attendance: 'hadir',
    })

    expect(result.valid).toBe(true)
    expect(result.fieldErrors).toEqual({})
    expect(result.payload).toEqual({
      guestName: 'Rina',
      message: 'Selamat ya!',
      attendance: 'hadir',
    })
  })

  it('menerima tidak hadir dan masih ragu dengan payload yang sama', () => {
    for (const attendance of ['tidak_hadir', 'ragu'] as const) {
      const result = validateRsvpForm({
        guestName: 'Sari',
        message: '',
        attendance,
      })

      expect(result.valid).toBe(true)
      expect(result.payload).toEqual({
        guestName: 'Sari',
        message: '',
        attendance,
      })
    }
  })

  it('mewajibkan nama untuk ketiga status', () => {
    for (const attendance of ['hadir', 'tidak_hadir', 'ragu'] as const) {
      const result = validateRsvpForm({
        guestName: '   ',
        message: '',
        attendance,
      })

      expect(result.valid).toBe(false)
      expect(result.fieldErrors.guestName).toBeTruthy()
    }
  })

  it('mewajibkan status kehadiran dipilih', () => {
    const result = validateRsvpForm({
      guestName: 'Rina',
      message: '',
      attendance: '',
    })

    expect(result.valid).toBe(false)
    expect(result.formError).toBe('Pilih dulu apakah Anda bisa hadir.')
    expect(result.payload).toBeNull()
  })
})

/**
 * Form RSVP bersama (Aurelia/Florena/Rosalia) memakai label lama. Pemetaan ke
 * kontrak API harus tetap benar agar tamu tidak salah tercatat kehadirannya.
 */
describe('pemetaan label form RSVP lama', () => {
  it('memetakan ketiga label ke status kontrak API', () => {
    expect(attendanceFromLegacyLabel('Hadir')).toBe('hadir')
    expect(attendanceFromLegacyLabel('Ragu')).toBe('ragu')
    expect(attendanceFromLegacyLabel('Berhalangan')).toBe('tidak_hadir')
  })

  it('menganggap label kosong atau tidak dikenal sebagai belum dipilih', () => {
    expect(attendanceFromLegacyLabel('')).toBe('')
    expect(attendanceFromLegacyLabel('Mungkin')).toBe('')
    expect(attendanceFromLegacyLabel('hadir')).toBe('')
  })
})
