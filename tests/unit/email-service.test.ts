import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Unit test service email dengan `fetch` palsu.
 *
 * Memastikan:
 * - email berhasil dikirim (mock penyedia sukses);
 * - email gagal dikirim tidak melempar error dan tidak membocorkan data;
 * - provider `disabled` melewati pengiriman (kompatibilitas dev lokal);
 * - notifikasi admin dilewati bila tujuannya kosong;
 * - log tidak pernah memuat alamat email lengkap atau API key.
 */

const ENV_KEYS = [
  'RESEND_API_KEY',
  'EMAIL_FROM_ADDRESS',
  'EMAIL_FROM_NAME',
  'EMAIL_REPLY_TO',
  'APP_BASE_URL',
  'EMAIL_ADMIN_NOTIFY',
  'EMAIL_PROVIDER',
] as const

let savedEnv: Record<string, string | undefined> = {}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

/**
 * Mengosongkan environment email sebelum tiap test.
 *
 * Menghapus lewat `process.env[key] = undefined` tidak benar (nilai menjadi
 * string "undefined"), jadi key dihapus dengan `Reflect.deleteProperty` yang
 * tidak memicu aturan lint `no-dynamic-delete`.
 */
function clearEmailEnv(): void {
  for (const key of ENV_KEYS) {
    Reflect.deleteProperty(process.env, key)
  }
}

/**
 * Memuat ulang modul service agar cache konfigurasi (`cachedConfig`) ikut
 * di-reset. `getEmailConfig` sengaja di-cache per proses demi performa, jadi
 * perubahan environment di test harus memuat modul baru.
 */
async function loadEmailService() {
  vi.resetModules()
  const service = await import('../../server/services/email/email-service')
  const config = await import('../../server/utils/email/config')
  config.resetEmailConfigCache()
  return service
}

