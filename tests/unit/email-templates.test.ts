import { describe, expect, it } from 'vitest'
import {
  renderAdminNotificationTemplate,
  renderResetPasswordTemplate,
  renderVerifyEmailTemplate,
} from '../../server/utils/email/templates'

/**
 * Unit test template email.
 *
 * Yang diuji bukan estetika, melainkan hal-hal yang bisa menyebabkan email
 * rusak atau bocor:
 * - escaping HTML pada nama pengguna;
 * - tautan CTA benar-benar memuat token;
 * - versi teks selalu tersedia;
 * - template admin tidak pernah memuat token/password;
 * - identitas Katha (warna & wordmark) benar-benar dipakai.
 */

const VERIFY_URL = 'https://katha.test/verifikasi-email?token=abc123token'
const RESET_URL = 'https://katha.test/reset-password?token=xyz789token'

describe('renderVerifyEmailTemplate', () => {
  const rendered = renderVerifyEmailTemplate({
    userName: 'Sinta Dewi',
    verifyUrl: VERIFY_URL,
    expiresInHours: 24,
  })

  it('mengembalikan html dan text', () => {
    expect(rendered.html).toContain('<!DOCTYPE html>')
    expect(rendered.text.length).toBeGreaterThan(0)
  })

  it('memuat wordmark dan palet Katha', () => {
    expect(rendered.html).toContain('Katha')
    // Oranye brand + hijau tua + krem dari main.css.
    expect(rendered.html).toContain('#c9480f')
    expect(rendered.html).toContain('#2e4b3c')
    expect(rendered.html).toContain('#f7edda')
  })

  it('memuat tautan verifikasi di tombol dan di teks cadangan', () => {
    // Dua kemunculan: href tombol dan tautan teks.
    const occurrences = rendered.html.split(VERIFY_URL).length - 1
    expect(occurrences).toBeGreaterThanOrEqual(2)
    expect(rendered.text).toContain(VERIFY_URL)
  })

  it('menyebut masa berlaku', () => {
    expect(rendered.html).toContain('24 jam')
    expect(rendered.text).toContain('24 jam')
  })

  it('menyapa pengguna dengan namanya', () => {
    expect(rendered.html).toContain('Sinta Dewi')
    expect(rendered.text).toContain('Sinta Dewi')
  })

  it('tetap berfungsi tanpa nama pengguna', () => {
    const withoutName = renderVerifyEmailTemplate({
      userName: null,
      verifyUrl: VERIFY_URL,
      expiresInHours: 24,
    })

    expect(withoutName.html).toContain('Halo,')
    expect(withoutName.text).toContain('Halo,')
  })

  it('meng-escape nama pengguna untuk mencegah HTML injection', () => {
    const malicious = renderVerifyEmailTemplate({
      userName: '<script>alert(1)</script>',
      verifyUrl: VERIFY_URL,
      expiresInHours: 24,
    })

    expect(malicious.html).not.toContain('<script>alert(1)</script>')
    expect(malicious.html).toContain('&lt;script&gt;')
  })

  it('meng-escape karakter khusus pada URL', () => {
    const withQuotes = renderVerifyEmailTemplate({
      userName: 'A',
      verifyUrl: 'https://katha.test/verify?token=a"onmouseover="alert(1)',
      expiresInHours: 1,
    })

    expect(withQuotes.html).not.toContain('onmouseover="alert(1)"')
    expect(withQuotes.html).toContain('&quot;')
  })

  it('memakai meta viewport agar responsif di ponsel', () => {
    expect(rendered.html).toContain('name="viewport"')
    expect(rendered.html).toContain('width=device-width')
  })

  it('memakai tabel dan inline style (kompatibel klien email)', () => {
    expect(rendered.html).toContain('role="presentation"')
    expect(rendered.html).toContain('style="')
    // Tidak boleh bergantung pada stylesheet eksternal.
    expect(rendered.html).not.toContain('<link rel="stylesheet"')
  })
})

