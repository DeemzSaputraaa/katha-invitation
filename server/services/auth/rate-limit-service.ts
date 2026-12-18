import { lt, sql } from 'drizzle-orm'
import { authRateLimits } from '../../database/schema'
import { getDb } from '../../utils/db'

export interface RateLimitPolicy {
  /** Jumlah percobaan yang diizinkan dalam satu window. */
  limit: number
  /** Panjang window dalam detik. */
  windowSeconds: number
  /** Durasi blokir setelah limit terlampaui. */
  blockSeconds: number
}

export interface RateLimitResult {
  allowed: boolean
  attempts: number
  blockedUntil: Date | null
  retryAfterSeconds: number
}

function assertPolicy(policy: RateLimitPolicy): void {
  if (
    !Number.isInteger(policy.limit) || policy.limit < 1
    || !Number.isInteger(policy.windowSeconds) || policy.windowSeconds < 1
    || !Number.isInteger(policy.blockSeconds) || policy.blockSeconds < 1
  ) {
    throw new Error('Konfigurasi rate limit tidak valid.')
  }
}

function assertKey(key: string): void {
  if (!key || key.length > 255) {
    throw new Error('Key rate limit tidak valid.')
  }
}

/**
 * Atomic fixed-window rate limiter berbasis PostgreSQL.
 *
 * Seluruh perubahan bucket dilakukan dalam satu statement INSERT ... ON CONFLICT
 * DO UPDATE sehingga aman terhadap request paralel dan multi-instance.
 * Blokir yang sudah kedaluwarsa memulai window baru.
 */
export async function consumeRateLimit(
  key: string,
  policy: RateLimitPolicy,
): Promise<RateLimitResult> {
  assertKey(key)
  assertPolicy(policy)

  const db = getDb()
  const windowExpired = sql`(
    ${authRateLimits.windowStartedAt} <= now() - (${policy.windowSeconds} * interval '1 second')
    or (
      ${authRateLimits.blockedUntil} is not null
      and ${authRateLimits.blockedUntil} <= now()
    )
  )`
  const currentlyBlocked = sql`(
    ${authRateLimits.blockedUntil} is not null
    and ${authRateLimits.blockedUntil} > now()
  )`

  const [row] = await db
    .insert(authRateLimits)
    .values({
      key,
      attempts: 1,
      windowStartedAt: sql`now()`,
      updatedAt: sql`now()`,
    })
    .onConflictDoUpdate({
      target: authRateLimits.key,
      set: {
        attempts: sql`case
          when ${currentlyBlocked} then ${authRateLimits.attempts}
          when ${windowExpired} then 1
          else ${authRateLimits.attempts} + 1
        end`,
        windowStartedAt: sql`case
          when ${currentlyBlocked} then ${authRateLimits.windowStartedAt}
          when ${windowExpired} then now()
          else ${authRateLimits.windowStartedAt}
        end`,
        blockedUntil: sql`case
          when ${currentlyBlocked} then ${authRateLimits.blockedUntil}
          when ${windowExpired} then null
          when ${authRateLimits.attempts} + 1 > ${policy.limit}
            then now() + (${policy.blockSeconds} * interval '1 second')
          else null
        end`,
        updatedAt: sql`now()`,
      },
    })
    .returning({
      attempts: authRateLimits.attempts,
      blockedUntil: authRateLimits.blockedUntil,
    })

  if (!row) {
    throw new Error('Gagal memperbarui counter rate limit.')
  }

  const now = Date.now()
  const blockedUntil = row.blockedUntil
  const blocked = blockedUntil !== null && blockedUntil.getTime() > now

  return {
    allowed: !blocked,
    attempts: row.attempts,
    blockedUntil: blocked ? blockedUntil : null,
    retryAfterSeconds: blocked
      ? Math.max(1, Math.ceil((blockedUntil.getTime() - now) / 1000))
      : 0,
  }
}

/** Membersihkan bucket lama agar tabel tidak tumbuh tanpa batas. */
export async function cleanupExpiredRateLimits(olderThanHours = 24): Promise<number> {
  const db = getDb()
  const cutoff = new Date(Date.now() - olderThanHours * 60 * 60 * 1000)
  const deleted = await db
    .delete(authRateLimits)
    .where(lt(authRateLimits.updatedAt, cutoff))
    .returning({ key: authRateLimits.key })

  return deleted.length
}
