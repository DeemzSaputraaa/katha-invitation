import { sql } from 'drizzle-orm'
import { check, index, integer, jsonb, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core'
import { orderStatusEnum } from './enums'
import { invitations } from './invitations'
import { templates } from './templates'
import { users } from './users'

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    /** Kode transaksi human-readable, mis. "KTH-20261205-0001". */
    orderNumber: varchar('order_number', { length: 40 }).notNull().unique(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    templateId: uuid('template_id')
      .notNull()
      .references(() => templates.id, { onDelete: 'restrict' }),
    /** Null hingga undangan selesai dibuat/ditautkan ke order. */
    invitationId: uuid('invitation_id').references(() => invitations.id, {
      onDelete: 'set null',
    }),
    /** Snapshot kode paket saat order dibuat (mis. "basic", "premium", "custom"). */
    planCode: varchar('plan_code', { length: 40 }).notNull().default('premium'),
    /** Nominal harga dasar dalam IDR (snapshot saat transaksi). */
    amount: integer('amount').notNull(),
    discountAmount: integer('discount_amount').notNull().default(0),
    totalAmount: integer('total_amount').notNull(),
    currency: varchar('currency', { length: 3 }).notNull().default('IDR'),
    status: orderStatusEnum('status').notNull().default('pending'),
    notes: text('notes'),
    /** Metadata tambahan untuk integrasi WhatsApp / payment gateway di tahap berikutnya. */
    metadata: jsonb('metadata')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  table => [
    check('orders_amount_non_negative', sql`${table.amount} >= 0`),
    check('orders_discount_non_negative', sql`${table.discountAmount} >= 0`),
    check('orders_total_non_negative', sql`${table.totalAmount} >= 0`),
    check('orders_total_consistency', sql`${table.totalAmount} = ${table.amount} - ${table.discountAmount}`),
    index('orders_user_id_idx').on(table.userId),
    index('orders_template_id_idx').on(table.templateId),
    index('orders_invitation_id_idx').on(table.invitationId),
    index('orders_status_idx').on(table.status),
    index('orders_user_status_idx').on(table.userId, table.status),
    index('orders_created_at_idx').on(table.createdAt),
  ],
)

export type OrderRecord = typeof orders.$inferSelect
export type NewOrderRecord = typeof orders.$inferInsert
