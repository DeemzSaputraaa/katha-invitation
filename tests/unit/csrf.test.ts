import { mockEvent } from 'h3'
import { afterEach, describe, expect, it } from 'vitest'
import { resetAuthConfigCache } from '../../server/utils/auth/config'
import { assertTrustedOrigin, isSafeMethod } from '../../server/utils/auth/csrf'

function eventWithHeaders(headers: Record<string, string>) {
  return mockEvent('http://localhost:3000/api/v1/auth/login', {
    method: 'POST',
    headers,
  })
}

afterEach(() => {
  delete process.env.AUTH_TRUSTED_ORIGINS
  resetAuthConfigCache()
})

describe('validasi Origin/Referer', () => {
  it('menerima Origin yang sama dengan origin request', () => {
    expect(() => assertTrustedOrigin(eventWithHeaders({
      origin: 'http://localhost:3000',
    }))).not.toThrow()
  })

  it('menerima Referer yang valid ketika Origin tidak ada', () => {
    expect(() => assertTrustedOrigin(eventWithHeaders({
      referer: 'http://localhost:3000/login',
    }))).not.toThrow()
  })

  it('menolak Origin asing dan Referer asing', () => {
    expect(() => assertTrustedOrigin(eventWithHeaders({
      origin: 'https://evil.example',
    }))).toThrow()

    expect(() => assertTrustedOrigin(eventWithHeaders({
      referer: 'https://evil.example/attack',
    }))).toThrow()
  })

  it('menolak request mutasi tanpa Origin maupun Referer (default deny)', () => {
    expect(() => assertTrustedOrigin(eventWithHeaders({}))).toThrow()
  })

  it('mengizinkan origin tepercaya tambahan dari konfigurasi', () => {
    process.env.AUTH_TRUSTED_ORIGINS = 'https://app.katha.test'
    resetAuthConfigCache()

    expect(() => assertTrustedOrigin(eventWithHeaders({
      origin: 'https://app.katha.test',
    }))).not.toThrow()
  })

  it('mengenali method aman dan tidak aman', () => {
    expect(isSafeMethod('GET')).toBe(true)
    expect(isSafeMethod('HEAD')).toBe(true)
    expect(isSafeMethod('OPTIONS')).toBe(true)
    expect(isSafeMethod('POST')).toBe(false)
    expect(isSafeMethod('PATCH')).toBe(false)
  })
})
