import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { mockEvent } from 'h3'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import loginHandler from '../../server/api/v1/auth/login.post'
import logoutAllHandler from '../../server/api/v1/auth/logout-all.post'
import logoutHandler from '../../server/api/v1/auth/logout.post'
import sessionHandler from '../../server/api/v1/auth/session.get'
import { authRateLimits, sessions, users } from '../../server/database/schema'
import { consumeRateLimit } from '../../server/services/auth/rate-limit-service'
import { createSession, validateSession } from '../../server/services/auth/session-service'
import { hashPassword } from '../../server/utils/auth/password'
import { hashToken } from '../../server/utils/auth/tokens'
import { getAuthCookieNames } from '../../server/utils/auth/cookies'
import { requireStaffAccess, requireVerifiedActor } from '../../server/utils/auth-context'
import { getDb } from '../../server/utils/db'
import authMiddleware from '../../server/middleware/10.auth'
import {
  cleanupAuthTables,
  closeTestDatabase,
  getTestSql,
  setupTestDatabase,
} from './helpers/database'

const ORIGIN = 'http://localhost'
const PASSWORD = 'StrongPassword123!'

interface AuthResponseBody {
  ok: boolean
  data: {
    user: Record<string, unknown>
    csrfToken: string
    session?: Record<string, unknown>
  }
}