describe('renderResetPasswordTemplate', () => {
  const rendered = renderResetPasswordTemplate({
    userName: 'Budi',
    resetUrl: RESET_URL,
    expiresInMinutes: 60,
  })

  it('memuat tautan reset di html dan teks', () => {
    expect(rendered.html).toContain(RESET_URL)
    expect(rendered.text).toContain(RESET_URL)
  })

  it('menyebut masa berlaku dalam menit', () => {
    expect(rendered.html).toContain('60 menit')
    expect(rendered.text).toContain('60 menit')
  })

  it('menjelaskan bahwa sesi lain akan diakhiri', () => {
    expect(rendered.html.toLowerCase()).toContain('sesi')
    expect(rendered.text.toLowerCase()).toContain('sesi')
  })

  it('tidak pernah memuat kata sandi apa pun', () => {
    // Tidak ada nilai password pada input; pastikan tidak ada placeholder
    // yang bisa disalahartikan sebagai password.
    expect(rendered.html).not.toMatch(/password\s*[:=]\s*\S+/i)
    expect(rendered.text).not.toMatch(/password\s*[:=]\s*\S+/i)
  })

  it('memberi tahu pengguna untuk mengabaikan bila bukan mereka', () => {
    expect(rendered.html.toLowerCase()).toContain('abaikan')
    expect(rendered.text.toLowerCase()).toContain('abaikan')
  })
})

describe('renderAdminNotificationTemplate', () => {
  const rendered = renderAdminNotificationTemplate({
    summary: 'Email staff berhasil diverifikasi',
    heading: 'Email staff terverifikasi',
    rows: [
      { label: 'Nama', value: 'Sinta Dewi' },
      { label: 'Email', value: 'sinta@example.com' },
      { label: 'Role', value: 'admin' },
    ],
    actionUrl: 'https://katha.test/admin/staff',
    actionLabel: 'Buka Data Staff',
    occurredAt: 'Sabtu, 13 Desember 2026 pukul 09.15',
  })

  it('menampilkan seluruh baris data', () => {
    expect(rendered.html).toContain('Sinta Dewi')
    expect(rendered.html).toContain('sinta@example.com')
    expect(rendered.text).toContain('sinta@example.com')
  })

  it('menampilkan waktu kejadian', () => {
    expect(rendered.html).toContain('13 Desember 2026')
    expect(rendered.text).toContain('13 Desember 2026')
  })

  it('memuat tautan tindak lanjut', () => {
    expect(rendered.html).toContain('https://katha.test/admin/staff')
    expect(rendered.text).toContain('https://katha.test/admin/staff')
  })

  it('tidak pernah memuat token atau hash', () => {
    // Template admin tidak boleh menerima token sama sekali. Bila ada baris
    // berlabel token, itu bug pemanggil — test ini menjaga kontraknya.
    expect(rendered.html).not.toMatch(/token=/i)
    expect(rendered.html).not.toMatch(/token_hash/i)
  })

  it('meng-escape nilai baris', () => {
    const escaped = renderAdminNotificationTemplate({
      summary: 'Test',
      heading: 'Test',
      rows: [{ label: 'Nama', value: '<img src=x onerror=alert(1)>' }],
      occurredAt: 'sekarang',
    })

    expect(escaped.html).not.toContain('<img src=x onerror=alert(1)>')
    expect(escaped.html).toContain('&lt;img')
  })

  it('bekerja tanpa baris data dan tanpa tombol', () => {
    const minimal = renderAdminNotificationTemplate({
      summary: 'Ringkasan',
      heading: 'Judul',
      occurredAt: 'sekarang',
    })

    expect(minimal.html).toContain('Ringkasan')
    expect(minimal.text).toContain('Ringkasan')
    expect(minimal.html).not.toContain('Buka Data Staff')
  })
})
