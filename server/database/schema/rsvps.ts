import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { rsvpAttendanceEnum } from './enums'
import { invitations } from './invitations'

/**
 * Ucapan + konfirmasi kehadiran (RSVP) yang dikirim tamu dari halaman undangan.
 *
 * Sengaja dipisah dari `invitations.content` (JSONB) karena:
 * - volumenya bertambah terus selama undangan beredar, sedangkan snapshot
 *   konten hanya berubah saat admin menekan Publikasikan;
 * - butuh query agregat (hitung hadir / tidak hadir) dan moderasi per baris;
 * - data ini milik tamu, bukan milik pelanggan, sehingga tidak boleh ikut
 *   terhapus saat draft undangan disimpan ulang.
 *
 * File biner tidak disimpan di sini. `ip_hash` hanya berisi SHA-256 dari alamat
 * IP (bukan IP mentah) dan dipakai untuk rate limit + investigasi spam.
 */
export const invitationRsvps = pgTable(
  'invitation_rsvps',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    invitationId: uuid('invitation_id')
      .notNull()
      .references(() => invitations.id, { onDelete: 'cascade' }),
    /** Nama tamu seperti yang dia tulis sendiri (bukan nama pada link undangan). */
    guestName: varchar('guest_name', { length: 120 }).notNull(),
    /** Ucapan/doa. Boleh kosong bila tamu hanya mengonfirmasi kehadiran. */
    message: varchar('message', { length: 1000 }).notNull().default(''),
    attendance: rsvpAttendanceEnum('attendance').notNull(),
    /**
     * Jumlah tamu yang akan hadir, termasuk pengirim. Bernilai 0 bila tamu
     * memilih "tidak hadir" atau "ragu".
     */
    guestCount: integer('guest_count').notNull().default(1),
    /** Moderasi: ucapan yang disembunyikan tetap tersimpan tetapi tidak tampil publik. */
    isVisible: boolean('is_visible').notNull().default(true),
    ipHash: varchar('ip_hash', { length: 64 }),
    userAgent: varchar('user_agent', { length: 512 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [
    // Feed publik: undangan tertentu, urut terbaru, hanya yang belum dihapus.
    index('invitation_rsvps_invitation_created_idx').on(table.invitationId, table.createdAt),
    // Agregat hitung hadir / tidak hadir per undangan.
    index('invitation_rsvps_invitation_attendance_idx').on(table.invitationId, table.attendance),
    // Moderasi global di dashboard admin.
    index('invitation_rsvps_created_idx').on(table.createdAt),
    index('invitation_rsvps_visible_idx')
      .on(table.isVisible, table.deletedAt),
    check('invitation_rsvps_guest_count_range', sql`${table.guestCount} between 0 and 20`),
  ],
)

export type InvitationRsvpRecord = typeof invitationRsvps.$inferSelect
export type NewInvitationRsvpRecord = typeof invitationRsvps.$inferInsert
