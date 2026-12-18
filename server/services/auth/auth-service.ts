import { and, eq, isNull, sql } from 'drizzle-orm'
import type { UserRecord } from '../../database/schema'
import { users } from '../../database/schema'
import { createApiError } from '../../utils/api-response'
import type { LoginBody } from '../../utils/auth/validation'
import { verifyDummyPassword, verifyPassword } from '../../utils/auth/password'
import { hashToken } from '../../utils/auth/tokens'
import { normalizeEmail } from '../../utils/auth/validation'
import { getDb } from '../../utils/db'
import type { CreatedSession, SessionRequestMeta } from './session-service'
import { createSession } from './session-service'
import { consumeRateLimit, type RateLimitPolicy } from './rate-limit-service'
import { recordAuditLog, writeAuditLog } from '../admin/audit-service'

export const LOGIN_EMAIL_RATE_LIMIT: RateLimitPolicy = {
  limit: 5,
  windowSeconds: 15 * 60,
  blockSeconds: 15 * 60,
}

export const LOGIN_IP_RATE_LIMIT: RateLimitPolicy = {
  limit: 30,
  windowSeconds: 15 * 60,
  blockSeconds: 15 * 60,
}

export interface AuthRequestMeta extends SessionRequestMeta {
  ipAddress: string
}

export interface LoginResult {
  user: UserRecord
  session: CreatedSession
}

function throwRateLimited(retryAfterSeconds: number): never {
  throw createApiError(
    429,
    'RATE_LIMITED',
    'Terlalu banyak percobaan. Silakan coba lagi nanti.',
    { retryAfterSeconds },
  )
}

async function enforceRateLimit(key: string, policy: RateLimitPolicy): Promise<void> {
  const result = await consumeRateLimit(key, policy)

  if (!result.allowed) {
    throwRateLimited(result.retryAfterSeconds)
  }
}

function loginEmailKey(email: string): string {
  // Hash email agar PII tidak tersimpan di tabel rate limit.
  return `login:email:${hashToken(email)}`
}

function loginIpKey(ip: string): string {
  return `login:ip:${ip}`
}

async function findUserByEmail(email: string): Promise<UserRecord | null> {
  const db = getDb()
  const [user] = await db
    .select()
    .from(users)
    .where(and(
      isNull(users.deletedAt),
      sql`lower(${users.email}) = ${email}`,
    ))
    .limit(1)

  return user ?? null
}

function isStaffRole(role: UserRecord['role']): boolean {
  return role === 'admin' || role === 'super_admin'
}

/**
 * Mencatat login gagal untuk akun staff yang benar-benar ada.
 * Kegagalan audit tidak boleh mengubah respons autentikasi asli.
 */
async function recordStaffLoginFailure(
  user: UserRecord,
  reason: string,
  meta: AuthRequestMeta,
): Promise<void> {
  if (!isStaffRole(user.role)) {
    return
  }

  try {
    await recordAuditLog({
      actorUserId: user.id,
      actorRole: user.role,
      action: 'auth.login_failed',
      targetType: 'user',
      targetId: user.id,
      metadata: { reason },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    })
  }
  catch (error) {
    console.error('Gagal menulis audit login gagal:', error)
  }
}

/**
 * Login dengan pesan generik untuk kredensial salah dan dummy verification
 * ketika email tidak ditemukan. Session hanya dibuat untuk akun aktif,
 * tidak soft-deleted, dan sudah terverifikasi.
 */
export async function loginUser(
  input: LoginBody,
  meta: AuthRequestMeta,
): Promise<LoginResult> {
  const email = normalizeEmail(input.email)

  await enforceRateLimit(loginIpKey(meta.ipAddress), LOGIN_IP_RATE_LIMIT)
  await enforceRateLimit(loginEmailKey(email), LOGIN_EMAIL_RATE_LIMIT)

  const user = await findUserByEmail(email)
  let passwordValid = false

  if (user?.passwordHash) {
    passwordValid = await verifyPassword(user.passwordHash, input.password)
  }
  else {
    await verifyDummyPassword(input.password)
  }

  if (!user || !passwordValid) {
    if (user) {
      await recordStaffLoginFailure(user, 'invalid_credentials', meta)
    }

    throw createApiError(401, 'INVALID_CREDENTIALS', 'Email atau password salah.')
  }

  if (!user.isActive || user.deletedAt !== null) {
    await recordStaffLoginFailure(user, 'inactive_account', meta)
    // Status akun tidak dibocorkan; perlakukan seperti kredensial salah.
    throw createApiError(401, 'INVALID_CREDENTIALS', 'Email atau password salah.')
  }

  if (user.emailVerifiedAt === null) {
    await recordStaffLoginFailure(user, 'email_not_verified', meta)
    throw createApiError(
      403,
      'EMAIL_NOT_VERIFIED',
      'Akun belum terverifikasi. Verifikasi email diperlukan sebelum login.',
    )
  }

  const db = getDb()
  const now = new Date()

  // Driver HTTP Neon tidak punya transaksi interaktif. Urutan dipilih agar
  // kegagalan di tengah tidak menghasilkan login tanpa jejak audit: audit
  // ditulis lebih dulu, baru session dibuat.
  if (isStaffRole(user.role)) {
    await writeAuditLog(db, {
      actorUserId: user.id,
      actorRole: user.role,
      action: 'auth.login_success',
      targetType: 'user',
      targetId: user.id,
      metadata: { method: 'password' },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    })
  }

  const session = await createSession(
    user.id,
    { ipAddress: meta.ipAddress, userAgent: meta.userAgent },
    {},
    db,
  )

  const [updatedUser] = await db
    .update(users)
    .set({ lastLoginAt: now })
    .where(and(eq(users.id, user.id), isNull(users.deletedAt)))
    .returning()

  return {
    user: updatedUser ?? { ...user, lastLoginAt: now },
    session,
  }
}
