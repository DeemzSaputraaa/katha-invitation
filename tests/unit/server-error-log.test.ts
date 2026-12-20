import { describe, expect, it } from 'vitest'
import {
  formatSafeErrorLog,
  redactSensitiveText,
} from '../../server/utils/server-error-log'

describe('redactSensitiveText', () => {
  it('menyembunyikan connection string postgres dan kredensial URL', () => {
    const text = redactSensitiveText(
      'gagal connect ke postgresql://user:rahasia@ep-test.neon.tech/neondb?sslmode=require dan https://user:pass@example.com/path',
    )

    expect(text).not.toContain('rahasia')
    expect(text).not.toContain('user:pass')
    expect(text).not.toContain('ep-test.neon.tech')
    expect(text).toContain('postgresql://[redacted]')
  })

  it('menyembunyikan bearer token, cookie, dan key-value sensitif', () => {
    const text = redactSensitiveText(
      'Authorization: Bearer abc.def.ghi cookie=__Host-katha_session=token123 password=SuperSecret123 api_key: sk-live-123',
    )

    expect(text).not.toContain('abc.def.ghi')
    expect(text).not.toContain('token123')
    expect(text).not.toContain('SuperSecret123')
    expect(text).not.toContain('sk-live-123')
  })

  it('menyembunyikan alamat email', () => {
    const text = redactSensitiveText('user admin@katha.web.id tidak ditemukan')

    expect(text).not.toContain('admin@katha.web.id')
    expect(text).toContain('[email]')
  })

  it('membuang parameter query Drizzle dari pesan error', () => {
    const text = redactSensitiveText(
      'Failed query: select * from users where email = $1\nparams: admin@katha.web.id,rahasia',
    )

    expect(text).toContain('Failed query:')
    expect(text).toContain('params: [redacted]')
    expect(text).not.toContain('admin@katha.web.id')
    expect(text).not.toContain('rahasia')
  })
})

describe('formatSafeErrorLog', () => {
  it('menghasilkan satu baris JSON berisi metadata error dan rantai cause', () => {
    const cause = Object.assign(new Error('relation "auth_rate_limits" does not exist'), {
      code: '42P01',
    })
    const error = Object.assign(new Error('Failed query: insert into auth_rate_limits\nparams: ip,email@example.com'), {
      cause,
      statusCode: 500,
    })

    const line = formatSafeErrorLog('[auth-login]', error, {
      stage: 'rate_limit_ip',
      method: 'post',
      path: '/api/v1/auth/login?token=abc',
      status: 500,
      code: 'INTERNAL_SERVER_ERROR',
      ray: '8f1a-abc',
    })

    expect(line.startsWith('[auth-login] ')).toBe(true)

    const parsed = JSON.parse(line.slice('[auth-login] '.length)) as {
      stage: string
      method: string
      path: string
      ray: string
      error: { message: string, cause: { message: string, code: string } }
    }

    expect(parsed.stage).toBe('rate_limit_ip')
    expect(parsed.method).toBe('POST')
    expect(parsed.path).toBe('/api/v1/auth/login')
    expect(parsed.ray).toBe('8f1a-abc')
    expect(parsed.error.message).not.toContain('email@example.com')
    expect(parsed.error.message).toContain('params: [redacted]')
    expect(parsed.error.cause.code).toBe('42P01')
    expect(parsed.error.cause.message).toContain('auth_rate_limits')
  })

  it('tidak mencatat properti params/query milik error driver', () => {
    const error = Object.assign(new Error('Failed query: select 1\nparams: rahasia'), {
      query: 'select * from users where password_hash = $1',
      params: ['$argon2id$hash', 'admin@katha.web.id'],
    })

    const line = formatSafeErrorLog('[api-error]', error, { method: 'POST', path: '/api/v1/auth/login' })

    expect(line).not.toContain('$argon2id$hash')
    expect(line).not.toContain('admin@katha.web.id')
    expect(line).not.toContain('password_hash')
  })

  it('menangani nilai non-Error dan cause melingkar tanpa melempar', () => {
    const line = formatSafeErrorLog('[api-error]', 'boom rahasia password=abc', {})

    expect(line).toContain('NonError')

    const circular = new Error('root') as Error & { cause?: unknown }
    circular.cause = circular

    expect(() => formatSafeErrorLog('[api-error]', circular)).not.toThrow()
    expect(formatSafeErrorLog('[api-error]', circular)).toContain('CircularError')
  })
})
