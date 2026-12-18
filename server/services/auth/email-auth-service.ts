import { and, eq, isNull, sql } from 'drizzle-orm'
import type { UserRecord } from '../../database/schema'
import { users } from '../../database/schema'
import { createApiError } from '../../utils/api-response'
import { hashPassword } from '../../utils/auth/password'
import { hashToken } from '../../utils/auth/tokens'
import { normalizeEmail } from '../../utils/auth/validation'
import { getDb } from '../../utils/db'
import { recordAuditLog, writeAuditLog } from '../admin/audit-service'
import type { EmailSendOutcome } from '../email/email-service'
import {
  buildAppUrl,
  sendAdminNotification,
  sendEmailsIndependently,
  sendResetPasswordEmail,
  sendVerificationEmail,
} from '../email/email-service'
import type { AuthRequestMeta } from './auth-service'
import {
  consumeEmailToken,
  createEmailToken,
  EMAIL_TOKEN_POLICY,
  invalidateAllTokensForUser,
} from './email-token-service'
import { consumeRateLimit, type RateLimitPolicy } from './rate-limit-service'
import { revokeAllSessionsForUser } from './session-service'

/**
 * Rate limit alur email.
 *
 * Permintaan email adalah operasi mahal (memanggil penyedia pihak ketiga) dan
 * menjadi sasaran utama penyalahgunaan: tanpa batas, penyerang dapat membanjiri
 * inbox korban atau menghabiskan kuota Resend.
 */
export const RESEND_VERIFICATION_EMAIL_RATE_LIMIT: RateLimitPolicy = {
  limit: 3,
  windowSeconds: 60 * 60,
  blockSeconds: 60 * 60,
}

export const RESEND_VERIFICATION_IP_RATE_LIMIT: RateLimitPolicy = {
  limit: 10,
  windowSeconds: 60 * 60,
  blockSeconds: 60 * 60,
}

export const FORGOT_PASSWORD_EMAIL_RATE_LIMIT: RateLimitPolicy = {
  limit: 3,
  windowSeconds: 60 * 60,
  blockSeconds: 60 * 60,
}

export const FORGOT_PASSWORD_IP_RATE_LIMIT: RateLimitPolicy = {
  limit: 10,
  windowSeconds: 60 * 60,
  blockSeconds: 60 * 60,
}

export const RESET_PASSWORD_IP_RATE_LIMIT: RateLimitPolicy = {
  limit: 10,
  windowSeconds: 15 * 60,
  blockSeconds: 15 * 60,
}

export const VERIFY_EMAIL_IP_RATE_LIMIT: RateLimitPolicy = {
  limit: 20,
  windowSeconds: 15 * 60,
  blockSeconds: 15 * 60,
}

function hashRateLimitKey(scope: string, value: string): string {
  // Hash agar PII (email/IP) tidak tersimpan mentah di tabel rate limit.
  return `${scope}:${hashToken(value)}`
}

async function enforceRateLimit(key: string, policy: RateLimitPolicy): Promise<void> {
  const result = await consumeRateLimit(key, policy)

  if (!result.allowed) {
    throw createApiError(
      429,
      'RATE_LIMITED',
      'Terlalu banyak permintaan. Silakan coba lagi nanti.',
      { retryAfterSeconds: result.retryAfterSeconds },
    )
  }
}

function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error

  for (let depth = 0; depth < 4 && current && typeof current === 'object'; depth += 1) {
    if ((current as { code?: unknown }).code === '23505') {
      return true
    }

    current = (current as { cause?: unknown }).cause
  }

  return false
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

// ============================================================================
// Verifikasi email
// ============================================================================

export interface VerifyEmailResult {
  /** `true` bila email baru saja diverifikasi pada request ini. */
  verified: boolean
  /** `true` bila email sudah terverifikasi sebelumnya (idempoten). */
  alreadyVerified: boolean
  user: UserRecord | null
}

