import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  EMAIL_HTML_MAX_BYTES,
  EMAIL_SUBJECT_MAX_LENGTH,
  isValidEmailAddress,
  normalizeEmailAddress,
  sendEmailViaResend,
} from '../../server/utils/email/resend'

/**
 * Unit test klien Resend.
 *
 * Semua test memakai `fetch` palsu — tidak ada request jaringan sungguhan dan
 * tidak ada kredensial nyata. Fokus: validasi input, pemetaan kegagalan
 * penyedia, dan jaminan bahwa data sensitif tidak bocor keluar.
 */

const OPTIONS = {
  apiKey: 'test-api-key-not-real',
  fromEmail: 'no-reply@katha.test',
  fromName: 'Katha',
  timeoutMs: 1000,
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function baseEmail() {
  return {
    to: { email: 'guest@example.com' },
    subject: 'Konfirmasi email akun Katha Anda',
    html: '<p>Halo</p>',
    text: 'Halo',
  }
}

describe('isValidEmailAddress', () => {
  it('menerima alamat yang wajar', () => {
    expect(isValidEmailAddress('guest@example.com')).toBe(true)
    expect(isValidEmailAddress('first.last+tag@sub.example.co.id')).toBe(true)
    expect(isValidEmailAddress('  spaced@example.com  ')).toBe(true)
  })

  it('menolak alamat yang jelas tidak valid', () => {
    expect(isValidEmailAddress('')).toBe(false)
    expect(isValidEmailAddress('   ')).toBe(false)
    expect(isValidEmailAddress('no-at-sign')).toBe(false)
    expect(isValidEmailAddress('no@domain')).toBe(false)
    expect(isValidEmailAddress('@example.com')).toBe(false)
    expect(isValidEmailAddress('a@.com')).toBe(false)
    expect(isValidEmailAddress('a b@example.com')).toBe(false)
    expect(isValidEmailAddress('a@exa mple.com')).toBe(false)
  })

  it('menolak nilai non-string', () => {
    expect(isValidEmailAddress(null)).toBe(false)
    expect(isValidEmailAddress(undefined)).toBe(false)
    expect(isValidEmailAddress(123)).toBe(false)
    expect(isValidEmailAddress({ email: 'a@b.com' })).toBe(false)
  })

  it('menolak alamat lebih panjang dari 254 karakter', () => {
    const longLocal = 'a'.repeat(250)
    expect(isValidEmailAddress(`${longLocal}@example.com`)).toBe(false)
  })

  it('menolak CR/LF untuk mencegah header injection', () => {
    expect(isValidEmailAddress('victim@example.com\r\nBcc: evil@example.com')).toBe(false)
    expect(isValidEmailAddress('victim@example.com\nBcc: evil@example.com')).toBe(false)
    expect(isValidEmailAddress('victim@example.com\u0000')).toBe(false)
  })
})

describe('normalizeEmailAddress', () => {
  it('melakukan trim dan lowercase', () => {
    expect(normalizeEmailAddress('  Guest@Example.COM ')).toBe('guest@example.com')
  })
})

describe('sendEmailViaResend — jalur sukses', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 'msg_123' }))
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('mengirim email dan mengembalikan id pesan', async () => {
    const result = await sendEmailViaResend(baseEmail(), OPTIONS)

    expect(result).toEqual({
      delivered: true,
      providerMessageId: 'msg_123',
      errorCode: null,
      status: 200,
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('memakai endpoint Resend, metode POST, dan Bearer API key', async () => {
    await sendEmailViaResend(baseEmail(), OPTIONS)

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('https://api.resend.com/emails')
    expect(init.method).toBe('POST')
    expect((init.headers as Record<string, string>).authorization).toBe(`Bearer ${OPTIONS.apiKey}`)
    expect((init.headers as Record<string, string>)['content-type']).toBe('application/json')
  })

  it('menyertakan from dengan nama tampilan dan penerima sebagai array', async () => {
    await sendEmailViaResend(baseEmail(), OPTIONS)

    const payload = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string)
    expect(payload.from).toBe('Katha <no-reply@katha.test>')
    expect(payload.to).toEqual(['guest@example.com'])
    expect(payload.subject).toBe('Konfirmasi email akun Katha Anda')
    expect(payload.html).toBe('<p>Halo</p>')
    expect(payload.text).toBe('Halo')
  })

  it('mendukung beberapa penerima sekaligus', async () => {
    await sendEmailViaResend(
      {
        ...baseEmail(),
        to: [{ email: 'a@example.com' }, { email: 'b@example.com', name: 'Budi' }],
      },
      OPTIONS,
    )

    const payload = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string)
    expect(payload.to).toEqual(['a@example.com', 'Budi <b@example.com>'])
  })

  it('tidak menyertakan reply_to bila tidak diberikan', async () => {
    await sendEmailViaResend(baseEmail(), OPTIONS)

    const payload = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string)
    expect(payload).not.toHaveProperty('reply_to')
  })

  it('menyertakan reply_to bila valid', async () => {
    await sendEmailViaResend({ ...baseEmail(), replyTo: 'support@katha.test' }, OPTIONS)

    const payload = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string)
    expect(payload.reply_to).toBe('support@katha.test')
  })

  it('membuang karakter berbahaya pada nama tampilan pengirim', async () => {
    await sendEmailViaResend(baseEmail(), {
      ...OPTIONS,
      fromName: 'Lim"mo\r\nBcc: evil@example.com',
    })

    const payload = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string)
    expect(payload.from).not.toContain('\r')
    expect(payload.from).not.toContain('\n')
    expect(payload.from).toContain('no-reply@katha.test')
  })

  it('menerima respons 201 sebagai berhasil', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 'msg_201' }, 201))

    const result = await sendEmailViaResend(baseEmail(), OPTIONS)
    expect(result.delivered).toBe(true)
    expect(result.status).toBe(201)
  })

  it('tetap berhasil bila body respons bukan JSON', async () => {
    fetchMock.mockResolvedValue(new Response('ok', { status: 200 }))

    const result = await sendEmailViaResend(baseEmail(), OPTIONS)
    expect(result.delivered).toBe(true)
    expect(result.providerMessageId).toBeNull()
  })
})

