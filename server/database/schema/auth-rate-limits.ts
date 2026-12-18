import { index, integer, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core'

/**
 * Counter rate limit terpusat di PostgreSQL.
 *
 * Setiap bucket diubah menggunakan satu statement UPSERT atomik sehingga
 * beberapa instance server tetap berbagi counter yang sama tanpa race condition
 * berbasis read-modify-write.
 */
export const authRateLimits = pgTable(
  'auth_rate_limits',
  {
    key: varchar('key', { length: 255 }).primaryKey(),
    attempts: integer('attempts').notNull().default(0),
    windowStartedAt: timestamp('window_started_at', { withTimezone: true }).notNull().defaultNow(),
    blockedUntil: timestamp('blocked_until', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  table => [
    index('auth_rate_limits_blocked_until_idx').on(table.blockedUntil),
    index('auth_rate_limits_updated_at_idx').on(table.updatedAt),
  ],
)

export type AuthRateLimitRecord = typeof authRateLimits.$inferSelect
export type NewAuthRateLimitRecord = typeof authRateLimits.$inferInsert