/**
 * Memverifikasi email dengan token sekali pakai.
 *
 * Endpoint ini bersifat **idempoten untuk akun yang sudah terverifikasi**:
 * pengguna yang mengklik tautan dua kali tidak melihat error, karena tujuan
 * akhirnya (akun terverifikasi) sudah tercapai. Ini juga menangani kasus email
 * client yang mem-prefetch tautan.
 *
 * Token yang sudah dipakai, dibatalkan, atau kedaluwarsa tetap menghasilkan
 * error yang jelas agar pengguna tahu harus meminta tautan baru.
 */
export async function verifyEmailWithToken(
  rawToken: string,
  meta: AuthRequestMeta,
): Promise<VerifyEmailResult> {
  await enforceRateLimit(hashRateLimitKey('verify-email:ip', meta.ipAddress), VERIFY_EMAIL_IP_RATE_LIMIT)

  const result = await consumeEmailToken({ token: rawToken, purpose: 'verify_email' })

  if (!result.ok || !result.record) {
    if (result.reason === 'expired') {
      throw createApiError(
        410,
        'VERIFICATION_TOKEN_EXPIRED',
        'Tautan verifikasi sudah kedaluwarsa. Silakan minta tautan baru.',
      )
    }

    if (result.reason === 'already_consumed') {
      // Token pernah dipakai: mungkin email sudah terverifikasi lewat klik
      // pertama. Cek status akun agar pengguna tidak melihat error palsu.
      const record = result.record

      if (record) {
        const user = await findUserById(record.userId)

        if (user?.emailVerifiedAt) {
          return { verified: false, alreadyVerified: true, user }
        }
      }

      throw createApiError(
        409,
        'VERIFICATION_TOKEN_USED',
        'Tautan verifikasi sudah pernah dipakai. Silakan minta tautan baru.',
      )
    }

    if (result.reason === 'invalidated') {
      throw createApiError(
        410,
        'VERIFICATION_TOKEN_INVALIDATED',
        'Tautan verifikasi sudah tidak berlaku karena ada tautan baru. Gunakan tautan terbaru dari email Anda.',
      )
    }

    throw createApiError(
      400,
      'VERIFICATION_TOKEN_INVALID',
      'Tautan verifikasi tidak valid. Silakan minta tautan baru.',
    )
  }

  const tokenRecord = result.record
  const db = getDb()

  // Driver HTTP Neon tidak punya transaksi interaktif: update user lalu tulis
  // audit secara berurutan. Token sudah ditandai `consumed_at` sebelum ini;
  // bila update gagal, token tetap terpakai dan pengguna diminta meminta
  // tautan baru (kegagalan yang aman).
  const [updated] = await db
    .update(users)
    .set({ emailVerifiedAt: new Date() })
    .where(and(
      eq(users.id, tokenRecord.userId),
      isNull(users.deletedAt),
    ))
    .returning()

  if (!updated) {
    throw createApiError(
      400,
      'VERIFICATION_TOKEN_INVALID',
      'Tautan verifikasi tidak valid. Silakan minta tautan baru.',
    )
  }

  const verifiedUser = updated

  await writeAuditLog(db, {
    actorUserId: verifiedUser.id,
    actorRole: verifiedUser.role,
    action: 'auth.email_verified',
    targetType: 'user',
    targetId: verifiedUser.id,
    metadata: { method: 'email_token' },
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  })

  // Notifikasi admin bersifat best-effort: kegagalan email tidak boleh
  // membatalkan verifikasi yang sudah tersimpan.
  await notifyAdminsBestEffort({
    summary: 'Email staff berhasil diverifikasi',
    heading: 'Email staff terverifikasi',
    rows: [
      { label: 'Nama', value: verifiedUser.name },
      { label: 'Email', value: verifiedUser.email },
      { label: 'Role', value: verifiedUser.role },
    ],
    actionUrl: buildAdminUserUrl(),
    actionLabel: 'Buka Data Staff',
  })

  return { verified: true, alreadyVerified: false, user: verifiedUser }
}

async function findUserById(userId: string): Promise<UserRecord | null> {
  const db = getDb()
  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, userId), isNull(users.deletedAt)))
    .limit(1)

  return user ?? null
}

