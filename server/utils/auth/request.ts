import { getRequestHeader, getRequestIP } from 'h3'
import type { H3Event } from 'h3'
import { getAuthConfig } from './config'

function sanitizeIp(value: string | undefined | null): string | null {
  if (!value) {
    return null
  }

  const trimmed = value.trim().slice(0, 64)
  return trimmed.length > 0 ? trimmed : null
}

/**
 * Di Cloudflare, `CF-Connecting-IP` diisi oleh edge dan tidak dapat dipalsukan
 * lewat request biasa. Header ini dipakai saat berjalan di Workers atau ketika
 * reverse proxy tepercaya diaktifkan. Selain itu, gunakan alamat koneksi (dan
 * `X-Forwarded-For` hanya bila `AUTH_TRUST_PROXY` aktif).
 */
export function getClientIp(event: H3Event): string {
  const config = getAuthConfig()
  const isCloudflare = Boolean(
    (event.context as { _platform?: { cloudflare?: unknown } })._platform?.cloudflare,
  )

  if (isCloudflare || config.trustProxy) {
    const cfIp = sanitizeIp(getRequestHeader(event, 'cf-connecting-ip'))

    if (cfIp) {
      return cfIp
    }
  }

  const ip = getRequestIP(event, { xForwardedFor: config.trustProxy })

  return sanitizeIp(ip) ?? 'unknown'
}

export function getUserAgent(event: H3Event): string | null {
  const value = getRequestHeader(event, 'user-agent')
  return value ? value.trim().slice(0, 512) : null
}
