import { and, eq, isNull, sql } from 'drizzle-orm'
import type { SessionRecord, UserRecord } from '../../database/schema'
import { sessions, users } from '../../database/schema'
import { getAuthConfig } from '../../utils/auth/config'
import { generateCsrfToken, generateSessionToken, hashToken } from '../../utils/auth/tokens'
import type { AppDatabase } from '../../utils/db'
import { getDb } from '../../utils/db'

/**
 * Executor database.
 *
 * Driver HTTP Neon tidak mendukung `db.transaction()`, sehingga seluruh operasi
 * dijalankan langsung pada instance utama (`AppDatabase`). Tipe ini dipertahankan
 * agar pemanggil tidak perlu berubah ketika driver diganti lagi.
 */
export type SessionExecutor = AppDatabase

export interface SessionRequestMeta {
  ipAddress?: string | null
  userAgent?: string | null
}

export interface CreatedSession {
  session: SessionRecord
  /** Token mentah; hanya untuk cookie, tidak pernah disimpan/dilog. */
  token: string
  /** Token CSRF mentah; disimpan sebagai hash di database. */
  csrfToken: string
  expiresAt: Date
}

export interface ValidSession {
  session: SessionRecord
  user: UserRecord
}

export interface CreateSessionOptions {
  absoluteTtlSeconds?: number
}

function sanitizeIp(value: string | null | undefined): string | null {
  if (!value) {
    return null
  }

  return value.trim().slice(0, 64) || null
}

function sanitizeUserAgent(value: string | null | undefined): string | null {
  if (!value) {
    return null
  }

  return value.trim().slice(0, 512) || null
}

/**
 * Membuat session baru. Database hanya menerima SHA-256 token; token mentah
 * dikembalikan sekali untuk ditulis ke cookie HttpOnly.
 */
export async function createSession(
  userId: string,
  meta: SessionRequestMeta = {},
  options: CreateSessionOptions = {},
  executor?: SessionExecutor,
): Promise<CreatedSession> {
  const db = executor ?? getDb()
  const config = getAuthConfig()
  const token = generateSessionToken()
  const csrfToken = generateCsrfToken()
  const createdAt = new Date()
  const ttlSeconds = options.absoluteTtlSeconds ?? config.sessionAbsoluteTtlSeconds
  const expiresAt = new Date(createdAt.getTime() + ttlSeconds * 1000)

  const [session] = await db
    .insert(sessions)
    .values({
      userId,
      tokenHash: hashToken(token),
      csrfTokenHash: hashToken(csrfToken),
      userAgent: sanitizeUserAgent(meta.userAgent),
      ipAddress: sanitizeIp(meta.ipAddress),
      createdAt,
      lastSeenAt: createdAt,
      expiresAt,
    })
    .returning()

  if (!session) {
    throw new Error('Gagal membuat session.')
  }

  return {
    session,
    token,
    csrfToken,
    expiresAt,
  }
}

async function revokeSession(
  sessionId: string,
  reason: string,
  executor?: SessionExecutor,
): Promise<void> {
  const db = executor ?? getDb()

  await db
    .update(sessions)
    .set({
      revokedAt: new Date(),
      revokedReason: reason.slice(0, 32),
    })
    .where(and(eq(sessions.id, sessionId), isNull(sessions.revokedAt)))
}

/**
 * Memvalidasi token session terhadap database dan status user terkini.
 * Role TIDAK pernah diambil dari cookie.
 */
export async function validateSession(
  rawToken: string | null | undefined,
  options: { touch?: boolean } = {},
): Promise<ValidSession | null> {
  if (!rawToken || rawToken.length < 32) {
    return null
  }

  const db = getDb()
  const config = getAuthConfig()
  const tokenHash = hashToken(rawToken)
  const [row] = await db
    .select({
      session: sessions,
      user: users,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.tokenHash, tokenHash))
    .limit(1)

  if (!row) {
    return null
  }

  const now = new Date()
  const { session, user } = row

  if (session.revokedAt !== null) {
    return null
  }

  if (session.expiresAt.getTime() <= now.getTime()) {
    await revokeSession(session.id, 'absolute_expired')
    return null
  }

  const idleCutoff = now.getTime() - config.sessionIdleTtlSeconds * 1000

  if (session.lastSeenAt.getTime() <= idleCutoff) {
    await revokeSession(session.id, 'idle_timeout')
    return null
  }

  if (!user.isActive || user.deletedAt !== null) {
    await revokeSession(session.id, 'user_inactive')
    return null
  }

  // Throttle update agar tidak menulis ke database pada setiap request.
  if (options.touch !== false && now.getTime() - session.lastSeenAt.getTime() > 60_000) {
    await db
      .update(sessions)
      .set({ lastSeenAt: now })
      .where(and(eq(sessions.id, session.id), isNull(sessions.revokedAt)))

    return {
      session: { ...session, lastSeenAt: now },
      user,
    }
  }

  return { session, user }
}

export async function revokeSessionById(
  sessionId: string,
  reason = 'logout',
  executor?: SessionExecutor,
): Promise<void> {
  await revokeSession(sessionId, reason, executor)
}

export async function revokeSessionByToken(rawToken: string, reason = 'logout'): Promise<void> {
  if (!rawToken) {
    return
  }

  const db = getDb()
  const [session] = await db
    .select({ id: sessions.id })
    .from(sessions)
    .where(eq(sessions.tokenHash, hashToken(rawToken)))
    .limit(1)

  if (session) {
    await revokeSession(session.id, reason)
  }
}

/** Logout-all: mencabut seluruh session aktif milik user. */
export async function revokeAllSessionsForUser(
  userId: string,
  reason = 'logout_all',
  executor?: SessionExecutor,
): Promise<number> {
  const db = executor ?? getDb()
  const revoked = await db
    .update(sessions)
    .set({
      revokedAt: new Date(),
      revokedReason: reason.slice(0, 32),
    })
    .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)))
    .returning({ id: sessions.id })

  return revoked.length
}

/**
 * Rotasi token CSRF untuk session aktif. Token mentah baru dikembalikan ke
 * pemanggil untuk ditulis ke cookie; database hanya menyimpan hash.
 */
export async function rotateCsrfToken(sessionId: string): Promise<string> {
  const db = getDb()
  const csrfToken = generateCsrfToken()

  await db
    .update(sessions)
    .set({ csrfTokenHash: hashToken(csrfToken) })
    .where(and(eq(sessions.id, sessionId), isNull(sessions.revokedAt)))

  return csrfToken
}

/** Pembersihan session yang sudah kedaluwarsa/dicabut (dapat dijadwalkan terpisah). */
export async function deleteExpiredSessions(olderThanHours = 24): Promise<number> {
  const db = getDb()
  const cutoff = new Date(Date.now() - olderThanHours * 60 * 60 * 1000)
  const deleted = await db
    .delete(sessions)
    .where(sql`${sessions.expiresAt} <= ${cutoff}`)
    .returning({ id: sessions.id })

  return deleted.length
}