/**
 * Tautan tindak lanjut untuk notifikasi admin.
 *
 * Aplikasi belum punya halaman detail per pengguna, jadi tautan diarahkan ke
 * dasbor admin. URL dibuat absolut memakai `APP_BASE_URL` karena email dibuka
 * di luar aplikasi.
 */
function buildAdminUserUrl(): string | undefined {
  try {
    return buildAppUrl('/admin')
  }
  catch {
    return undefined
  }
}

interface AdminNotificationPayload {
  summary: string
  heading: string
  rows?: Array<{ label: string, value: string }>
  bodyHtml?: string
  actionUrl?: string
  actionLabel?: string
}

/** Mengirim notifikasi admin tanpa pernah menggagalkan alur utama. */
async function notifyAdminsBestEffort(payload: AdminNotificationPayload): Promise<void> {
  try {
    await sendAdminNotification({
      ...payload,
      actionUrl: payload.actionUrl,
    })
  }
  catch (error) {
    console.error('[email] notifikasi admin gagal dikirim:', error instanceof Error ? error.message : 'unknown')
  }
}

// ============================================================================
// Kirim ulang verifikasi
// ============================================================================

export interface ResendVerificationResult {
  /** Selalu `true`: respons tidak boleh membocorkan keberadaan akun. */
  accepted: boolean
  delivery: EmailSendOutcome | null
}

/**
 * Mengirim ulang email verifikasi.
 *
 * **Anti-enumeration:** respons selalu sama, baik email terdaftar maupun tidak.
 * Penyerang tidak boleh bisa memakai endpoint ini untuk memeriksa email mana
 * yang punya akun. Untuk email yang tidak ada / sudah terverifikasi, tidak ada
 * email yang dikirim dan tidak ada error.
 */
export async function resendVerificationEmail(
  rawEmail: string,
  meta: AuthRequestMeta,
): Promise<ResendVerificationResult> {
  const email = normalizeEmail(rawEmail)

  await enforceRateLimit(
    hashRateLimitKey('resend-verification:ip', meta.ipAddress),
    RESEND_VERIFICATION_IP_RATE_LIMIT,
  )
  await enforceRateLimit(
    hashRateLimitKey('resend-verification:email', email),
    RESEND_VERIFICATION_EMAIL_RATE_LIMIT,
  )

  const user = await findUserByEmail(email)

  // Tidak ada user, atau sudah terverifikasi: tidak ada yang dikirim.
  if (!user || user.emailVerifiedAt !== null) {
    return { accepted: true, delivery: null }
  }

  if (!user.isActive) {
    return { accepted: true, delivery: null }
  }

  const policy = EMAIL_TOKEN_POLICY.verify_email
  const created = await createEmailToken({
    userId: user.id,
    email: user.email,
    purpose: 'verify_email',
  })

  const delivery = await sendVerificationEmail({
    to: user.email,
    userName: user.name,
    token: created.token,
    expiresInHours: Math.round(policy.ttlSeconds / 3600),
  })

  return { accepted: true, delivery }
}

// ============================================================================
// Lupa password
// ============================================================================

export interface ForgotPasswordResult {
  /** Selalu `true`: respons tidak membocorkan keberadaan akun. */
  accepted: boolean
  delivery: EmailSendOutcome | null
}

/**
 * Meminta tautan reset password.
 *
 * **Anti-enumeration:** respons selalu sama untuk email terdaftar maupun tidak.
 * Token hanya dibuat dan email hanya dikirim bila akun ada, aktif, tidak
 * soft-deleted, dan punya password (akun tanpa password tidak bisa direset).
 */
