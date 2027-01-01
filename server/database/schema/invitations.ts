import { isNull, sql } from 'drizzle-orm'
import { index, jsonb, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core'
import { invitationStatusEnum } from './enums'
import { templates } from './templates'
import { users } from './users'

/**
 * Struktur konten undangan yang disimpan sebagai JSONB.
 * Mengikuti kontrak domain undangan agar fleksibel untuk berbagai template
 * tanpa perubahan skema tabel setiap ada variasi section.
 */
export interface InvitationContent {
  greeting: string
  invitationLabel: string
  couple: {
    person1: {
      name: string
      shortName?: string
      /** 'pria' | 'wanita' — menentukan label pria/wanita di template. */
      gender?: string
      /** Field turunan untuk kompatibilitas template lama. */
      parents: string
      fatherName?: string
      motherName?: string
      instagram?: string
      photo?: string
    }
    person2: {
      name: string
      shortName?: string
      /** 'pria' | 'wanita' — menentukan label pria/wanita di template. */
      gender?: string
      /** Field turunan untuk kompatibilitas template lama. */
      parents: string
      fatherName?: string
      motherName?: string
      instagram?: string
      photo?: string
    }
  }
  coverImage: string
  leftCoverImage?: string
  heroImage?: string
  heroSlides?: Array<{ src: string; alt: string }>
  closingImage?: string
  musicUrl?: string
  backgroundVideo?: string
  musicTracks?: Array<{ title: string; artist?: string; src: string }>
  dateLabel: string
  shortDateLabel: string
  countdownTo: string
  venue: {
    name: string
    address: string
    mapsUrl: string
  }
  events: Array<{
    title: string
    date: string
    /** Label waktu turunan (mulai – selesai) untuk template lama. */
    time: string
    startTime?: string
    endTime?: string
    venue: string
    address: string
    mapsUrl?: string
  }>
  story: Array<{
    year: string
    title: string
    text: string
    photo?: string
  }>
  gallery: Array<{
    src: string
    alt: string
  }>
  videos?: Array<{
    src: string
    title?: string
    poster?: string
    type?: 'upload' | 'link'
  }>
  activeVideoIndex?: number
  gifts: Array<{
    bank: string
    number: string
    name: string
  }>
  verse?: {
    source: string
    text: string
  }
  giftAddress?: {
    name: string
    phone: string
    address: string
  }
  opening: string[]
  closing: string[]
}

export const invitations = pgTable(
  'invitations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    templateId: uuid('template_id')
      .notNull()
      .references(() => templates.id, { onDelete: 'restrict' }),
    /** Slug URL publik unik, mis. "budi-sinta". */
    slug: varchar('slug', { length: 120 }).notNull(),
    title: varchar('title', { length: 180 }).notNull(),
    status: invitationStatusEnum('status').notNull().default('draft'),
    /** Snapshot konten yang sudah dipublikasikan dan dibaca halaman publik. */
    content: jsonb('content').$type<InvitationContent>().notNull(),
    /**
     * Konten kerja admin. Perubahan di editor hanya menulis ke kolom ini
     * sampai tombol Publikasikan ditekan, sehingga draft tidak mengubah
     * undangan publik yang sedang live.
     */
    draftContent: jsonb('draft_content').$type<InvitationContent>(),
    customThemeConfig: jsonb('custom_theme_config')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    eventDate: timestamp('event_date', { withTimezone: true }),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [
    uniqueIndex('invitations_slug_active_uidx')
      .on(sql`lower(${table.slug})`)
      .where(isNull(table.deletedAt)),
    index('invitations_user_id_idx').on(table.userId),
    index('invitations_template_id_idx').on(table.templateId),
    index('invitations_status_idx').on(table.status),
    index('invitations_user_status_idx').on(table.userId, table.status),
    index('invitations_status_expires_idx').on(table.status, table.expiresAt),
    index('invitations_event_date_idx').on(table.eventDate),
  ],
)

export type InvitationRecord = typeof invitations.$inferSelect
export type NewInvitationRecord = typeof invitations.$inferInsert
