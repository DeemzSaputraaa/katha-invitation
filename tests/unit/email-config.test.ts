import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Unit test resolusi konfigurasi email.
 *
 * Regresi yang dijaga: `runtimeConfig.email` di `nuxt.config.ts` punya default
 * string kosong. Bila resolusi memakai `??`, nilai kosong dianggap "ada" dan
 * environment variable tidak pernah terbaca — email produksi akan selalu
 * `disabled` walaupun `RESEND_API_KEY` sudah diset. Test di bawah mengunci
 * perilaku yang benar: nilai kosong = tidak diisi.
 */

const ENV_KEYS = [
  'RESEND_API_KEY',
  'EMAIL_PROVIDER',
  'EMAIL_FROM_ADDRESS',
  'EMAIL_FROM_NAME',
  'EMAIL_REPLY_TO',
  'APP_BASE_URL',
  'EMAIL_ADMIN_NOTIFY',
  'EMAIL_TIMEOUT_MS',
] as const

let savedEnv: Record<string, string | undefined> = {}

function clearEmailEnv(): void {
  for (const key of ENV_KEYS) {
    Reflect.deleteProperty(process.env, key)
  }
}

/** Memuat modul config dengan `useRuntimeConfig` palsu (mensimulasikan Nitro). */
async function loadConfig(runtimeEmail?: Record<string, unknown>) {
  vi.resetModules()

  if (runtimeEmail) {
    vi.stubGlobal('useRuntimeConfig', () => ({ email: runtimeEmail }))
  }
  else {
    vi.stubGlobal('useRuntimeConfig', () => {
      throw new Error('di luar konteks Nitro')
    })
  }

  const config = await import('../../server/utils/email/config')
  config.resetEmailConfigCache()

  return config
}

describe('getEmailConfig', () => {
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

  it('membaca API key dari environment saat runtimeConfig kosong (regresi)', async () => {
    process.env.RESEND_API_KEY = 'env-api-key'
    process.env.EMAIL_FROM_ADDRESS = 'no-reply@katha.test'

    // Meniru nuxt.config.ts: semua default string kosong.
    const { getEmailConfig } = await loadConfig({
      provider: '',
      apiKey: '',
      fromEmail: '',
      fromName: 'Katha',
      replyTo: '',
      appBaseUrl: '',
      adminNotifyEmail: '',
      timeoutMs: 10000,
    })

    const config = getEmailConfig()

    expect(config.apiKey).toBe('env-api-key')
    expect(config.provider).toBe('resend')
    expect(config.fromEmail).toBe('no-reply@katha.test')
  })

  it('memprioritaskan runtimeConfig bila terisi', async () => {
    process.env.RESEND_API_KEY = 'env-api-key'

    const { getEmailConfig } = await loadConfig({
      apiKey: 'runtime-api-key',
      fromEmail: 'runtime@katha.test',
    })

    const config = getEmailConfig()

    expect(config.apiKey).toBe('runtime-api-key')
    expect(config.fromEmail).toBe('runtime@katha.test')
  })

  it('menjadi disabled tanpa API key', async () => {
    const { getEmailConfig } = await loadConfig({ apiKey: '', provider: '' })

    const config = getEmailConfig()

    expect(config.provider).toBe('disabled')
    expect(config.apiKey).toBe('')
  })

  it('menghormati EMAIL_PROVIDER=disabled walaupun API key ada', async () => {
    process.env.RESEND_API_KEY = 'env-api-key'
    process.env.EMAIL_PROVIDER = 'disabled'

    const { getEmailConfig } = await loadConfig({})

    expect(getEmailConfig().provider).toBe('disabled')
  })

  it('memakai default aman saat tidak ada konfigurasi sama sekali', async () => {
    const { getEmailConfig } = await loadConfig({})

    const config = getEmailConfig()

    expect(config.provider).toBe('disabled')
    expect(config.fromEmail).toBe('no-reply@katha.web.id')
    expect(config.fromName).toBe('Katha')
    expect(config.appBaseUrl).toBe('http://localhost:3000')
    expect(config.replyTo).toBeNull()
    expect(config.adminNotifyEmail).toBeNull()
    expect(config.timeoutMs).toBe(10000)
  })

  it('menormalkan APP_BASE_URL (trailing slash dibuang)', async () => {
    process.env.APP_BASE_URL = 'https://katha.test/'

    const { getEmailConfig } = await loadConfig({})

    expect(getEmailConfig().appBaseUrl).toBe('https://katha.test')
  })

  it('mengabaikan APP_BASE_URL yang bukan URL valid', async () => {
    process.env.APP_BASE_URL = 'bukan-url'

    const { getEmailConfig } = await loadConfig({})

    expect(getEmailConfig().appBaseUrl).toBe('http://localhost:3000')
  })

  it('membaca timeout dari environment bila runtimeConfig tidak mengisinya', async () => {
    process.env.EMAIL_TIMEOUT_MS = '5000'

    const { getEmailConfig } = await loadConfig({ timeoutMs: '' })

    expect(getEmailConfig().timeoutMs).toBe(5000)
  })

  it('memakai default timeout untuk nilai tidak valid', async () => {
    process.env.EMAIL_TIMEOUT_MS = 'bukan-angka'

    const { getEmailConfig } = await loadConfig({})

    expect(getEmailConfig().timeoutMs).toBe(10000)
  })

  it('menyimpan replyTo dan adminNotifyEmail bila diisi', async () => {
    process.env.EMAIL_REPLY_TO = 'support@katha.test'
    process.env.EMAIL_ADMIN_NOTIFY = 'ops@katha.test'

    const { getEmailConfig } = await loadConfig({})

    const config = getEmailConfig()

    expect(config.replyTo).toBe('support@katha.test')
    expect(config.adminNotifyEmail).toBe('ops@katha.test')
  })

  it('meng-cache hasil agar tidak membaca ulang setiap request', async () => {
    process.env.RESEND_API_KEY = 'first-key'

    const { getEmailConfig } = await loadConfig({})
    const first = getEmailConfig()

    process.env.RESEND_API_KEY = 'second-key'
    const second = getEmailConfig()

    expect(second).toBe(first)
    expect(second.apiKey).toBe('first-key')
  })
})