export async function requestPasswordReset(
  rawEmail: string,
  meta: AuthRequestMeta,
): Promise<ForgotPasswordResult> {
  const email = normalizeEmail(rawEmail)

  await enforceRateLimit(
    hashRateLimitKey('forgot-password:ip', meta.ipAddress),
    FORGOT_PASSWORD_IP_RATE_LIMIT,
  )
  await enforceRateLimit(
    hashRateLimitKey('forgot-password:email', email),
    FORGOT_PASSWORD_EMAIL_RATE_LIMIT,
  )

  const user = await findUserByEmail(email)

  if (!user || !user.isActive || !user.passwordHash) {
    return { accepted: true, delivery: null }
  }

  const policy = EMAIL_TOKEN_POLICY.reset_password
  const created = await createEmailToken({
    userId: user.id,
    email: user.email,
    purpose: 'reset_password',
  })

  const outcomes = await sendEmailsIndependently([
    () => sendResetPasswordEmail({
      to: user.email,
      userName: user.name,
      token: created.token,
      expiresInMinutes: Math.round(policy.ttlSeconds / 60),
    }),
    () => sendAdminNotification({
      summary: 'Permintaan reset password',
      heading: 'Permintaan reset password',
      rows: [
        { label: 'Nama', value: user.name },
        { label: 'Email', value: user.email },
        { label: 'Role', value: user.role },
      ],
      bodyHtml: 'Email tautan reset password telah dikirim ke pengguna. Tindak lanjut hanya diperlukan bila permintaan ini tidak dikenal.',
      actionUrl: buildAdminUserUrl(),
      actionLabel: 'Buka Dasbor Admin',
    }),
  ])

  // Audit staff: permintaan reset pada akun staff adalah kejadian yang perlu
  // terlihat. Kegagalan audit tidak membatalkan pengiriman email.
  try {
    await recordAuditLog({
      actorUserId: user.id,
      actorRole: user.role,
      action: 'auth.password_reset_requested',
      targetType: 'user',
      targetId: user.id,
      metadata: { method: 'email_token' },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    })
  }
  catch (error) {
    console.error('[auth] gagal menulis audit permintaan reset password:', error instanceof Error ? error.message : 'unknown')
  }

  return { accepted: true, delivery: outcomes[0] ?? null }
}

// ============================================================================
// Reset password
// ============================================================================

export interface ResetPasswordResult {
  user: UserRecord
  /** Jumlah session yang dicabut setelah password berubah. */
  revokedSessions: number
}

/**
 * Menyelesaikan reset password dengan token.
 *
 * Kebijakan yang ditegakkan:
 * 1. Token harus bertipe `reset_password` (token verifikasi email tidak bisa
 *    dipakai di sini karena `purpose` ikut diperiksa saat konsumsi).
 * 2. Token hanya sekali pakai (`consumed_at`).
 * 3. Token kedaluwarsa setelah 1 jam.
 * 4. Token hanya berlaku untuk email yang tertera saat token dibuat.
 * 5. Setelah password berubah: **semua session dicabut**, semua token lain
 *    dibatalkan, dan password lama tidak berlaku lagi.
 *
 * Password baru tidak pernah dicatat di log maupun audit metadata.
 */