describe('email-service', () => {
  beforeEach(() => {
    savedEnv = {}
    for (const key of ENV_KEYS) {
      savedEnv[key] = process.env[key]
    }

    clearEmailEnv()
  })

  afterEach(() => {
    clearEmailEnv()

    for (const key of ENV_KEYS) {
      const value = savedEnv[key]

      if (value !== undefined) {
        process.env[key] = value
      }
    }

    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  describe('pengiriman berhasil (mock)', () => {
    it('mengirim email verifikasi dan melaporkan status sent', async () => {
      process.env.RESEND_API_KEY = 'test-key-not-real'
      process.env.EMAIL_FROM_ADDRESS = 'no-reply@katha.test'
      process.env.APP_BASE_URL = 'https://katha.test'

      const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 'msg_verify' }))
      vi.stubGlobal('fetch', fetchMock)

      const { sendVerificationEmail } = await loadEmailService()

      const outcome = await sendVerificationEmail({
        to: 'guest@example.com',
        userName: 'Sinta',
        token: 'a'.repeat(43),
        expiresInHours: 24,
      })

      expect(outcome.status).toBe('sent')
      expect(outcome.kind).toBe('verify_email')
      expect(outcome.providerMessageId).toBe('msg_verify')
      expect(outcome.errorCode).toBeNull()
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('membangun tautan verifikasi absolut dari APP_BASE_URL', async () => {
      process.env.RESEND_API_KEY = 'test-key-not-real'
      process.env.EMAIL_FROM_ADDRESS = 'no-reply@katha.test'
      process.env.APP_BASE_URL = 'https://katha.test'

      const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 'msg_1' }))
      vi.stubGlobal('fetch', fetchMock)

      const { sendVerificationEmail } = await loadEmailService()
      await sendVerificationEmail({
        to: 'guest@example.com',
        token: 'tok_en_1234567890',
        expiresInHours: 24,
      })

      const payload = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string)
      expect(payload.html).toContain('https://katha.test/verifikasi-email?token=tok_en_1234567890')
      expect(payload.text).toContain('https://katha.test/verifikasi-email?token=tok_en_1234567890')
    })

    it('mengirim email reset password dan melaporkan status sent', async () => {
      process.env.RESEND_API_KEY = 'test-key-not-real'
      process.env.EMAIL_FROM_ADDRESS = 'no-reply@katha.test'
      process.env.APP_BASE_URL = 'https://katha.test'

      const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 'msg_reset' }))
      vi.stubGlobal('fetch', fetchMock)

      const { sendResetPasswordEmail } = await loadEmailService()

      const outcome = await sendResetPasswordEmail({
        to: 'guest@example.com',
        userName: 'Budi',
        token: 'b'.repeat(43),
        expiresInMinutes: 60,
      })

      expect(outcome.status).toBe('sent')
      expect(outcome.kind).toBe('reset_password')

      const payload = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string)
      expect(payload.html).toContain('/reset-password?token=')
      expect(payload.subject).toContain('Katha')
    })

    it('menormalkan alamat penerima sebelum dikirim', async () => {
      process.env.RESEND_API_KEY = 'test-key-not-real'
      process.env.EMAIL_FROM_ADDRESS = 'no-reply@katha.test'

      const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 'msg_1' }))
      vi.stubGlobal('fetch', fetchMock)

      const { sendVerificationEmail } = await loadEmailService()
      await sendVerificationEmail({
        to: '  Guest@Example.COM ',
        token: 'c'.repeat(43),
        expiresInHours: 24,
      })

      const payload = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string)
      expect(payload.to).toEqual(['guest@example.com'])
    })
  })

  describe('pengiriman gagal', () => {
    it('mengembalikan status failed tanpa melempar saat penyedia menolak', async () => {
      process.env.RESEND_API_KEY = 'test-key-not-real'
      process.env.EMAIL_FROM_ADDRESS = 'no-reply@katha.test'

      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
        jsonResponse({ message: 'Invalid API key', statusCode: 401 }, 401),
      ))

      const { sendVerificationEmail } = await loadEmailService()

      const outcome = await sendVerificationEmail({
        to: 'guest@example.com',
        token: 'd'.repeat(43),
        expiresInHours: 24,
      })

      expect(outcome.status).toBe('failed')
      expect(outcome.errorCode).toBe('EMAIL_AUTH_FAILED')
      expect(outcome.httpStatus).toBe(401)
    })

    it('tidak melempar saat jaringan gagal', async () => {
      process.env.RESEND_API_KEY = 'test-key-not-real'
      process.env.EMAIL_FROM_ADDRESS = 'no-reply@katha.test'

      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')))

      const { sendResetPasswordEmail } = await loadEmailService()

      const outcome = await sendResetPasswordEmail({
        to: 'guest@example.com',
        token: 'e'.repeat(43),
        expiresInMinutes: 60,
      })

      expect(outcome.status).toBe('failed')
      expect(outcome.errorCode).toBe('EMAIL_NETWORK_ERROR')
    })

    it('menolak alamat penerima tidak valid tanpa memanggil penyedia', async () => {
      process.env.RESEND_API_KEY = 'test-key-not-real'
      process.env.EMAIL_FROM_ADDRESS = 'no-reply@katha.test'

      const fetchMock = vi.fn()
      vi.stubGlobal('fetch', fetchMock)

      const { sendVerificationEmail } = await loadEmailService()

      const outcome = await sendVerificationEmail({
        to: 'bukan-email',
        token: 'f'.repeat(43),
        expiresInHours: 24,
      })

      expect(outcome.status).toBe('failed')
      expect(outcome.errorCode).toBe('EMAIL_INVALID_RECIPIENT')
      expect(fetchMock).not.toHaveBeenCalled()
    })

    it('tidak mencatat alamat email lengkap atau API key di log', async () => {
      process.env.RESEND_API_KEY = 'super-secret-key-value'
      process.env.EMAIL_FROM_ADDRESS = 'no-reply@katha.test'

      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({}, 500)))

      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {})

      const { sendVerificationEmail } = await loadEmailService()
      await sendVerificationEmail({
        to: 'victim@example.com',
        token: 'g'.repeat(43),
        expiresInHours: 24,
      })

      const logged = [
        ...warnSpy.mock.calls.flat(),
        ...errorSpy.mock.calls.flat(),
        ...infoSpy.mock.calls.flat(),
      ].join(' ')

      expect(logged).not.toContain('victim@example.com')
      expect(logged).not.toContain('super-secret-key-value')
      // Alamat tetap bisa dikenali operator lewat bentuk tersamar.
      expect(logged).toContain('vi***@example.com')
    })
  })

  describe('provider disabled (development tanpa API key)', () => {
    it('melewati pengiriman dan mengembalikan skipped', async () => {
      process.env.EMAIL_PROVIDER = 'disabled'
      process.env.EMAIL_FROM_ADDRESS = 'no-reply@katha.test'

      const fetchMock = vi.fn()
      vi.stubGlobal('fetch', fetchMock)
      vi.spyOn(console, 'info').mockImplementation(() => {})

      const { sendVerificationEmail } = await loadEmailService()

      const outcome = await sendVerificationEmail({
        to: 'guest@example.com',
        token: 'h'.repeat(43),
        expiresInHours: 24,
      })

      expect(outcome.status).toBe('skipped')
      expect(outcome.errorCode).toBe('EMAIL_NOT_CONFIGURED')
      expect(fetchMock).not.toHaveBeenCalled()
    })
  })

  describe('notifikasi admin', () => {
    it('dilewati bila EMAIL_ADMIN_NOTIFY kosong', async () => {
      process.env.RESEND_API_KEY = 'test-key-not-real'
      process.env.EMAIL_FROM_ADDRESS = 'no-reply@katha.test'

      const fetchMock = vi.fn()
      vi.stubGlobal('fetch', fetchMock)
      vi.spyOn(console, 'info').mockImplementation(() => {})

      const { sendAdminNotification } = await loadEmailService()

      const outcome = await sendAdminNotification({
        summary: 'Customer baru terdaftar',
        heading: 'Customer baru',
      })

      expect(outcome.status).toBe('skipped')
      expect(outcome.errorCode).toBe('EMAIL_ADMIN_NOT_CONFIGURED')
      expect(fetchMock).not.toHaveBeenCalled()
    })

    it('mengirim ke EMAIL_ADMIN_NOTIFY bila diisi', async () => {
      process.env.RESEND_API_KEY = 'test-key-not-real'
      process.env.EMAIL_FROM_ADDRESS = 'no-reply@katha.test'
      process.env.EMAIL_ADMIN_NOTIFY = 'ops@katha.test'

      const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 'msg_admin' }))
      vi.stubGlobal('fetch', fetchMock)

      const { sendAdminNotification } = await loadEmailService()

      const outcome = await sendAdminNotification({
        summary: 'Password akun direset',
        heading: 'Password direset',
        rows: [{ label: 'Email', value: 'guest@example.com' }],
      })

      expect(outcome.status).toBe('sent')
      expect(outcome.kind).toBe('admin_notification')

      const payload = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string)
      expect(payload.to).toEqual(['ops@katha.test'])
      expect(payload.subject).toContain('[Katha]')
    })
  })

  describe('buildAppUrl', () => {
    it('menggabungkan base URL dan path tanpa double slash', async () => {
      process.env.APP_BASE_URL = 'https://katha.test/'

      const { buildAppUrl } = await loadEmailService()

      expect(buildAppUrl('/verifikasi-email')).toBe('https://katha.test/verifikasi-email')
      expect(buildAppUrl('reset-password')).toBe('https://katha.test/reset-password')
    })
  })
})
