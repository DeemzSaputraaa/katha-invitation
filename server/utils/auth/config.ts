/**
 * Konfigurasi auth server-only.
 *
 * File ini sengaja tidak bergantung pada auto-import Nitro agar dapat diuji
 * langsung dengan Vitest. Di runtime Nitro, `useRuntimeConfig` tersedia sebagai
 * global; di unit/integration test fungsi ini fallback ke environment variable.
 */

interface RawAuthRuntimeConfig {
  sessionAbsoluteTtlDays?: number | string
  sessionIdleTtlDays?: number | string
  trustedOrigins?: string
  trustProxy?: boolean | string
  cookieSecure?: boolean | string
}

interface RawRuntimeConfig {
  auth?: RawAuthRuntimeConfig
}

export interface AuthConfig {
  sessionAbsoluteTtlSeconds: number
  sessionIdleTtlSeconds: number
  trustedOrigins: string[]
  trustProxy: boolean
  cookieSecure: boolean
  isProduction: boolean
}

const DEFAULT_ABSOLUTE_TTL_DAYS = 30
const DEFAULT_IDLE_TTL_DAYS = 7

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

function toPositiveNumber(value: unknown, fallback: number): number {
  const parsed = typeof value === 'number' ? value : Number(value)

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback
  }

  return parsed
}

function toBoolean(value: unknown): boolean {
  return value === true || value === 'true' || value === '1'
}

function parseOrigins(value: string | undefined): string[] {
  if (!value) {
    return []
  }

  return value
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)
    .map((origin) => {
      try {
        return new URL(origin).origin
      }
      catch {
        return null
      }
    })
    .filter((origin): origin is string => origin !== null)
}

let cachedConfig: AuthConfig | null = null

/** Mengembalikan konfigurasi auth yang sudah dinormalisasi (di-cache per proses). */
export function getAuthConfig(): AuthConfig {
  if (cachedConfig) {
    return cachedConfig
  }

  const runtime = readRuntimeConfig()
  const auth = runtime.auth ?? {}
  const isProduction = process.env.NODE_ENV === 'production'
  const absoluteDays = toPositiveNumber(
    auth.sessionAbsoluteTtlDays ?? process.env.AUTH_SESSION_ABSOLUTE_TTL_DAYS,
    DEFAULT_ABSOLUTE_TTL_DAYS,
  )
  const idleDays = toPositiveNumber(
    auth.sessionIdleTtlDays ?? process.env.AUTH_SESSION_IDLE_TTL_DAYS,
    DEFAULT_IDLE_TTL_DAYS,
  )

  cachedConfig = {
    sessionAbsoluteTtlSeconds: Math.floor(absoluteDays * 24 * 60 * 60),
    sessionIdleTtlSeconds: Math.floor(idleDays * 24 * 60 * 60),
    trustedOrigins: parseOrigins(
      auth.trustedOrigins ?? process.env.AUTH_TRUSTED_ORIGINS,
    ),
    trustProxy: toBoolean(auth.trustProxy ?? process.env.AUTH_TRUST_PROXY),
    // Secure wajib di production, terlepas dari konfigurasi lain.
    cookieSecure: isProduction
      || toBoolean(auth.cookieSecure ?? process.env.AUTH_COOKIE_SECURE),
    isProduction,
  }

  return cachedConfig
}

/** Hanya untuk test: memaksa konfigurasi dibaca ulang. */
export function resetAuthConfigCache(): void {
  cachedConfig = null
}
