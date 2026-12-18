import { getCookie, getRequestHeader, getRequestURL } from 'h3'
import type { H3Event } from 'h3'
import type { SessionRecord } from '../../database/schema'
import { createApiError } from '../api-response'
import { getAuthConfig } from './config'
import { getAuthCookieNames } from './cookies'
import { hashToken, safeTokenEqual } from './tokens'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

export function isSafeMethod(method: string): boolean {
  return SAFE_METHODS.has(method.toUpperCase())
}

/** Origin dari request saat ini, menghormati reverse proxy hanya jika dikonfigurasi. */
function getRequestOrigins(event: H3Event): Set<string> {
  const config = getAuthConfig()
  const requestUrl = getRequestURL(event)
  const forwardedProto = config.trustProxy
    ? getRequestHeader(event, 'x-forwarded-proto')?.split(',')[0]?.trim()
    : undefined
  const forwardedHost = config.trustProxy
    ? getRequestHeader(event, 'x-forwarded-host')?.split(',')[0]?.trim()
    : undefined
  const protocol = forwardedProto || requestUrl.protocol.replace(/:$/, '')
  const host = forwardedHost || getRequestHeader(event, 'host') || requestUrl.host

  const origins = new Set<string>([`${protocol}://${host}`])

  for (const trustedOrigin of config.trustedOrigins) {
    origins.add(trustedOrigin)
  }

  return origins
}

function parseOrigin(value: string): string | null {
  try {
    return new URL(value).origin
  }
  catch {
    return null
  }
}

/**
 * Pertahanan CSRF lapis pertama: Origin/Referer harus cocok dengan origin request
 * sendiri atau origin tepercaya yang dikonfigurasi. Jika keduanya tidak ada,
 * request mutasi ditolak (default deny).
 */
export function assertTrustedOrigin(event: H3Event): void {
  const allowedOrigins = getRequestOrigins(event)
  const originHeader = getRequestHeader(event, 'origin')
  const refererHeader = getRequestHeader(event, 'referer')
  const candidate = originHeader ?? refererHeader

  if (!candidate) {
    throw createApiError(
      403,
      'CSRF_ORIGIN_REQUIRED',
      'Permintaan mutasi harus menyertakan Origin atau Referer yang valid.',
    )
  }

  const origin = parseOrigin(candidate)

  if (!origin || !allowedOrigins.has(origin)) {
    throw createApiError(
      403,
      'CSRF_ORIGIN_INVALID',
      'Origin permintaan tidak diizinkan.',
    )
  }
}

/**
 * Pertahanan CSRF lapis kedua untuk request yang memiliki session:
 * cookie CSRF harus sama dengan header `X-CSRF-Token`, dan hash token harus
 * cocok dengan hash yang terikat pada session di database.
 */
export function assertSessionCsrf(event: H3Event, session: SessionRecord): void {
  const headerToken = getRequestHeader(event, 'x-csrf-token')?.trim()
  const cookieToken = getCookie(event, getAuthCookieNames().csrf)

  if (!headerToken || !cookieToken) {
    throw createApiError(
      403,
      'CSRF_TOKEN_MISSING',
      'Token CSRF diperlukan untuk permintaan ini.',
    )
  }

  if (!safeTokenEqual(headerToken, cookieToken)) {
    throw createApiError(403, 'CSRF_TOKEN_INVALID', 'Token CSRF tidak valid.')
  }

  const presentedHash = hashToken(headerToken)

  if (!safeTokenEqual(presentedHash, session.csrfTokenHash)) {
    throw createApiError(403, 'CSRF_TOKEN_INVALID', 'Token CSRF tidak valid.')
  }
}
