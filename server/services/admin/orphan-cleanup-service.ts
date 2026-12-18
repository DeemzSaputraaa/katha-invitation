import { and, eq, isNull, lt, or } from 'drizzle-orm'
import type { H3Event } from 'h3'
import type { MediaStorageDriverName } from '../../database/schema'
import { mediaAssets } from '../../database/schema'
import { getDb } from '../../utils/db'
import { isSafeStorageKey } from '../../utils/media/storage-keys'
import { getMediaStoreForDriver } from '../../utils/media/store'

/**
 * Pembersihan upload yatim (orphan).
 *
 * Definisi orphan yang dipakai:
 * 1. baris `pending` yang melewati `uploadExpiresAt` (browser tidak pernah
 *    menyelesaikan upload / commit gagal di tengah jalan);
 * 2. baris `failed` yang lebih tua dari ambang batas (commit ditolak karena
 *    magic bytes/ukuran salah) — objeknya sudah dihapus saat commit gagal,
 *    baris metadata dibiarkan sebagai jejak audit selama beberapa waktu.
 *
 * Aturan keamanan:
 * - default `dryRun: true`; tidak ada penghapusan tanpa `dryRun: false`;
 * - hanya SATU key per aset, tidak ada operasi berbasis prefix;
 * - baris `committed` tidak pernah disentuh, termasuk yang belum ditautkan ke
 *   undangan, karena bisa jadi sedang dipakai di konten undangan;
 * - baris `deletedAt` (sudah dihapus user) diabaikan.
 */

export interface OrphanCleanupOptions {
  dryRun: boolean
  /** Batas umur baris `failed` yang boleh dibersihkan. Default 24 jam. */
  failedOlderThanHours?: number
  /** Batas jumlah aset yang diproses per eksekusi. */
  limit?: number
  event?: H3Event | null
}

export interface OrphanCleanupItem {
  id: string
  storageKey: string
  status: string
  storageDriver: string
  reason: 'expired_pending' | 'failed_upload'
  createdAt: string
  uploadExpiresAt: string | null
  /** true bila objek storage berhasil dihapus (atau dry run). */
  storageDeleted: boolean
}

export interface OrphanCleanupResult {
  dryRun: boolean
  scanned: number
  candidates: OrphanCleanupItem[]
  deleted: number
  failed: Array<{ id: string, storageKey: string, error: string }>
  /** true bila ada kandidat yang dipotong karena `limit`. */
  truncated: boolean
}

export async function cleanupOrphanMediaUploads(
  options: OrphanCleanupOptions,
): Promise<OrphanCleanupResult> {
  const limit = Math.min(Math.max(1, Math.trunc(options.limit ?? 100)), 500)
  const failedOlderThanHours = Math.max(1, Math.trunc(options.failedOlderThanHours ?? 24))
  const now = new Date()
  const failedCutoff = new Date(now.getTime() - failedOlderThanHours * 60 * 60 * 1000)

  const expiredPending = and(
    eq(mediaAssets.status, 'pending'),
    isNull(mediaAssets.deletedAt),
    or(
      lt(mediaAssets.uploadExpiresAt, now),
      and(isNull(mediaAssets.uploadExpiresAt), lt(mediaAssets.createdAt, failedCutoff)),
    ),
  )

  const failedOld = and(
    eq(mediaAssets.status, 'failed'),
    isNull(mediaAssets.deletedAt),
    lt(mediaAssets.createdAt, failedCutoff),
  )

  const rows = await getDb()
    .select({
      id: mediaAssets.id,
      storageKey: mediaAssets.storageKey,
      status: mediaAssets.status,
      storageDriver: mediaAssets.storageDriver,
      createdAt: mediaAssets.createdAt,
      uploadExpiresAt: mediaAssets.uploadExpiresAt,
    })
    .from(mediaAssets)
    .where(or(expiredPending, failedOld))
    .orderBy(mediaAssets.createdAt)
    .limit(limit + 1)

  const truncated = rows.length > limit
  const selected = rows.slice(0, limit)

  const candidates: OrphanCleanupItem[] = []
  const failures: OrphanCleanupResult['failed'] = []
  let deleted = 0

  for (const row of selected) {
    const reason: OrphanCleanupItem['reason'] = row.status === 'pending'
      ? 'expired_pending'
      : 'failed_upload'

    if (!isSafeStorageKey(row.storageKey)) {
      // Key tidak valid: jangan sentuh storage, cukup laporkan.
      failures.push({
        id: row.id,
        storageKey: row.storageKey,
        error: 'Storage key tidak valid; objek tidak dihapus.',
      })

      candidates.push({
        id: row.id,
        storageKey: row.storageKey,
        status: row.status,
        storageDriver: row.storageDriver,
        reason,
        createdAt: row.createdAt.toISOString(),
        uploadExpiresAt: row.uploadExpiresAt?.toISOString() ?? null,
        storageDeleted: false,
      })

      continue
    }

    if (options.dryRun) {
      candidates.push({
        id: row.id,
        storageKey: row.storageKey,
        status: row.status,
        storageDriver: row.storageDriver,
        reason,
        createdAt: row.createdAt.toISOString(),
        uploadExpiresAt: row.uploadExpiresAt?.toISOString() ?? null,
        storageDeleted: false,
      })

      continue
    }

    const store = getMediaStoreForDriver(
      row.storageDriver as MediaStorageDriverName,
      options.event,
    )

    try {
      // Satu objek per aset — tidak ada penghapusan berbasis prefix.
      await store.deleteObject(row.storageKey)
    }
    catch (error) {
      failures.push({
        id: row.id,
        storageKey: row.storageKey,
        error: error instanceof Error ? error.message : 'Gagal menghapus objek storage.',
      })

      candidates.push({
        id: row.id,
        storageKey: row.storageKey,
        status: row.status,
        storageDriver: row.storageDriver,
        reason,
        createdAt: row.createdAt.toISOString(),
        uploadExpiresAt: row.uploadExpiresAt?.toISOString() ?? null,
        storageDeleted: false,
      })

      continue
    }

    // Metadata hanya dihapus setelah objek storage berhasil dihapus.
    await getDb()
      .update(mediaAssets)
      .set({ deletedAt: now })
      .where(and(eq(mediaAssets.id, row.id), eq(mediaAssets.status, row.status)))

    deleted += 1
    candidates.push({
      id: row.id,
      storageKey: row.storageKey,
      status: row.status,
      storageDriver: row.storageDriver,
      reason,
      createdAt: row.createdAt.toISOString(),
      uploadExpiresAt: row.uploadExpiresAt?.toISOString() ?? null,
      // Sampai di sini objek storage sudah terhapus.
      storageDeleted: true,
    })
  }

  return {
    dryRun: options.dryRun,
    scanned: selected.length,
    candidates,
    deleted,
    failed: failures,
    truncated,
  }
}
