import { index, integer, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core'
import { users } from './users'

/**
 * Token sekali pakai untuk alur email (verifikasi email & reset password).
 *
 * Prinsip keamanan:
 * - **Token mentah tidak pernah disimpan.** Yang disimpan hanya SHA-256 hex dari
 *   token, sama seperti `sessions.token_hash`.
 * - Token dikirim ke pengguna hanya lewat email, tidak pernah dikembalikan pada
 *   response API produksi.
 * - `purpose` memisahkan namespace verifikasi email dan reset password sehingga
 *   token verifikasi tidak dapat dipakai untuk reset password, dan sebaliknya.
 * - `consumed_at` membuat token tidak dapat dipakai ulang. Setelah dipakai,
 *   token tetap tersimpan sebagai jejak audit sampai dibersihkan.
 * - `expires_at` membatasi masa berlaku (default 24 jam verifikasi, 1 jam reset).
 * - `attempts` membatasi berapa kali token boleh dicoba, mencegah brute force.
 * - `invalidated_at` dipakai saat token digantikan token baru, atau ketika
 *   password berhasil direset (seluruh token reset lain ikut dibatalkan).
 */
export const emailTokens = pgTable(
  'email_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** `verify_email` | `reset_password`. */
    purpose: varchar('purpose', { length: 32 }).notNull(),
    /** SHA-256 hex dari token mentah (64 karakter). */
    tokenHash: varchar('token_hash', { length: 64 }).notNull(),
    /** Email tujuan saat token dibuat (snapshot; email user bisa berubah). */
    email: varchar('email', { length: 255 }).notNull(),
    /** Jumlah percobaan pemakaian token; dibatasi agar tidak bisa di-brute-force. */
    attempts: integer('attempts').notNull().default(0),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    invalidatedAt: timestamp('invalidated_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    uniqueIndex('email_tokens_token_hash_uidx').on(table.tokenHash),
    index('email_tokens_user_purpose_idx').on(table.userId, table.purpose),
    index('email_tokens_expires_at_idx').on(table.expiresAt),
  ],
)

export type EmailTokenRecord = typeof emailTokens.$inferSelect
export type NewEmailTokenRecord = typeof emailTokens.$inferInsert
export type EmailTokenPurpose = 'verify_email' | 'reset_password'