describe('sendEmailViaResend — jalur gagal', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('mengembalikan EMAIL_AUTH_FAILED untuk 401 tanpa membocorkan body', async () => {
    fetchMock.mockResolvedValue(jsonResponse(
      { message: 'Invalid API key for account billing@katha.test', statusCode: 401 },
      401,
    ))

    const result = await sendEmailViaResend(baseEmail(), OPTIONS)

    expect(result.delivered).toBe(false)
    expect(result.errorCode).toBe('EMAIL_AUTH_FAILED')
    expect(result.status).toBe(401)
    // Tidak ada detail penyedia yang diteruskan.
    expect(JSON.stringify(result)).not.toContain('billing@katha.test')
    expect(JSON.stringify(result)).not.toContain('Invalid API key')
  })

  it('mengembalikan EMAIL_REJECTED untuk 422', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: 'Invalid `to` field' }, 422))

    const result = await sendEmailViaResend(baseEmail(), OPTIONS)
    expect(result.errorCode).toBe('EMAIL_REJECTED')
    expect(result.delivered).toBe(false)
  })

  it('mengembalikan EMAIL_RATE_LIMITED untuk 429', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: 'Too many requests' }, 429))

    const result = await sendEmailViaResend(baseEmail(), OPTIONS)
    expect(result.errorCode).toBe('EMAIL_RATE_LIMITED')
  })

  it('mengembalikan EMAIL_PROVIDER_UNAVAILABLE untuk 5xx', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: 'Internal error' }, 503))

    const result = await sendEmailViaResend(baseEmail(), OPTIONS)
    expect(result.errorCode).toBe('EMAIL_PROVIDER_UNAVAILABLE')
    expect(result.status).toBe(503)
  })

  it('mengembalikan EMAIL_NETWORK_ERROR saat fetch melempar', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'))

    const result = await sendEmailViaResend(baseEmail(), OPTIONS)
    expect(result.delivered).toBe(false)
    expect(result.errorCode).toBe('EMAIL_NETWORK_ERROR')
    expect(result.status).toBeNull()
  })

  it('tidak melempar error apa pun saat penyedia gagal', async () => {
    fetchMock.mockRejectedValue(new Error('boom'))

    await expect(sendEmailViaResend(baseEmail(), OPTIONS)).resolves.toMatchObject({
      delivered: false,
    })
  })

  it('mengembalikan EMAIL_NOT_CONFIGURED tanpa API key', async () => {
    const result = await sendEmailViaResend(baseEmail(), { ...OPTIONS, apiKey: '' })

    expect(result.errorCode).toBe('EMAIL_NOT_CONFIGURED')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('sendEmailViaResend — validasi sebelum kirim', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('menolak penerima tidak valid tanpa memanggil penyedia', async () => {
    const result = await sendEmailViaResend(
      { ...baseEmail(), to: { email: 'not-an-email' } },
      OPTIONS,
    )

    expect(result.errorCode).toBe('EMAIL_INVALID_RECIPIENT')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('menolak daftar penerima kosong', async () => {
    const result = await sendEmailViaResend({ ...baseEmail(), to: [] }, OPTIONS)

    expect(result.errorCode).toBe('EMAIL_NO_RECIPIENT')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('menolak subjek kosong atau berisi newline', async () => {
    const empty = await sendEmailViaResend({ ...baseEmail(), subject: '   ' }, OPTIONS)
    expect(empty.errorCode).toBe('EMAIL_INVALID_SUBJECT')

    const injected = await sendEmailViaResend(
      { ...baseEmail(), subject: 'Halo\r\nBcc: evil@example.com' },
      OPTIONS,
    )
    expect(injected.errorCode).toBe('EMAIL_INVALID_SUBJECT')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('menolak subjek lebih panjang dari batas', async () => {
    const result = await sendEmailViaResend(
      { ...baseEmail(), subject: 'a'.repeat(EMAIL_SUBJECT_MAX_LENGTH + 1) },
      OPTIONS,
    )

    expect(result.errorCode).toBe('EMAIL_INVALID_SUBJECT')
  })

  it('menolak body kosong', async () => {
    const noHtml = await sendEmailViaResend({ ...baseEmail(), html: '' }, OPTIONS)
    expect(noHtml.errorCode).toBe('EMAIL_EMPTY_BODY')

    const noText = await sendEmailViaResend({ ...baseEmail(), text: '' }, OPTIONS)
    expect(noText.errorCode).toBe('EMAIL_EMPTY_BODY')
  })

  it('menolak HTML yang melebihi batas ukuran', async () => {
    const result = await sendEmailViaResend(
      { ...baseEmail(), html: `<p>${'a'.repeat(EMAIL_HTML_MAX_BYTES)}</p>` },
      OPTIONS,
    )

    expect(result.errorCode).toBe('EMAIL_BODY_TOO_LARGE')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
