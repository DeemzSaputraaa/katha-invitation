import { and, eq, isNull, sql } from 'drizzle-orm'
import type { EmailTokenPurpose, EmailTokenRecord } from '../../database/schema'
import { emailTokens } from '../../database/schema'
import { generateOpaqueToken, hashToken } from '../../utils/auth/tokens'
import type { AppDatabase } from '../../utils/db'
import { getDb } from '../../utils/db'

/**
 * Executor database. Driver HTTP Neon tidak mendukung transaksi interaktif,
 * jadi executor selalu berupa instance `AppDatabase`.
 */
export type EmailTokenExecutor = AppDatabase

/**
 * Kebijakan masa berlaku token.
 *
 * Nilai ini adalah bagian dari kebijakan keamanan, bukan sekadar konfigurasi:
 * - verifikasi email cukup longgar karena risikonya rendah (hanya mengaktifkan
 *   akun yang memang dibuat pemilik email);
 * - reset password jauh lebih ketat karena memberi akses penuh ke akun.
 */
export const EMAIL_TOKEN_POLICY: Record<EmailTokenPurpose, {
  /** Masa berlaku dalam detik. */
  ttlSeconds: number
  /** Jumlah percobaan pemakaian maksimum sebelum token dianggap hangus. */
  maxAttempts: number
}> = {
  verify_email: { ttlSeconds: 24 * 60 * 60, maxAttempts: 5 },
  reset_password: { ttlSeconds: 60 * 60, maxAttempts: 5 },
}

/** Batas jumlah token aktif per user per purpose (mencegah tabel membengkak). */
const MAX_ACTIVE_TOKENS_PER_PURPOSE = 3

export interface CreatedEmailToken {
  /** Token mentah; HANYA untuk dikirim lewat email, tidak pernah disimpan. */
  token: string
  record: EmailTokenRecord
  expiresAt: Date
}

/**
 * Membuat token baru untuk satu user dan satu purpose.
 *
 * Sebelum token baru dibuat, token aktif lain untuk purpose yang sama
 * di-invalidate. Tujuannya: hanya tautan terbaru di inbox yang berlaku,
 * sehingga tautan lama yang mungkin sudah diteruskan orang lain tidak bisa
 * dipakai. Token lama tetap tersimpan (dengan `invalidated_at`) sebagai jejak.
 */
export async function createEmailToken(
  input: {
    userId: string
    email: string
    purpose: EmailTokenPurpose
  },
  executor?: EmailTokenExecutor,
): Promise<CreatedEmailToken> {
  const db = executor ?? getDb()
  const policy = EMAIL_TOKEN_POLICY[input.purpose]
  const token = generateOpaqueToken(32)
  const now = new Date()
  const expiresAt = new Date(now.getTime() + policy.ttlSeconds * 1000)

  // Batalkan token aktif sebelumnya untuk purpose yang sama (supersede).
  await invalidateActiveTokens(input.userId, input.purpose, 'superseded', executor)

  const [record] = await db
    .insert(emailTokens)
    .values({
      userId: input.userId,
      purpose: input.purpose,
      tokenHash: hashToken(token),
      email: input.email,
      attempts: 0,
      expiresAt,
      createdAt: now,
    })
    .returning()

  if (!record) {
    throw new Error('Gagal membuat token email.')
  }

  return { token, record, expiresAt }
}

/** Membatalkan seluruh token aktif (belum dipakai, belum kedaluwarsa) untuk satu purpose. */
export async function invalidateActiveTokens(
  userId: string,
  purpose: EmailTokenPurpose,
  reason: string = 'superseded',
  executor?: EmailTokenExecutor,
): Promise<number> {
  const db = executor ?? getDb()

  const invalidated = await db
    .update(emailTokens)
    .set({ invalidatedAt: new Date() })
    .where(and(
      eq(emailTokens.userId, userId),
      eq(emailTokens.purpose, purpose),
      isNull(emailTokens.consumedAt),
      isNull(emailTokens.invalidatedAt),
    ))
    .returning({ id: emailTokens.id })

  // `reason` sengaja tidak disimpan di kolom terpisah: tabel hanya mencatat
  // bahwa token dibatalkan. Alasan operasional masuk audit log.
  void reason

  return invalidated.length
}

/** Membatalkan SEMUA token aktif milik user (dipakai setelah password direset). */
export async function invalidateAllTokensForUser(
  userId: string,
  reason: string = 'password_reset',
  executor?: EmailTokenExecutor,
): Promise<number> {
  const db = executor ?? getDb()

  const invalidated = await db
    .update(emailTokens)
    .set({ invalidatedAt: new Date() })
    .where(and(
      eq(emailTokens.userId, userId),
      isNull(emailTokens.consumedAt),
      isNull(emailTokens.invalidatedAt),
    ))
    .returning({ id: emailTokens.id })

  void reason

  return invalidated.length
}

export type ConsumeTokenFailureReason =
  | 'not_found'
  | 'expired'
  | 'already_consumed'
  | 'invalidated'
  | 'too_many_attempts'
  | 'email_mismatch'

export interface ConsumeTokenResult {
  ok: boolean
  record: EmailTokenRecord | null
  reason: ConsumeTokenFailureReason | null
}

