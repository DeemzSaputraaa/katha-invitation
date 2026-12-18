import { describe, expect, it } from 'vitest'
import {
  forgotPasswordBodySchema,
  loginBodySchema,
  normalizeEmail,
  resetPasswordBodySchema,
  verifyEmailBodySchema,
} from '../../server/utils/auth/validation'

describe('validasi body auth', () => {
  it('menormalisasi email menjadi lowercase dan trim', () => {
    const parsed = loginBodySchema.parse({
      email: '  SINTA@Example.COM ',
      password: 'password123',
    })

    expect(parsed.email).toBe('sinta@example.com')
    expect(normalizeEmail('  A@B.COM ')).toBe('a@b.com')
  })

  it('menolak field role, isActive, dan passwordHash dari client', () => {
    const base = {
      email: 'sinta@example.com',
      password: 'password123',
    }

    expect(loginBodySchema.safeParse({ ...base, role: 'admin' }).success).toBe(false)
    expect(loginBodySchema.safeParse({ ...base, isActive: true }).success).toBe(false)
    expect(loginBodySchema.safeParse({ ...base, passwordHash: 'x' }).success).toBe(false)
  })

  it('menolak password terlalu panjang dan email tidak valid', () => {
    const base = { email: 'sinta@example.com', password: 'password123' }

    expect(loginBodySchema.safeParse({ ...base, password: 'a'.repeat(129) }).success).toBe(false)
    expect(loginBodySchema.safeParse({ ...base, email: 'bukan-email' }).success).toBe(false)
    expect(loginBodySchema.safeParse({ ...base, password: '' }).success).toBe(false)
  })

  it('login strict menolak field tambahan', () => {
    expect(loginBodySchema.safeParse({
      email: 'sinta@example.com',
      password: 'password123',
      role: 'admin',
    }).success).toBe(false)

    expect(loginBodySchema.safeParse({
      email: '  SINTA@example.com ',
      password: 'password123',
    }).success).toBe(true)
  })

  it('reset password mewajibkan password minimal 8 karakter', () => {
    const token = 'a'.repeat(43)

    expect(resetPasswordBodySchema.safeParse({ token, password: 'short' }).success).toBe(false)
    expect(resetPasswordBodySchema.safeParse({ token, password: 'a'.repeat(129) }).success).toBe(false)
    expect(resetPasswordBodySchema.safeParse({ token, password: 'password123' }).success).toBe(true)
  })

  it('reset password menolak konfirmasi yang tidak sama', () => {
    const token = 'a'.repeat(43)

    expect(resetPasswordBodySchema.safeParse({
      token,
      password: 'password123',
      passwordConfirm: 'password124',
    }).success).toBe(false)

    expect(resetPasswordBodySchema.safeParse({
      token,
      password: 'password123',
      passwordConfirm: 'password123',
    }).success).toBe(true)
  })

  it('token email menolak bentuk yang jelas rusak', () => {
    expect(verifyEmailBodySchema.safeParse({ token: 'pendek' }).success).toBe(false)
    expect(verifyEmailBodySchema.safeParse({ token: 'a'.repeat(43) }).success).toBe(true)
    expect(verifyEmailBodySchema.safeParse({ token: `${'a'.repeat(42)}!` }).success).toBe(false)
  })

  it('lupa password menormalisasi email', () => {
    const parsed = forgotPasswordBodySchema.parse({ email: '  SINTA@Example.COM ' })

    expect(parsed.email).toBe('sinta@example.com')
  })
})
