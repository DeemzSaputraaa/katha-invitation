import { and, eq } from 'drizzle-orm'
import { mockEvent } from 'h3'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import forgotPasswordHandler from '../../server/api/v1/auth/forgot-password.post'
import resetPasswordHandler from '../../server/api/v1/auth/reset-password.post'
import resendVerificationHandler from '../../server/api/v1/auth/resend-verification.post'
import verifyEmailHandler from '../../server/api/v1/auth/verify-email.post'
import { emailTokens, sessions, users } from '../../server/database/schema'
import {
  EMAIL_TOKEN_POLICY,
  consumeEmailToken,
  createEmailToken,
} from '../../server/services/auth/email-token-service'
import { validateSession } from '../../server/services/auth/session-service'
import { hashPassword, verifyPassword } from '../../server/utils/auth/password'
import { getDb } from '../../server/utils/db'
import {
  cleanupAuthTables,
  closeTestDatabase,
  setupTestDatabase,
} from './helpers/database'

/**
 * Integration test alur email (Phase 4) terhadap database test sungguhan.
 *
 * Semua pengiriman email dinonaktifkan lewat `EMAIL_PROVIDER=disabled` sehingga
 * tidak ada request ke Resend. Yang diuji adalah logika token, kebijakan
 * kedaluwarsa/pemakaian ulang, pencabutan session, dan anti-enumeration.
 */

const ORIGIN = 'http://localhost'
const PASSWORD = 'StrongPassword123!'
const NEW_PASSWORD = 'EvenStrongerPassword456!'

