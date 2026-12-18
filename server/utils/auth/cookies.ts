import { deleteCookie, getCookie, setCookie } from 'h3'
import type { H3Event } from 'h3'
import { getAuthConfig } from './config'

const SESSION_COOKIE_BASE = 'katha_session'
const CSRF_COOKIE_BASE = 'katha_csrf'

export interface AuthCookieNames {
  session: string
  csrf: string
}

/**
 * Production memakai prefix `__Host-` yang mewajibkan Secure, Path=/, dan tanpa Domain.
 * Di development (HTTP) nama tanpa prefix dipakai agar cookie tetap berfungsi.
 */
export function getAuthCookieNames(): AuthCookieNames {
  const { cookieSecure } = getAuthConfig()

  return cookieSecure
    ? {
        session: `__Host-${SESSION_COOKIE_BASE}`,
        csrf: `__Host-${CSRF_COOKIE_BASE}`,
      }
    : {
        session: SESSION_COOKIE_BASE,
        csrf: CSRF_COOKIE_BASE,
      }
}

function baseCookieOptions() {
  return {
    path: '/',
    sameSite: 'lax' as const,
    secure: getAuthConfig().cookieSecure,
  }
}

function maxAgeUntil(expiresAt: Date): number {
  const remainingSeconds = Math.floor((expiresAt.getTime() - Date.now()) / 1000)
  return Math.max(0, remainingSeconds)
}

export function readSessionToken(event: H3Event): string | null {
  const value = getCookie(event, getAuthCookieNames().session)
  return value && value.length > 0 ? value : null
}

export function readCsrfCookie(event: H3Event): string | null {
  const value = getCookie(event, getAuthCookieNames().csrf)
  return value && value.length > 0 ? value : null
}

/** Cookie session HttpOnly + SameSite=Lax; nilainya tidak dapat dibaca JavaScript. */
export function setSessionCookie(event: H3Event, token: string, expiresAt: Date): void {
  setCookie(event, getAuthCookieNames().session, token, {
    ...baseCookieOptions(),
    httpOnly: true,
    maxAge: maxAgeUntil(expiresAt),
    expires: expiresAt,
    priority: 'high',
  })
}

/**
 * Cookie CSRF tidak HttpOnly karena client perlu mengirim nilainya melalui
 * header `X-CSRF-Token`. Cookie ini bukan kredensial session.
 */
export function setCsrfCookie(event: H3Event, token: string, expiresAt: Date): void {
  setCookie(event, getAuthCookieNames().csrf, token, {
    ...baseCookieOptions(),
    httpOnly: false,
    maxAge: maxAgeUntil(expiresAt),
    expires: expiresAt,
    priority: 'high',
  })
}

export function clearSessionCookie(event: H3Event): void {
  deleteCookie(event, getAuthCookieNames().session, baseCookieOptions())
}

export function clearCsrfCookie(event: H3Event): void {
  deleteCookie(event, getAuthCookieNames().csrf, baseCookieOptions())
}

export function clearAuthCookies(event: H3Event): void {
  clearSessionCookie(event)
  clearCsrfCookie(event)
}
