import { index, jsonb, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core'
import { adminAuditActionEnum, userRoleEnum } from './enums'
import { users } from './users'

/**
 * Audit log aktivitas sensitif staff (super_admin/admin).
 *
 * Prinsip:
 * - `actor_user_id` nullable agar riwayat tetap ada setelah akun pelaku dihapus.
 * - `actor_role` adalah snapshot role saat aktivitas terjadi.
 * - `metadata` hanya boleh berisi informasi aman; sanitasi dilakukan di service.
 * - Tidak ada endpoint update/delete untuk tabel ini.
 *
 * Retensi: kebijakan minimum 2 tahun. R2 sengaja tidak menghapus otomatis.
 * Opsi fase berikutnya: job berkala `delete from admin_audit_logs where
 * created_at < now() - interval '2 years'` (atau partisi bulanan + drop
 * partisi lama), dengan audit pembersihan tersendiri dan backup sebelum hapus.
 */
export const adminAuditLogs = pgTable(
  'admin_audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    actorUserId: uuid('actor_user_id')
      .references(() => users.id, { onDelete: 'set null' }),

    actorRole: userRoleEnum('actor_role'),

    action: adminAuditActionEnum('action').notNull(),

    targetType: varchar('target_type', { length: 40 }).notNull(),
    targetId: varchar('target_id', { length: 120 }),

    metadata: jsonb('metadata')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),

    ipAddress: varchar('ip_address', { length: 64 }),
    userAgent: varchar('user_agent', { length: 300 }),

    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  table => [
    index('admin_audit_logs_actor_idx').on(table.actorUserId),
    index('admin_audit_logs_action_idx').on(table.action),
    index('admin_audit_logs_target_idx').on(table.targetType, table.targetId),
    index('admin_audit_logs_created_at_idx').on(table.createdAt),
  ],
)

export type AdminAuditLogRecord = typeof adminAuditLogs.$inferSelect
export type NewAdminAuditLogRecord = typeof adminAuditLogs.$inferInsert
