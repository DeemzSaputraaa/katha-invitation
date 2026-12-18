import { isNull, sql } from 'drizzle-orm'
import { boolean, index, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core'
import { userRoleEnum } from './enums'

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 120 }).notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 30 }),
    // Disimpan terpisah & nullable untuk mendukung mekanisme auth di tahap berikutnya
    // (password hash, magic link, atau OAuth) tanpa pernah terekspos ke DTO publik.
    passwordHash: text('password_hash'),
    role: userRoleEnum('role').notNull().default('admin'),
    isActive: boolean('is_active').notNull().default(true),
    // NULL berarti belum terverifikasi. Akun belum terverifikasi tidak dapat
    // memakai fitur yang mewajibkan email terverifikasi.
    emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [
    uniqueIndex('users_email_active_uidx')
      .on(sql`lower(${table.email})`)
      .where(isNull(table.deletedAt)),
    index('users_role_idx').on(table.role),
    index('users_active_idx').on(table.isActive),
    index('users_created_at_idx').on(table.createdAt),
  ],
)

export type UserRecord = typeof users.$inferSelect
export type NewUserRecord = typeof users.$inferInsert
export type SafeUserRecord = Omit<UserRecord, 'passwordHash'>
