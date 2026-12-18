import { mockEvent } from 'h3'
import { afterEach, describe, expect, it } from 'vitest'
import { resetAuthConfigCache } from '../../server/utils/auth/config'
import {
  getAuthCookieNames,
  setCsrfCookie,
  setSessionCookie,
} from '../../server/utils/auth/cookies'

const originalNodeEnv = process.env.NODE_ENV

afterEach(() => {
  process.env.NODE_ENV = originalNodeEnv
  resetAuthConfigCache()
})

describe('cookie autentikasi', () => {
  it('production memakai prefix __Host-, Secure, HttpOnly, SameSite=Lax, dan Path=/', () => {
    process.env.NODE_ENV = 'production'
    resetAuthConfigCache()

    expect(getAuthCookieNames()).toEqual({
      session: '__Host-katha_session',
      csrf: '__Host-katha_csrf',
    })

    const event = mockEvent('https://katha.test/api/v1/auth/login', { method: 'POST' })
    setSessionCookie(event, 'raw-token', new Date(Date.now() + 60_000))
    const cookie = event.res.headers.getSetCookie()[0]?.toLowerCase() ?? ''

    expect(cookie).toContain('__host-katha_session=')
    expect(cookie).toContain('secure')
    expect(cookie).toContain('httponly')
    expect(cookie).toContain('samesite=lax')
    expect(cookie).toContain('path=/')
    expect(cookie).not.toContain('domain=')
  })

  it('cookie CSRF tidak HttpOnly tetapi tetap Secure di production', () => {
    process.env.NODE_ENV = 'production'
    resetAuthConfigCache()

    const event = mockEvent('https://katha.test/api/v1/auth/login', { method: 'POST' })
    setCsrfCookie(event, 'csrf-token', new Date(Date.now() + 60_000))
    const cookie = event.res.headers.getSetCookie()[0]?.toLowerCase() ?? ''

    expect(cookie).toContain('__host-katha_csrf=')
    expect(cookie).toContain('secure')
    expect(cookie).toContain('samesite=lax')
    expect(cookie).not.toContain('httponly')
    expect(cookie).not.toContain('domain=')
  })

  it('development tidak memakai prefix __Host- karena tidak memaksa HTTPS', () => {
    process.env.NODE_ENV = 'development'
    resetAuthConfigCache()

    expect(getAuthCookieNames()).toEqual({
      session: 'katha_session',
      csrf: 'katha_csrf',
    })
  })
})
