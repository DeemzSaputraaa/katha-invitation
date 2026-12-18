import { describe, expect, it } from 'vitest'
import {
  attendanceFromLegacyLabel,
  normalizeGuestCount,
  RSVP_GUEST_COUNT_MAX,
  validateRsvpForm,
} from '../../app/utils/rsvp-form'

/**
 * Regression test form RSVP Azure Garden (Hadir / Tidak hadir / Masih ragu).
 *
 * Aturan yang dijaga:
 * - hadir wajib jumlah tamu >= 1 (maks 20);
 * - tidak hadir dan ragu selalu mengirim guestCount 0;
 * - nama wajib, status wajib dipilih.
 */
describe('validasi form RSVP Azure', () => {
  it('menerima hadir dengan jumlah tamu valid', () => {
    const result = validateRsvpForm({
      guestName: '  Rina  ',
      message: '  Selamat ya!  ',
      attendance: 'hadir',
      guestCount: 3,
    })

    expect(result.valid).toBe(true)
    expect(result.fieldErrors).toEqual({})
    expect(result.payload).toEqual({
      guestName: 'Rina',
      message: 'Selamat ya!',
      attendance: 'hadir',
      guestCount: 3,
    })
  })

  it('menolak hadir dengan jumlah tamu 0 atau negatif', () => {
    for (const guestCount of [0, -1]) {
      const result = validateRsvpForm({
        guestName: 'Rina',
        message: '',
        attendance: 'hadir',
        guestCount,
      })

      expect(result.valid).toBe(false)
      expect(result.payload).toBeNull()
      expect(result.fieldErrors.guestCount).toBe('Jumlah tamu minimal 1 orang.')
    }
  })

  it('menolak hadir dengan jumlah tamu melebihi batas', () => {
    const result = validateRsvpForm({
      guestName: 'Rina',
      message: '',
      attendance: 'hadir',
      guestCount: RSVP_GUEST_COUNT_MAX + 1,
    })

    expect(result.valid).toBe(false)
    expect(result.fieldErrors.guestCount).toContain(String(RSVP_GUEST_COUNT_MAX))
  })

  it('tidak hadir selalu mengirim jumlah tamu 0', () => {
    const result = validateRsvpForm({
      guestName: 'Sari',
      message: '',
      attendance: 'tidak_hadir',
      guestCount: 4,
    })

    expect(result.valid).toBe(true)
    expect(result.payload).toEqual({
      guestName: 'Sari',
      message: '',
      attendance: 'tidak_hadir',
      guestCount: 0,
    })
  })

  it('masih ragu selalu mengirim jumlah tamu 0', () => {
    const result = validateRsvpForm({
      guestName: 'Dimas',
      message: 'Semoga bisa datang.',
      attendance: 'ragu',
      guestCount: 2,
    })

    expect(result.valid).toBe(true)
    expect(result.payload).toEqual({
      guestName: 'Dimas',
      message: 'Semoga bisa datang.',
      attendance: 'ragu',
      guestCount: 0,
    })
  })

  it('mewajibkan nama untuk ketiga status', () => {
    for (const attendance of ['hadir', 'tidak_hadir', 'ragu'] as const) {
      const result = validateRsvpForm({
        guestName: '   ',
        message: '',
        attendance,
        guestCount: 1,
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
      guestCount: 1,
    })

    expect(result.valid).toBe(false)
    expect(result.formError).toBe('Pilih dulu apakah Anda bisa hadir.')
    expect(result.payload).toBeNull()
  })

  it('menormalkan jumlah tamu ke rentang 1–20 hanya untuk hadir', () => {
    expect(normalizeGuestCount('hadir', 0)).toBe(1)
    expect(normalizeGuestCount('hadir', 2.9)).toBe(2)
    expect(normalizeGuestCount('hadir', 99)).toBe(RSVP_GUEST_COUNT_MAX)
    expect(normalizeGuestCount('hadir', Number.NaN)).toBe(1)
    expect(normalizeGuestCount('tidak_hadir', 5)).toBe(0)
    expect(normalizeGuestCount('ragu', 5)).toBe(0)
    expect(normalizeGuestCount('', 5)).toBe(0)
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
