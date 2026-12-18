import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { users } from './users'
import { invitations } from './invitations'

/**
 * Metadata media library. File biner TIDAK disimpan di PostgreSQL;
 * hanya key storage, URL publik, tipe, dan ukuran yang dicatat di sini.
 *
 * `invitationId` menautkan media ke undangan pemiliknya agar upload/penghapusan
 * dapat dibatasi per undangan. Nilai NULL hanya untuk aset lama yang belum
 * sempat dipetakan (backfill), bukan untuk upload baru.
 *
 * Alur upload dua tahap (presigned PUT):
 * 1. `status = 'pending'` — baris dibuat sebelum file diunggah. Belum boleh
 *    dipakai di konten undangan dan tidak ditampilkan di media library.
 * 2. `status = 'committed'` — file sudah ada di storage, magic bytes/ukuran
 *    terverifikasi, checksum dicatat.
 * Baris `pending` yang melewati `uploadExpiresAt` dianggap orphan dan boleh
 * dibersihkan oleh maintenance (lihat orphan-cleanup-service).
 */
export const mediaAssets = pgTable(
  'media_assets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    invitationId: uuid('invitation_id').references(() => invitations.id, {
      onDelete: 'set null',
    }),
    /** Key relatif pada storage (mis. "2026/12/uuid.webp"). */
    storageKey: varchar('storage_key', { length: 500 }).notNull(),
    /** URL publik yang aman dipakai di konten undangan. */
    url: varchar('url', { length: 700 }).notNull(),
    originalName: varchar('original_name', { length: 255 }).notNull(),
    mimeType: varchar('mime_type', { length: 150 }).notNull(),
    kind: varchar('kind', { length: 20 }).notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    /**
     * Driver yang menyimpan objek: `filesystem` (dev/legacy) atau `r2`
     * (production). Dicatat per aset agar pembacaan/penghapusan memakai driver
     * yang benar walaupun konfigurasi server berubah.
     */
    storageDriver: varchar('storage_driver', { length: 20 }).notNull().default('filesystem'),
    /** `pending` | `committed` | `failed`. */
    status: varchar('status', { length: 20 }).notNull().default('committed'),
    /** SHA-256 hex dari isi file; NULL untuk aset lama yang belum diverifikasi. */
    checksumSha256: varchar('checksum_sha256', { length: 64 }),
    /** Batas waktu unggah untuk baris `pending`. */
    uploadExpiresAt: timestamp('upload_expires_at', { withTimezone: true }),
    committedAt: timestamp('committed_at', { withTimezone: true }),
    uploadedBy: uuid('uploaded_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [
    uniqueIndex('media_assets_storage_key_uidx').on(table.storageKey),
    // Daftar media per undangan, urut terbaru: dipakai editor & pembersihan.
    index('media_assets_invitation_created_idx').on(table.invitationId, table.createdAt),
    index('media_assets_kind_idx').on(table.kind),
    index('media_assets_created_at_idx').on(table.createdAt),
    index('media_assets_deleted_at_idx').on(table.deletedAt),
    // Pencarian orphan upload: status pending yang sudah kedaluwarsa.
    index('media_assets_status_expires_idx').on(table.status, table.uploadExpiresAt),
    check('media_assets_size_positive', sql`${table.sizeBytes} > 0`),
    check(
      'media_assets_status_valid',
      sql`${table.status} in ('pending', 'committed', 'failed')`,
    ),
    check(
      'media_assets_storage_driver_valid',
      sql`${table.storageDriver} in ('filesystem', 'r2')`,
    ),
  ],
)

export type MediaAssetRecord = typeof mediaAssets.$inferSelect
export type NewMediaAssetRecord = typeof mediaAssets.$inferInsert
export type MediaAssetStatus = 'pending' | 'committed' | 'failed'
export type MediaStorageDriverName = 'filesystem' | 'r2'