export async function resetPasswordWithToken(
  input: { token: string, password: string },
  meta: AuthRequestMeta,
): Promise<ResetPasswordResult> {
  await enforceRateLimit(hashRateLimitKey('reset-password:ip', meta.ipAddress), RESET_PASSWORD_IP_RATE_LIMIT)

  const consumed = await consumeEmailToken({
    token: input.token,
    purpose: 'reset_password',
  })

  if (!consumed.ok || !consumed.record) {
    if (consumed.reason === 'expired') {
      throw createApiError(
        410,
        'RESET_TOKEN_EXPIRED',
        'Tautan reset password sudah kedaluwarsa. Silakan minta tautan baru.',
      )
    }

    if (consumed.reason === 'already_consumed') {
      throw createApiError(
        409,
        'RESET_TOKEN_USED',
        'Tautan reset password sudah pernah dipakai. Silakan minta tautan baru.',
      )
    }

    if (consumed.reason === 'invalidated') {
      throw createApiError(
        410,
        'RESET_TOKEN_INVALIDATED',
        'Tautan reset password sudah tidak berlaku. Silakan minta tautan baru.',
      )
    }

    if (consumed.reason === 'too_many_attempts') {
      throw createApiError(
        429,
        'RESET_TOKEN_ATTEMPTS_EXCEEDED',
        'Terlalu banyak percobaan pada tautan ini. Silakan minta tautan baru.',
      )
    }

    throw createApiError(
      400,
      'RESET_TOKEN_INVALID',
      'Tautan reset password tidak valid. Silakan minta tautan baru.',
    )
  }

  const tokenRecord = consumed.record
  const user = await findUserById(tokenRecord.userId)

  if (!user) {
    throw createApiError(
      400,
      'RESET_TOKEN_INVALID',
      'Tautan reset password tidak valid. Silakan minta tautan baru.',
    )
  }

  if (!user.isActive) {
    throw createApiError(
      403,
      'ACCOUNT_INACTIVE',
      'Akun tidak aktif. Hubungi administrator.',
    )
  }

  const passwordHash = await hashPassword(input.password)
  const db = getDb()

  // Driver HTTP Neon tidak punya transaksi interaktif. Urutan: ubah password →
  // cabut semua session → batalkan token email lain → tulis audit.
  const [updated] = await db
    .update(users)
    .set({ passwordHash })
    .where(and(eq(users.id, user.id), isNull(users.deletedAt)))
    .returning()

  if (!updated) {
    throw createApiError(
      400,
      'RESET_TOKEN_INVALID',
      'Tautan reset password tidak valid. Silakan minta tautan baru.',
    )
  }

  // Semua session lama dicabut: password berubah berarti perangkat yang
  // masih login dengan password lama tidak boleh tetap punya akses.
  const revokedSessions = await revokeAllSessionsForUser(user.id, 'password_reset', db)

  // Semua token email lain dibatalkan agar tautan reset lain yang mungkin
  // sudah dikirim sebelumnya tidak dapat dipakai lagi.
  await invalidateAllTokensForUser(user.id, 'password_reset', db)

  await writeAuditLog(db, {
    actorUserId: user.id,
    actorRole: user.role,
    action: 'auth.password_reset_completed',
    targetType: 'user',
    targetId: user.id,
    metadata: { method: 'email_token', revokedSessions },
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  })

  const result = { user: updated, revokedSessions }

  await notifyAdminsBestEffort({
    summary: 'Password akun berhasil direset',
    heading: 'Password akun direset',
    rows: [
      { label: 'Nama', value: result.user.name },
      { label: 'Email', value: result.user.email },
      { label: 'Role', value: result.user.role },
      { label: 'Sesi dicabut', value: String(result.revokedSessions) },
    ],
    bodyHtml: 'Password diubah lewat tautan reset. Seluruh sesi login lama telah diakhiri.',
    actionUrl: buildAdminUserUrl(),
    actionLabel: 'Buka Dasbor Admin',
  })

  return result
}

// ============================================================================
// Dipakai alur registrasi
// ============================================================================

/**
 * Mengirim email verifikasi untuk akun yang baru dibuat.
 *
 * Dipanggil oleh handler registrasi SETELAH akun tersimpan. Kegagalan kirim
 * tidak membatalkan pembuatan akun — pengguna tetap bisa meminta kirim ulang.
 */
export async function sendInitialVerificationEmail(user: UserRecord): Promise<EmailSendOutcome> {
  const policy = EMAIL_TOKEN_POLICY.verify_email

  try {
    const created = await createEmailToken({
      userId: user.id,
      email: user.email,
      purpose: 'verify_email',
    })

    return await sendVerificationEmail({
      to: user.email,
      userName: user.name,
      token: created.token,
      expiresInHours: Math.round(policy.ttlSeconds / 3600),
    })
  }
  catch (error) {
    // Termasuk pelanggaran indeks unik token (sangat jarang). Jangan pernah
    // menggagalkan registrasi yang sudah tersimpan.
    console.error(
      '[email] gagal menyiapkan email verifikasi:',
      error instanceof Error ? error.message : 'unknown',
    )

    return {
      status: 'failed',
      kind: 'verify_email',
      providerMessageId: null,
      errorCode: isUniqueViolation(error) ? 'EMAIL_TOKEN_CONFLICT' : 'EMAIL_INTERNAL_ERROR',
      httpStatus: null,
    }
  }
}
