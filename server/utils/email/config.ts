/**
 * Konfigurasi email server-only.
 *
 * Sama seperti `server/utils/auth/config.ts`, file ini tidak bergantung pada
 * auto-import Nitro agar dapat diuji langsung dengan Vitest. Di runtime Nitro
 * `useRuntimeConfig` tersedia sebagai global; di unit test fungsi ini fallback
 * ke environment variable.
 */

interface RawEmailRuntimeConfig {
  provider?: string
  apiKey?: string
  fromEmail?: string
  fromName?: string
  replyTo?: string
  appBaseUrl?: string
  adminNotifyEmail?: string
  timeoutMs?: number | string
}

interface RawRuntimeConfig {
  email?: RawEmailRuntimeConfig
}

export interface EmailConfig {
  /** `resend` untuk produksi; `disabled` melewati pengiriman (dev tanpa key). */
  provider: 'resend' | 'disabled'
  apiKey: string
  fromEmail: string
  fromName: string
  replyTo: string | null
  /** Base URL aplikasi untuk membangun tautan di dalam email. */
  appBaseUrl: string
  /** Tujuan notifikasi admin. Kosong berarti notifikasi admin dilewati. */
  adminNotifyEmail: string | null
  timeoutMs: number
  isProduction: boolean
}

const DEFAULT_FROM_EMAIL = 'no-reply@katha.web.id'
const DEFAULT_FROM_NAME = 'Katha'
const DEFAULT_APP_BASE_URL = 'http://localhost:3000'
const DEFAULT_TIMEOUT_MS = 10_000

function readRuntimeConfig(): RawRuntimeConfig {
  try {
    if (typeof useRuntimeConfig === 'function') {
      return useRuntimeConfig() as RawRuntimeConfig
    }
  }
  catch {
    // Di luar konteks Nitro (mis. unit test) fallback ke environment variable.
  }

  return {}
}

function toTrimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/**
 * Mengambil nilai pertama yang benar-benar terisi.
 *
 * Penting: `runtimeConfig` di `nuxt.config.ts` sengaja punya default string
 * kosong (agar tidak ada kredensial ter-bake ke build). Dengan operator `??`,
 * string kosong dianggap "ada" sehingga fallback ke environment variable tidak
 * pernah terjadi. Helper ini memperlakukan string kosong sebagai "tidak diisi".
 *
 * Urutan: runtimeConfig (dapat dioverride `NUXT_EMAIL_*`) → environment
 * variable → default.
 */
function resolveString(
  runtimeValue: unknown,
  envKeys: readonly string[],
  fallback = '',
): string {
  const fromRuntime = toTrimmedString(runtimeValue)

  if (fromRuntime) {
    return fromRuntime
  }

  for (const key of envKeys) {
    const fromEnv = toTrimmedString(process.env[key])

    if (fromEnv) {
      return fromEnv
    }
  }

  return fallback
}

function toPositiveNumber(value: unknown, fallback: number): number {
  const parsed = typeof value === 'number' ? value : Number(value)

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback
  }

  return parsed
}

/** Sama seperti `resolveString`, tetapi hasilnya angka positif. */
function resolvePositiveNumber(
  runtimeValue: unknown,
  envKeys: readonly string[],
  fallback: number,
): number {
  const parsed = toPositiveNumber(runtimeValue, Number.NaN)

  if (Number.isFinite(parsed) && parsed > 0) {
    return parsed
  }

  for (const key of envKeys) {
    const fromEnv = toPositiveNumber(process.env[key], Number.NaN)

    if (Number.isFinite(fromEnv) && fromEnv > 0) {
      return fromEnv
    }
  }

  return fallback
}

/** Membuang trailing slash agar penggabungan path konsisten. */
function normalizeBaseUrl(value: string): string {
  const trimmed = value.trim()

  if (!trimmed) {
    return DEFAULT_APP_BASE_URL
  }

  try {
    const url = new URL(trimmed)
    return url.origin + url.pathname.replace(/\/+$/, '')
  }
  catch {
    return DEFAULT_APP_BASE_URL
  }
}

let cachedConfig: EmailConfig | null = null

export function getEmailConfig(): EmailConfig {
  if (cachedConfig) {
    return cachedConfig
  }

  const runtime = readRuntimeConfig()
  const email = runtime.email ?? {}
  const apiKey = resolveString(email.apiKey, ['RESEND_API_KEY'])
  const explicitProvider = resolveString(email.provider, ['EMAIL_PROVIDER'])
  const isProduction = process.env.NODE_ENV === 'production'

  // Tanpa API key, pengiriman dinonaktifkan. Di production ini adalah
  // kesalahan konfigurasi yang harus terlihat, bukan kegagalan senyap.
  let provider: EmailConfig['provider'] = apiKey ? 'resend' : 'disabled'

  if (explicitProvider === 'disabled') {
    provider = 'disabled'
  }

  cachedConfig = {
    provider,
    apiKey,
    fromEmail: resolveString(
      email.fromEmail,
      ['EMAIL_FROM_ADDRESS'],
      DEFAULT_FROM_EMAIL,
    ),
    fromName: resolveString(email.fromName, ['EMAIL_FROM_NAME'], DEFAULT_FROM_NAME),
    replyTo: resolveString(email.replyTo, ['EMAIL_REPLY_TO']) || null,
    appBaseUrl: normalizeBaseUrl(
      resolveString(email.appBaseUrl, ['APP_BASE_URL']),
    ),
    adminNotifyEmail: resolveString(
      email.adminNotifyEmail,
      ['EMAIL_ADMIN_NOTIFY'],
    ) || null,
    timeoutMs: resolvePositiveNumber(
      email.timeoutMs,
      ['EMAIL_TIMEOUT_MS'],
      DEFAULT_TIMEOUT_MS,
    ),
    isProduction,
  }

  return cachedConfig
}

/** Hanya untuk test: memaksa konfigurasi dibaca ulang. */
export function resetEmailConfigCache(): void {
  cachedConfig = null
}