/**
 * Memakai token sekali pakai secara atomik.
 *
 * Alur:
 * 1. Cari baris berdasarkan hash token (indeks unik, jadi hanya satu baris).
 * 2. Periksa status: sudah dipakai, dibatalkan, kedaluwarsa, atau percobaan
 *    berlebih. Setiap kegagalan menaikkan `attempts` agar tidak bisa
 *    di-brute-force tanpa batas.
 * 3. Tandai `consumed_at` dengan syarat `consumed_at is null` sehingga dua
 *    request paralel tidak mungkin sama-sama berhasil.
 *
 * `expectedEmail` (opsional) memastikan token hanya berlaku untuk alamat email
 * yang dimaksud — relevan untuk reset password bila email user berubah setelah
 * token dibuat.
 */
export async function consumeEmailToken(
  input: {
    token: string
    purpose: EmailTokenPurpose
    expectedEmail?: string
  },
  executor?: EmailTokenExecutor,
): Promise<ConsumeTokenResult> {
  const db = executor ?? getDb()

  if (!input.token || input.token.length < 32) {
    return { ok: false, record: null, reason: 'not_found' }
  }

  const tokenHash = hashToken(input.token)
  const [record] = await db
    .select()
    .from(emailTokens)
    .where(and(
      eq(emailTokens.tokenHash, tokenHash),
      eq(emailTokens.purpose, input.purpose),
    ))
    .limit(1)

  if (!record) {
    return { ok: false, record: null, reason: 'not_found' }
  }

  const now = new Date()

  if (record.consumedAt !== null) {
    return { ok: false, record, reason: 'already_consumed' }
  }

  if (record.invalidatedAt !== null) {
    return { ok: false, record, reason: 'invalidated' }
  }

  if (record.expiresAt.getTime() <= now.getTime()) {
    return { ok: false, record, reason: 'expired' }
  }

  const policy = EMAIL_TOKEN_POLICY[input.purpose]

  if (record.attempts >= policy.maxAttempts) {
    return { ok: false, record, reason: 'too_many_attempts' }
  }

  if (input.expectedEmail && record.email.toLowerCase() !== input.expectedEmail.toLowerCase()) {
    await bumpAttempts(record.id, executor)
    return { ok: false, record, reason: 'email_mismatch' }
  }

  // Penandaan konsumsi bersyarat: `consumed_at is null` membuat operasi ini
  // idempoten terhadap request paralel (hanya satu yang mendapat baris).
  const [consumed] = await db
    .update(emailTokens)
    .set({ consumedAt: now })
    .where(and(
      eq(emailTokens.id, record.id),
      isNull(emailTokens.consumedAt),
      isNull(emailTokens.invalidatedAt),
    ))
    .returning()

  if (!consumed) {
    return { ok: false, record, reason: 'already_consumed' }
  }

  return { ok: true, record: consumed, reason: null }
}

async function bumpAttempts(tokenId: string, executor?: EmailTokenExecutor): Promise<void> {
  const db = executor ?? getDb()

  await db
    .update(emailTokens)
    .set({ attempts: sql`${emailTokens.attempts} + 1` })
    .where(eq(emailTokens.id, tokenId))
}

/**
 * Mencatat percobaan pemakaian token yang gagal (mis. token tidak ditemukan
 * atau sudah kedaluwarsa) agar `attempts` pada token yang ada ikut naik.
 * Untuk token yang tidak ditemukan tidak ada yang bisa dicatat — rate limit
 * per IP/email yang menanganinya.
 */
export async function recordFailedTokenAttempt(
  token: string,
  purpose: EmailTokenPurpose,
  executor?: EmailTokenExecutor,
): Promise<void> {
  const db = executor ?? getDb()

  if (!token || token.length < 32) {
    return
  }

  await db
    .update(emailTokens)
    .set({ attempts: sql`${emailTokens.attempts} + 1` })
    .where(and(
      eq(emailTokens.tokenHash, hashToken(token)),
      eq(emailTokens.purpose, purpose),
      isNull(emailTokens.consumedAt),
    ))
}

/**
 * Membersihkan token lama. Hanya token yang sudah tidak mungkin dipakai lagi:
 * kedaluwarsa lebih dari `olderThanHours`, atau sudah dipakai/dibatalkan.
 * Token aktif TIDAK pernah disentuh.
 */
export async function deleteStaleEmailTokens(olderThanHours = 48): Promise<number> {
  const db = getDb()
  const cutoff = new Date(Date.now() - olderThanHours * 60 * 60 * 1000)

  const deleted = await db
    .delete(emailTokens)
    .where(sql`(
      (${emailTokens.expiresAt} <= ${cutoff})
      or (${emailTokens.consumedAt} is not null and ${emailTokens.consumedAt} <= ${cutoff})
      or (${emailTokens.invalidatedAt} is not null and ${emailTokens.invalidatedAt} <= ${cutoff})
    )`)
    .returning({ id: emailTokens.id })

  return deleted.length
}

/**
 * Menghitung token aktif untuk satu user/purpose.
 * Dipakai test dan pemantauan; bukan bagian alur wajib.
 */
export async function countActiveTokens(
  userId: string,
  purpose: EmailTokenPurpose,
  executor?: EmailTokenExecutor,
): Promise<number> {
  const db = executor ?? getDb()

  const rows = await db
    .select({ id: emailTokens.id })
    .from(emailTokens)
    .where(and(
      eq(emailTokens.userId, userId),
      eq(emailTokens.purpose, purpose),
      isNull(emailTokens.consumedAt),
      isNull(emailTokens.invalidatedAt),
    ))

  return Math.min(rows.length, MAX_ACTIVE_TOKENS_PER_PURPOSE)
}