function createJsonEvent(
  path: string,
  body?: unknown,
  options: { method?: string, origin?: string | null, headers?: Record<string, string> } = {},
) {
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    ...options.headers,
  }

  if (options.origin !== null) {
    headers.origin = options.origin ?? ORIGIN
  }

  return mockEvent(`${ORIGIN}${path}`, {
    method: options.method ?? 'POST',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

function createGetEvent(path: string, headers: Record<string, string> = {}) {
  return mockEvent(`${ORIGIN}${path}`, {
    method: 'GET',
    headers,
  })
}

function getSetCookie(event: ReturnType<typeof mockEvent>, name: string): string {
  const cookie = event.res.headers
    .getSetCookie()
    .find(value => value.startsWith(`${name}=`))

  if (!cookie) {
    throw new Error(`Cookie ${name} tidak ditemukan pada response.`)
  }

  return cookie
}

function cookieHeaderFrom(event: ReturnType<typeof mockEvent>): string {
  return event.res.headers
    .getSetCookie()
    .map(cookie => cookie.split(';')[0])
    .join('; ')
}

function rawCookieValue(setCookie: string): string {
  return setCookie.split(';')[0].slice(setCookie.indexOf('=') + 1)
}

async function createVerifiedUser(
  email: string,
  options: { isActive?: boolean, deletedAt?: Date | null, verified?: boolean, role?: 'admin' | 'super_admin' } = {},
) {
  const db = getDb()
  const [user] = await db.insert(users).values({
    name: 'Test Staff',
    email: email.toLowerCase(),
    passwordHash: await hashPassword(PASSWORD),
    role: options.role ?? 'admin',
    isActive: options.isActive ?? true,
    emailVerifiedAt: options.verified === false ? null : new Date(),
    deletedAt: options.deletedAt ?? null,
  }).returning()

  if (!user) {
    throw new Error('Gagal membuat user test.')
  }

  return user
}

async function loginViaEndpoint(email: string, password = PASSWORD) {
  const event = createJsonEvent('/api/v1/auth/login', { email, password })
  const body = await loginHandler(event) as AuthResponseBody

  return {
    event,
    body,
    cookies: cookieHeaderFrom(event),
    csrfToken: body.data.csrfToken,
    sessionSetCookie: getSetCookie(event, getAuthCookieNames().session),
    csrfSetCookie: getSetCookie(event, getAuthCookieNames().csrf),
  }
}

beforeAll(async () => {
  await setupTestDatabase()
})

beforeEach(async () => {
  await cleanupAuthTables()
})

afterAll(async () => {
  await closeTestDatabase()
})

describe('registrasi publik', () => {
  it('tidak menyediakan endpoint registrasi publik', () => {
    const dir = join(process.cwd(), 'server', 'api', 'v1', 'auth')
    const files = readdirSync(dir)

    // Akun staff hanya dibuat lewat seed / dashboard super_admin.
    expect(files).not.toContain('register.post.ts')
  })

  it('service auth tidak mengekspor registerUser', async () => {
    const service = await import('../../server/services/auth/auth-service')

    expect('registerUser' in service).toBe(false)
  })
})

describe('login', () => {
  it('menolak akun belum terverifikasi dan tidak membuat session', async () => {
    await createVerifiedUser('unverified@example.com', { verified: false })
    const event = createJsonEvent('/api/v1/auth/login', {
      email: 'unverified@example.com',
      password: PASSWORD,
    })

    await expect(loginHandler(event)).rejects.toMatchObject({
      statusCode: 403,
      data: { error: { code: 'EMAIL_NOT_VERIFIED' } },
    })

    const sessionRows = await getDb().select().from(sessions)
    expect(sessionRows).toHaveLength(0)
  })

  it('memberi pesan generik untuk password salah dan email tidak ditemukan', async () => {
    await createVerifiedUser('known@example.com')

    const wrongPasswordEvent = createJsonEvent('/api/v1/auth/login', {
      email: 'known@example.com',
      password: 'WrongPassword123!',
    })
    const unknownEmailEvent = createJsonEvent('/api/v1/auth/login', {
      email: 'missing@example.com',
      password: PASSWORD,
    })

    await expect(loginHandler(wrongPasswordEvent)).rejects.toMatchObject({
      statusCode: 401,
      data: { error: { code: 'INVALID_CREDENTIALS', message: 'Email atau password salah.' } },
    })
    await expect(loginHandler(unknownEmailEvent)).rejects.toMatchObject({
      statusCode: 401,
      data: { error: { code: 'INVALID_CREDENTIALS', message: 'Email atau password salah.' } },
    })
  })

  it('menolak akun nonaktif dan soft-deleted dengan respons generik', async () => {
    await createVerifiedUser('inactive@example.com', { isActive: false })
    await createVerifiedUser('deleted@example.com', { deletedAt: new Date() })

    for (const email of ['inactive@example.com', 'deleted@example.com']) {
      const event = createJsonEvent('/api/v1/auth/login', { email, password: PASSWORD })
      await expect(loginHandler(event)).rejects.toMatchObject({
        statusCode: 401,
        data: { error: { code: 'INVALID_CREDENTIALS' } },
      })
    }
  })

  it('membuat session, cookie aman, hash token, dan update last_login_at', async () => {
    const user = await createVerifiedUser('login@example.com')
    const result = await loginViaEndpoint('LOGIN@example.com')

    expect(result.body.ok).toBe(true)
    expect(result.body.data.user).toMatchObject({ id: user.id, role: 'admin' })
    expect(result.body).not.toHaveProperty('data.token')

    const { session: sessionName, csrf: csrfName } = getAuthCookieNames()
    expect(result.sessionSetCookie.toLowerCase()).toContain('httponly')
    expect(result.sessionSetCookie.toLowerCase()).toContain('samesite=lax')
    expect(result.sessionSetCookie.toLowerCase()).toContain('path=/')
    expect(result.csrfSetCookie.toLowerCase()).not.toContain('httponly')
    expect(result.sessionSetCookie).toContain(sessionName)
    expect(result.csrfSetCookie).toContain(csrfName)

    const rawSessionToken = rawCookieValue(result.sessionSetCookie)
    const rawCsrfToken = rawCookieValue(result.csrfSetCookie)
    expect(rawSessionToken).not.toBe('')
    expect(Buffer.from(rawSessionToken, 'base64url').length).toBeGreaterThanOrEqual(32)
    expect(rawCsrfToken).toBe(result.csrfToken)

    const [sessionRow] = await getDb().select().from(sessions)
    expect(sessionRow?.tokenHash).toBe(hashToken(rawSessionToken))
    expect(sessionRow?.tokenHash).not.toBe(rawSessionToken)
    expect(sessionRow?.csrfTokenHash).toBe(hashToken(rawCsrfToken))
    expect(sessionRow?.expiresAt.getTime()).toBeGreaterThan(Date.now())

    const [updatedUser] = await getDb().select().from(users).where(eq(users.id, user.id))
    expect(updatedUser?.lastLoginAt).not.toBeNull()
    expect(JSON.stringify(result.body)).not.toContain(rawSessionToken)
  })
})

describe('session', () => {
  it('mengambil role dari database, bukan dari cookie/client', async () => {
    const user = await createVerifiedUser('role@example.com')
    const login = await loginViaEndpoint('role@example.com')

    await getDb().update(users).set({ role: 'super_admin' }).where(eq(users.id, user.id))

    const event = createGetEvent('/api/v1/auth/session', { cookie: login.cookies })
    const body = await sessionHandler(event) as AuthResponseBody

    expect(body.data.user.role).toBe('super_admin')
    expect(body.data.csrfToken).toBe(login.csrfToken)
  })

  it('menolak session absolut kedaluwarsa dan menandainya revoked', async () => {
    const user = await createVerifiedUser('absolute@example.com')
    const created = await createSession(user.id, { ipAddress: '127.0.0.1' })

    await getDb()
      .update(sessions)
      .set({ expiresAt: new Date(Date.now() - 1_000) })
      .where(eq(sessions.id, created.session.id))

    await expect(validateSession(created.token)).resolves.toBeNull()

    const [sessionRow] = await getDb().select().from(sessions).where(eq(sessions.id, created.session.id))
    expect(sessionRow?.revokedReason).toBe('absolute_expired')
  })

  it('menolak session idle timeout dan menandainya revoked', async () => {
    const user = await createVerifiedUser('idle@example.com')
    const created = await createSession(user.id, { ipAddress: '127.0.0.1' })
    const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000)

    await getDb()
      .update(sessions)
      .set({ lastSeenAt: eightDaysAgo })
      .where(eq(sessions.id, created.session.id))

    await expect(validateSession(created.token)).resolves.toBeNull()

    const [sessionRow] = await getDb().select().from(sessions).where(eq(sessions.id, created.session.id))
    expect(sessionRow?.revokedReason).toBe('idle_timeout')
  })

  it('menolak session jika user dinonaktifkan atau di-soft-delete', async () => {
    const user = await createVerifiedUser('disabled-later@example.com')
    const created = await createSession(user.id, { ipAddress: '127.0.0.1' })

    await getDb().update(users).set({ isActive: false }).where(eq(users.id, user.id))

    await expect(validateSession(created.token)).resolves.toBeNull()
  })

  it('guard staff menolak akun yang belum terverifikasi', async () => {
    const user = await createVerifiedUser('guard@example.com')
    const login = await loginViaEndpoint('guard@example.com')

    await getDb().update(users).set({ emailVerifiedAt: null }).where(eq(users.id, user.id))

    const event = createGetEvent('/api/v1/auth/session', { cookie: login.cookies })
    const body = await sessionHandler(event) as AuthResponseBody

    expect(body.data.user.emailVerified).toBe(false)

    // Guard membaca aktor dari context (diisi middleware auth di request nyata).
    event.context.actor = {
      userId: user.id,
      sessionId: 'test-session',
      role: 'admin',
      email: user.email,
      name: user.name,
      emailVerified: false,
    }

    expect(() => requireVerifiedActor(event)).toThrow()
    // requireStaffAccess hanya memeriksa role, bukan status verifikasi.
    expect(requireStaffAccess(event).userId).toBe(user.id)
  })
})

describe('logout & CSRF', () => {
  it('menolak mutasi tanpa token CSRF atau dengan origin asing', async () => {
    const user = await createVerifiedUser('csrf@example.com')
    const login = await loginViaEndpoint('csrf@example.com')

    const missingToken = createJsonEvent('/api/v1/auth/logout', {}, {
      headers: { cookie: login.cookies },
    })
    await expect(authMiddleware(missingToken)).rejects.toMatchObject({
      statusCode: 403,
      data: { error: { code: 'CSRF_TOKEN_MISSING' } },
    })

    const invalidOrigin = createJsonEvent('/api/v1/auth/logout', {}, {
      origin: 'https://evil.example',
      headers: {
        cookie: login.cookies,
        'x-csrf-token': login.csrfToken,
      },
    })
    await expect(authMiddleware(invalidOrigin)).rejects.toMatchObject({
      statusCode: 403,
      data: { error: { code: 'CSRF_ORIGIN_INVALID' } },
    })

    const activeSessions = await validateSession(rawCookieValue(login.sessionSetCookie))
    expect(activeSessions?.user.id).toBe(user.id)
  })

  it('logout mencabut hanya session saat ini', async () => {
    await createVerifiedUser('logout@example.com')
    const login = await loginViaEndpoint('logout@example.com')
    const secondLogin = await loginViaEndpoint('logout@example.com')

    const event = createJsonEvent('/api/v1/auth/logout', {}, {
      headers: {
        cookie: login.cookies,
        'x-csrf-token': login.csrfToken,
      },
    })
    await authMiddleware(event)
    const body = await logoutHandler(event) as { ok: boolean }

    expect(body.ok).toBe(true)
    await expect(validateSession(rawCookieValue(login.sessionSetCookie))).resolves.toBeNull()
    await expect(validateSession(rawCookieValue(secondLogin.sessionSetCookie))).resolves.not.toBeNull()
  })

  it('logout-all mencabut seluruh session pengguna', async () => {
    await createVerifiedUser('logout-all@example.com')
    const first = await loginViaEndpoint('logout-all@example.com')
    const second = await loginViaEndpoint('logout-all@example.com')

    const event = createJsonEvent('/api/v1/auth/logout-all', {}, {
      headers: {
        cookie: first.cookies,
        'x-csrf-token': first.csrfToken,
      },
    })
    await authMiddleware(event)
    const body = await logoutAllHandler(event) as { data: { revokedSessions: number } }

    expect(body.data.revokedSessions).toBe(2)
    await expect(validateSession(rawCookieValue(first.sessionSetCookie))).resolves.toBeNull()
    await expect(validateSession(rawCookieValue(second.sessionSetCookie))).resolves.toBeNull()
  })
})

describe('rate limiter PostgreSQL atomic', () => {
  it('mengizinkan tepat sejumlah limit di bawah request paralel', async () => {
    const policy = { limit: 5, windowSeconds: 60, blockSeconds: 60 }
    const results = await Promise.all(
      Array.from({ length: 20 }, () => consumeRateLimit('test:concurrent', policy)),
    )

    expect(results.filter(result => result.allowed)).toHaveLength(5)
    expect(results.filter(result => !result.allowed)).toHaveLength(15)
    expect(results.filter(result => !result.allowed).every(result => result.retryAfterSeconds > 0)).toBe(true)

    const [row] = await getDb()
      .select()
      .from(authRateLimits)
      .where(eq(authRateLimits.key, 'test:concurrent'))
    // Lima request diizinkan; request ke-6 memicu blokir dan ikut tercatat sebagai attempt.
    expect(row?.attempts).toBe(6)
    expect(row?.blockedUntil).not.toBeNull()
  })

  it('memulai window baru setelah blokir kedaluwarsa', async () => {
    const policy = { limit: 2, windowSeconds: 60, blockSeconds: 60 }

    await consumeRateLimit('test:reset', policy)
    await consumeRateLimit('test:reset', policy)
    const blocked = await consumeRateLimit('test:reset', policy)
    expect(blocked.allowed).toBe(false)

    const sql = getTestSql()
    await sql`
      update auth_rate_limits
      set window_started_at = now() - interval '2 minutes',
          blocked_until = now() - interval '1 second'
      where key = 'test:reset'
    `

    const reset = await consumeRateLimit('test:reset', policy)
    expect(reset.allowed).toBe(true)
    expect(reset.attempts).toBe(1)
  })
})
