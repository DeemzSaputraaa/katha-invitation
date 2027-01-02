import { describe, expect, it } from 'vitest'
import {
  buildGuestLink,
  buildGuestMessage,
  normalizePhone,
  parseGuestLines,
} from '../../app/utils/guest-links'

describe('guest links', () => {
  it('menormalkan nomor Indonesia ke format wa.me', () => {
    expect(normalizePhone('0812-3456-7890')).toBe('6281234567890')
    expect(normalizePhone('+62 812 3456 7890')).toBe('6281234567890')
    expect(normalizePhone('81234567890')).toBe('6281234567890')
    expect(normalizePhone('+81 90 1234 5678')).toBe('819012345678')
    expect(normalizePhone('S.Pd')).toBe('')
    expect(normalizePhone('123')).toBe('')
  })

  it('memisahkan nama dan nomor tanpa merusak gelar', () => {
    expect(parseGuestLines('Andi, S.Pd, 081234567890\nIbu  Sari, M.Pd\n\nBudi\t081234567891\r\nBudi; 081234567891')).toEqual([
      { name: 'Andi, S.Pd', phone: '6281234567890' },
      { name: 'Ibu Sari, M.Pd', phone: '' },
      { name: 'Budi', phone: '6281234567891' },
    ])
  })

  it('membuat tautan yang bisa dibaca kembali utuh', () => {
    const name = 'Bapak Andi & Keluarga (100%) #1'
    const url = new URL(buildGuestLink('https://katha.web.id/', 'budi-sinta', name))
    expect(url.pathname).toBe('/budi-sinta')
    expect(url.searchParams.get('to')).toBe(name)
  })

  it('mengisi pesan tanpa mengganti placeholder di dalam nama tamu', () => {
    expect(buildGuestMessage('{nama} {link} {pasangan} {nama}', { nama: '{link}$&', pasangan: 'B & S', link: 'URL' }))
      .toBe('{link}$& URL B & S {link}$&')
  })
})
