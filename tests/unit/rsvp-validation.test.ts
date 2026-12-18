import { describe, expect, it } from 'vitest'
import { createRsvpBodySchema } from '../../server/utils/rsvp/validation'

describe('validasi RSVP publik', () => {
  it('menerima tiga status kehadiran, termasuk ragu', () => {
    for (const attendance of ['hadir', 'tidak_hadir', 'ragu']) {
      expect(createRsvpBodySchema.safeParse({
        guestName: 'Tamu',
        attendance,
      }).success).toBe(true)
    }
  })

  it('memberi nilai awal jumlah tamu 1 dan menerima angka dari form', () => {
    const withoutCount = createRsvpBodySchema.parse({
      guestName: 'Tamu',
      attendance: 'hadir',
    })

    expect(withoutCount.guestCount).toBe(1)

    const fromForm = createRsvpBodySchema.parse({
      guestName: 'Tamu',
      attendance: 'hadir',
      guestCount: '3',
    })

    expect(fromForm.guestCount).toBe(3)
  })

  it('menolak jumlah tamu di luar 0–20 atau bukan bilangan bulat', () => {
    for (const guestCount of [-1, 21, 2.5]) {
      expect(createRsvpBodySchema.safeParse({
        guestName: 'Tamu',
        attendance: 'hadir',
        guestCount,
      }).success).toBe(false)
    }
  })

  it('tamu yang hadir wajib membawa minimal 1 orang', () => {
    expect(createRsvpBodySchema.safeParse({
      guestName: 'Tamu',
      attendance: 'hadir',
      guestCount: 0,
    }).success).toBe(false)

    expect(createRsvpBodySchema.safeParse({
      guestName: 'Tamu',
      attendance: 'tidak_hadir',
      guestCount: 0,
    }).success).toBe(true)

    expect(createRsvpBodySchema.safeParse({
      guestName: 'Tamu',
      attendance: 'ragu',
      guestCount: 0,
    }).success).toBe(true)
  })

  it('menolak status yang tidak dikenal dan field tambahan', () => {
    expect(createRsvpBodySchema.safeParse({
      guestName: 'Tamu',
      attendance: 'mungkin',
    }).success).toBe(false)

    expect(createRsvpBodySchema.safeParse({
      guestName: 'Tamu',
      attendance: 'hadir',
      role: 'admin',
    }).success).toBe(false)
  })
})