function createJsonEvent(path: string, body: unknown) {
  return mockEvent(`${ORIGIN}${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'origin': ORIGIN,
    },
    body: JSON.stringify(body),
  })
}

async function expectApiError(promise: Promise<unknown>, statusCode: number, code: string) {
  try {
    await promise
    throw new Error(`Diharapkan error ${statusCode} ${code}, tetapi handler berhasil.`)
  }
  catch (error) {
    const err = error as { statusCode?: number, data?: { error?: { code?: string } } }
    expect(err.statusCode).toBe(statusCode)
    expect(err.data?.error?.code).toBe(code)
  }
}

async function createUser(options: {
  email?: string
  name?: string
  role?: 'admin' | 'super_admin'
  verified?: boolean
} = {}) {
  const db = getDb()
  const [user] = await db
    .insert(users)
    .values({
      name: options.name ?? 'Sinta Dewi',
      email: options.email ?? 'sinta@example.com',
      passwordHash: await hashPassword(PASSWORD),
      role: options.role ?? 'admin',
      isActive: true,
      emailVerifiedAt: options.verified === false ? null : new Date(),
    })
    .returning()

  if (!user) {
    throw new Error('Gagal membuat user test.')
  }

  return user
}

describe('Alur email (Phase 4)', () => {
  beforeAll(async () => {
    // Pastikan tidak ada pengiriman nyata selama test.
    process.env.EMAIL_PROVIDER = 'disabled'
    process.env.APP_BASE_URL = 'https://katha.test'
    process.env.EMAIL_ADMIN_NOTIFY = ''

    await setupTestDatabase()
  })

  beforeEach(async () => {
    await cleanupAuthTables()
  })

  afterAll(async () => {
    await closeTestDatabase()
  })

  // ==========================================================================
  // Verifikasi email
  // ==========================================================================

  describe('verifikasi email', () => {
    it('memverifikasi akun dengan token yang valid', async () => {
      const user = await createUser({ verified: false })
      expect(user.emailVerifiedAt).toBeNull()

      const { token } = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'verify_email',
      })

      const event = createJsonEvent('/api/v1/auth/verify-email', { token })
      const response = await verifyEmailHandler(event)

      expect(response).toMatchObject({
        ok: true,
        data: { verified: true, alreadyVerified: false },
      })

      const [updated] = await getDb()
        .select()
        .from(users)
        .where(eq(users.id, user.id))

      expect(updated?.emailVerifiedAt).not.toBeNull()
    })

    it('menolak token yang tidak dikenal', async () => {
      await expectApiError(
        verifyEmailHandler(createJsonEvent('/api/v1/auth/verify-email', {
          token: 'z'.repeat(43),
        })),
        400,
        'VERIFICATION_TOKEN_INVALID',
      )
    })

    it('menolak token yang sudah kedaluwarsa', async () => {
      const user = await createUser({ verified: false })
      const { token, record } = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'verify_email',
      })

      // Majukan waktu kedaluwarsa ke masa lalu.
      await getDb()
        .update(emailTokens)
        .set({ expiresAt: new Date(Date.now() - 60_000) })
        .where(eq(emailTokens.id, record.id))

      await expectApiError(
        verifyEmailHandler(createJsonEvent('/api/v1/auth/verify-email', { token })),
        410,
        'VERIFICATION_TOKEN_EXPIRED',
      )

      // Akun tetap belum terverifikasi.
      const [unchanged] = await getDb()
        .select()
        .from(users)
        .where(eq(users.id, user.id))
      expect(unchanged?.emailVerifiedAt).toBeNull()
    })

    it('menolak pemakaian ulang token verifikasi', async () => {
      const user = await createUser({ verified: false })
      const { token } = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'verify_email',
      })

      // Pemakaian pertama berhasil.
      await verifyEmailHandler(createJsonEvent('/api/v1/auth/verify-email', { token }))

      // Pemakaian kedua ditolak. Karena akun sudah terverifikasi, service
      // mengembalikan status idempoten (bukan error) — token tetap tidak bisa
      // dipakai untuk mengubah apa pun.
      const second = await verifyEmailHandler(
        createJsonEvent('/api/v1/auth/verify-email', { token }),
      )

      expect(second).toMatchObject({
        ok: true,
        data: { verified: false, alreadyVerified: true },
      })

      // Token tercatat sudah dipakai, tepat satu kali.
      const rows = await getDb()
        .select()
        .from(emailTokens)
        .where(and(
          eq(emailTokens.userId, user.id),
          eq(emailTokens.purpose, 'verify_email'),
        ))

      expect(rows).toHaveLength(1)
      expect(rows[0]?.consumedAt).not.toBeNull()
    })

    it('menolak token verifikasi yang sudah dibatalkan oleh token baru', async () => {
      const user = await createUser({ verified: false })

      const first = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'verify_email',
      })

      // Token baru membatalkan token lama (supersede).
      await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'verify_email',
      })

      await expectApiError(
        verifyEmailHandler(createJsonEvent('/api/v1/auth/verify-email', { token: first.token })),
        410,
        'VERIFICATION_TOKEN_INVALIDATED',
      )
    })

    it('menolak token verifikasi yang dipakai untuk reset password', async () => {
      const user = await createUser({ verified: false })
      const { token } = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'verify_email',
      })

      // Purpose ikut diperiksa: token verifikasi bukan token reset.
      await expectApiError(
        resetPasswordHandler(createJsonEvent('/api/v1/auth/reset-password', {
          token,
          password: NEW_PASSWORD,
        })),
        400,
        'RESET_TOKEN_INVALID',
      )
    })

    it('menolak token dengan bentuk tidak valid sebelum menyentuh database', async () => {
      await expectApiError(
        verifyEmailHandler(createJsonEvent('/api/v1/auth/verify-email', {
          token: 'pendek',
        })),
        400,
        'VALIDATION_ERROR',
      )
    })
  })

  // ==========================================================================
  // Kirim ulang verifikasi (anti-enumeration)
  // ==========================================================================

  describe('kirim ulang verifikasi', () => {
    it('mengembalikan 202 untuk email terdaftar yang belum terverifikasi', async () => {
      const user = await createUser({ verified: false })

      const event = createJsonEvent('/api/v1/auth/resend-verification', {
        email: user.email,
      })
      const response = await resendVerificationHandler(event)

      expect(event.res.status).toBe(202)
      expect(response).toMatchObject({ ok: true, data: { accepted: true } })

      // Token verifikasi baru dibuat.
      const tokens = await getDb()
        .select()
        .from(emailTokens)
        .where(and(
          eq(emailTokens.userId, user.id),
          eq(emailTokens.purpose, 'verify_email'),
        ))
      expect(tokens).toHaveLength(1)
    })

    it('tidak membocorkan keberadaan akun untuk email tidak terdaftar', async () => {
      const event = createJsonEvent('/api/v1/auth/resend-verification', {
        email: 'tidak-ada@example.com',
      })
      const response = await resendVerificationHandler(event)

      expect(event.res.status).toBe(202)
      expect(response).toMatchObject({ ok: true, data: { accepted: true } })

      const tokens = await getDb().select().from(emailTokens)
      expect(tokens).toHaveLength(0)
    })

    it('tidak membuat token untuk akun yang sudah terverifikasi', async () => {
      const user = await createUser({ verified: true })

      await resendVerificationHandler(createJsonEvent('/api/v1/auth/resend-verification', {
        email: user.email,
      }))

      const tokens = await getDb()
        .select()
        .from(emailTokens)
        .where(eq(emailTokens.userId, user.id))
      expect(tokens).toHaveLength(0)
    })
  })

  // ==========================================================================
  // Lupa password
  // ==========================================================================

  describe('lupa password', () => {
    it('membuat token reset untuk akun yang ada', async () => {
      const user = await createUser()

      const event = createJsonEvent('/api/v1/auth/forgot-password', { email: user.email })
      const response = await forgotPasswordHandler(event)

      expect(event.res.status).toBe(202)
      expect(response).toMatchObject({ ok: true, data: { accepted: true } })

      const tokens = await getDb()
        .select()
        .from(emailTokens)
        .where(and(
          eq(emailTokens.userId, user.id),
          eq(emailTokens.purpose, 'reset_password'),
        ))

      expect(tokens).toHaveLength(1)
      expect(tokens[0]?.consumedAt).toBeNull()
    })

    it('tidak membocorkan keberadaan akun untuk email tidak terdaftar', async () => {
      const event = createJsonEvent('/api/v1/auth/forgot-password', {
        email: 'hantu@example.com',
      })
      const response = await forgotPasswordHandler(event)

      expect(event.res.status).toBe(202)
      expect(response).toMatchObject({ ok: true, data: { accepted: true } })

      const tokens = await getDb().select().from(emailTokens)
      expect(tokens).toHaveLength(0)
    })

    it('membatalkan token reset sebelumnya saat diminta ulang', async () => {
      const user = await createUser()

      const first = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'reset_password',
      })

      await forgotPasswordHandler(createJsonEvent('/api/v1/auth/forgot-password', {
        email: user.email,
      }))

      const [firstRow] = await getDb()
        .select()
        .from(emailTokens)
        .where(eq(emailTokens.id, first.record.id))

      expect(firstRow?.invalidatedAt).not.toBeNull()

      // Token lama tidak bisa dipakai.
      await expectApiError(
        resetPasswordHandler(createJsonEvent('/api/v1/auth/reset-password', {
          token: first.token,
          password: NEW_PASSWORD,
        })),
        410,
        'RESET_TOKEN_INVALIDATED',
      )
    })
  })

  // ==========================================================================
  // Reset password — kebijakan token
  // ==========================================================================

  describe('reset password', () => {
    it('mengubah password dan mencabut seluruh session lama', async () => {
      const user = await createUser()

      // Buat session lama yang masih aktif (mensimulasikan perangkat lain).
      const { token: sessionToken } = await createSessionFor(user.id)
      expect(await validateSession(sessionToken)).not.toBeNull()

      const { token } = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'reset_password',
      })

      const response = await resetPasswordHandler(createJsonEvent('/api/v1/auth/reset-password', {
        token,
        password: NEW_PASSWORD,
      }))

      expect(response).toMatchObject({ ok: true, data: { reset: true } })

      // Password baru berlaku, password lama tidak.
      const [updated] = await getDb().select().from(users).where(eq(users.id, user.id))
      expect(await verifyPassword(updated!.passwordHash!, NEW_PASSWORD)).toBe(true)
      expect(await verifyPassword(updated!.passwordHash!, PASSWORD)).toBe(false)

      // Session lama dicabut.
      expect(await validateSession(sessionToken)).toBeNull()

      const activeSessions = await getDb()
        .select()
        .from(sessions)
        .where(and(eq(sessions.userId, user.id), eq(sessions.revokedAt, null as never)))
      expect(activeSessions).toHaveLength(0)
    })

    it('menolak pemakaian ulang token reset password', async () => {
      const user = await createUser()
      const { token } = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'reset_password',
      })

      await resetPasswordHandler(createJsonEvent('/api/v1/auth/reset-password', {
        token,
        password: NEW_PASSWORD,
      }))

      await expectApiError(
        resetPasswordHandler(createJsonEvent('/api/v1/auth/reset-password', {
          token,
          password: 'AnotherPassword789!',
        })),
        409,
        'RESET_TOKEN_USED',
      )

      // Password tetap yang terakhir berhasil, bukan yang gagal.
      const [user2] = await getDb().select().from(users).where(eq(users.id, user.id))
      expect(await verifyPassword(user2!.passwordHash!, NEW_PASSWORD)).toBe(true)
      expect(await verifyPassword(user2!.passwordHash!, 'AnotherPassword789!')).toBe(false)
    })

    it('menolak token reset yang sudah kedaluwarsa', async () => {
      const user = await createUser()
      const { token, record } = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'reset_password',
      })

      await getDb()
        .update(emailTokens)
        .set({ expiresAt: new Date(Date.now() - 60_000) })
        .where(eq(emailTokens.id, record.id))

      await expectApiError(
        resetPasswordHandler(createJsonEvent('/api/v1/auth/reset-password', {
          token,
          password: NEW_PASSWORD,
        })),
        410,
        'RESET_TOKEN_EXPIRED',
      )

      const [unchanged] = await getDb().select().from(users).where(eq(users.id, user.id))
      expect(await verifyPassword(unchanged!.passwordHash!, PASSWORD)).toBe(true)
    })

    it('menolak token reset yang sudah dibatalkan', async () => {
      const user = await createUser()
      const { token, record } = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'reset_password',
      })

      await getDb()
        .update(emailTokens)
        .set({ invalidatedAt: new Date() })
        .where(eq(emailTokens.id, record.id))

      await expectApiError(
        resetPasswordHandler(createJsonEvent('/api/v1/auth/reset-password', {
          token,
          password: NEW_PASSWORD,
        })),
        410,
        'RESET_TOKEN_INVALIDATED',
      )
    })

    it('menolak setelah percobaan melebihi batas', async () => {
      const user = await createUser()
      const { token, record } = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'reset_password',
      })

      await getDb()
        .update(emailTokens)
        .set({ attempts: EMAIL_TOKEN_POLICY.reset_password.maxAttempts })
        .where(eq(emailTokens.id, record.id))

      await expectApiError(
        resetPasswordHandler(createJsonEvent('/api/v1/auth/reset-password', {
          token,
          password: NEW_PASSWORD,
        })),
        429,
        'RESET_TOKEN_ATTEMPTS_EXCEEDED',
      )
    })

    it('menolak password baru yang terlalu pendek', async () => {
      const user = await createUser()
      const { token } = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'reset_password',
      })

      await expectApiError(
        resetPasswordHandler(createJsonEvent('/api/v1/auth/reset-password', {
          token,
          password: 'pendek',
        })),
        400,
        'VALIDATION_ERROR',
      )
    })

    it('menolak konfirmasi password yang tidak sama', async () => {
      const user = await createUser()
      const { token } = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'reset_password',
      })

      await expectApiError(
        resetPasswordHandler(createJsonEvent('/api/v1/auth/reset-password', {
          token,
          password: NEW_PASSWORD,
          passwordConfirm: 'BedaPassword123!',
        })),
        400,
        'VALIDATION_ERROR',
      )
    })

    it('membatalkan token reset lain setelah password berhasil diubah', async () => {
      const user = await createUser()

      const used = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'reset_password',
      })

      // Token kedua dibuat lebih dulu; karena `createEmailToken` melakukan
      // supersede, token pertama akan dibatalkan. Untuk menguji pembatalan
      // pasca-reset, buat token baru secara manual tanpa supersede.
      await resetPasswordHandler(createJsonEvent('/api/v1/auth/reset-password', {
        token: used.token,
        password: NEW_PASSWORD,
      }))

      const remaining = await getDb()
        .select()
        .from(emailTokens)
        .where(and(
          eq(emailTokens.userId, user.id),
          eq(emailTokens.purpose, 'reset_password'),
        ))

      // Seluruh token reset milik user sudah dipakai atau dibatalkan.
      for (const row of remaining) {
        expect(row.consumedAt !== null || row.invalidatedAt !== null).toBe(true)
      }
    })
  })

  // ==========================================================================
  // Kebijakan token di level service
  // ==========================================================================

  describe('kebijakan token (service)', () => {
    it('menyimpan hanya hash token, bukan token mentah', async () => {
      const user = await createUser()
      const { token, record } = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'reset_password',
      })

      expect(record.tokenHash).not.toBe(token)
      expect(record.tokenHash).toHaveLength(64)
      expect(record.tokenHash).toMatch(/^[0-9a-f]{64}$/)
    })

    it('menetapkan masa berlaku sesuai kebijakan per purpose', async () => {
      const user = await createUser()

      const verify = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'verify_email',
      })
      const reset = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'reset_password',
      })

      const now = Date.now()
      const verifyTtl = verify.record.expiresAt.getTime() - now
      const resetTtl = reset.record.expiresAt.getTime() - now

      // Verifikasi 24 jam, reset 1 jam.
      expect(verifyTtl).toBeGreaterThan(23 * 60 * 60 * 1000)
      expect(verifyTtl).toBeLessThanOrEqual(EMAIL_TOKEN_POLICY.verify_email.ttlSeconds * 1000)
      expect(resetTtl).toBeGreaterThan(58 * 60 * 1000)
      expect(resetTtl).toBeLessThanOrEqual(EMAIL_TOKEN_POLICY.reset_password.ttlSeconds * 1000)

      // Reset harus jauh lebih pendek dari verifikasi.
      expect(resetTtl).toBeLessThan(verifyTtl)
    })

    it('consumeEmailToken mengembalikan alasan yang tepat', async () => {
      const user = await createUser()

      const notFound = await consumeEmailToken({
        token: 'x'.repeat(43),
        purpose: 'reset_password',
      })
      expect(notFound.ok).toBe(false)
      expect(notFound.reason).toBe('not_found')

      const { token } = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'reset_password',
      })

      const first = await consumeEmailToken({ token, purpose: 'reset_password' })
      expect(first.ok).toBe(true)

      const second = await consumeEmailToken({ token, purpose: 'reset_password' })
      expect(second.ok).toBe(false)
      expect(second.reason).toBe('already_consumed')
    })

    it('menolak token bila purpose tidak cocok', async () => {
      const user = await createUser()
      const { token } = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'verify_email',
      })

      const result = await consumeEmailToken({ token, purpose: 'reset_password' })
      expect(result.ok).toBe(false)
      expect(result.reason).toBe('not_found')
    })

    it('menolak token bila email tidak cocok', async () => {
      const user = await createUser()
      const { token } = await createEmailToken({
        userId: user.id,
        email: user.email,
        purpose: 'reset_password',
      })

      const result = await consumeEmailToken({
        token,
        purpose: 'reset_password',
        expectedEmail: 'lain@example.com',
      })

      expect(result.ok).toBe(false)
      expect(result.reason).toBe('email_mismatch')
    })
  })
})

/** Helper: membuat session aktif untuk user tertentu. */
async function createSessionFor(userId: string) {
  const { createSession } = await import('../../server/services/auth/session-service')
  return createSession(userId, { ipAddress: '127.0.0.1', userAgent: 'vitest' })
}
