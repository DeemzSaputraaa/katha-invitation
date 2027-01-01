import { createHash } from 'node:crypto'
import { and, count, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm'
import type { H3Event } from 'h3'
import type { MediaAssetRecord, MediaStorageDriverName } from '../../database/schema'
import { invitations, mediaAssets } from '../../database/schema'
import { createApiError } from '../../utils/api-response'
import { assertInvitationOwnership, ownedByActor, type ActorScope } from '../../utils/admin/ownership'
import type { AuthenticatedActor } from '../../utils/auth-context'
import { getDb } from '../../utils/db'
import { verifyMagicBytes } from '../../utils/media/magic-bytes'
import { buildStorageKey, isSafeStorageKey } from '../../utils/media/storage-keys'
import { getMediaStore, getMediaStoreForDriver, resolveMediaConfig } from '../../utils/media/store'
import type { MediaStore } from '../../utils/media/types'
import type { MediaKind } from '../../utils/admin/validation'
import { validateStoredSize, validateUploadRequest } from '../../utils/media/validation'

export interface MediaAssetDto {
  id: string
  url: string
  originalName: string
  mimeType: string
  kind: MediaKind
  sizeBytes: number
  status: 'pending' | 'committed' | 'failed'
  /** Driver yang menyimpan objek ini (aset lama bisa tetap `filesystem`). */
  storageDriver: MediaStorageDriverName
  invitationId: string | null
  createdAt: string
}

export interface MediaUploadIntentDto {
  id: string
  storageKey: string
  url: string
  upload: {
    mode: 'presigned-put' | 'server-proxy'
    method: 'PUT' | 'POST'
    url: string
    headers: Record<string, string>
    expiresAt: string | null
  }
}

function toDto(record: MediaAssetRecord): MediaAssetDto {
  return {
    id: record.id,
    url: record.url,
    originalName: record.originalName,
    mimeType: record.mimeType,
    kind: record.kind as MediaKind,
    sizeBytes: record.sizeBytes,
    status: record.status as MediaAssetDto['status'],
    storageDriver: record.storageDriver as MediaStorageDriverName,
    invitationId: record.invitationId,
    createdAt: record.createdAt.toISOString(),
  }
}

/**
 * Pemeriksaan akses media.
 *
 * `super_admin` boleh mengakses semua media; `admin` hanya media undangan
 * miliknya. Undangan yang ditautkan juga harus ada dan belum dihapus.
 * Upload tanpa undangan (gambar template) tetap diizinkan untuk semua staff.
 */
export async function assertInvitationMediaAccess(
  actor: AuthenticatedActor,
  invitationId: string | null,
): Promise<void> {
  if (!invitationId) {
    return
  }

  await assertInvitationOwnership(actor, invitationId)
}

/** Untuk aset yang sudah ada: tanpa undangan berarti milik pengunggahnya. */
async function assertAssetAccess(actor: AuthenticatedActor, asset: MediaAssetRecord): Promise<void> {
  if (!asset.invitationId && actor.role !== 'super_admin' && asset.uploadedBy !== actor.userId) {
    throw createApiError(404, 'MEDIA_NOT_FOUND', 'Media tidak ditemukan.')
  }

  await assertInvitationMediaAccess(actor, asset.invitationId)
}

/**
 * Media yang boleh dilihat `admin`: milik undangannya, ditambah unggahannya
 * sendiri yang belum ditautkan ke undangan. `super_admin` tanpa batasan.
 */
function mediaOwnedByActor(actor: ActorScope) {
  const ownership = ownedByActor(actor)

  return ownership
    ? or(
        inArray(
          mediaAssets.invitationId,
          getDb().select({ id: invitations.id }).from(invitations).where(ownership),
        ),
        and(isNull(mediaAssets.invitationId), eq(mediaAssets.uploadedBy, actor.userId)),
      )
    : undefined
}

export async function listMedia(options: {
  kind?: string
  invitationId?: string
  includePending?: boolean
}, actor: ActorScope): Promise<MediaAssetDto[]> {
  const conditions = [isNull(mediaAssets.deletedAt)]
  const ownership = mediaOwnedByActor(actor)

  if (ownership) {
    conditions.push(ownership)
  }

  if (options.kind && ['image', 'video', 'audio'].includes(options.kind)) {
    conditions.push(eq(mediaAssets.kind, options.kind))
  }

  if (options.invitationId) {
    conditions.push(eq(mediaAssets.invitationId, options.invitationId))
  }

  if (!options.includePending) {
    conditions.push(eq(mediaAssets.status, 'committed'))
  }

  const rows = await getDb()
    .select()
    .from(mediaAssets)
    .where(and(...conditions))
    .orderBy(desc(mediaAssets.createdAt))
    .limit(300)

  return rows.map(toDto)
}

/**
 * Langkah 1 upload: membuat baris `pending` + presigned PUT.
 *
 * Belum ada file yang diunggah dan metadata ini BELUM boleh dipakai di konten
 * undangan. Baris pending kedaluwarsa (`uploadExpiresAt`) dibersihkan oleh
 * orphan-cleanup-service.
 */
export async function createMediaUploadIntent(input: {
  actor: AuthenticatedActor
  mimeType: string
  sizeBytes?: number
  originalName: string
  invitationId?: string | null
  event?: H3Event | null
}): Promise<MediaUploadIntentDto> {
  const validated = validateUploadRequest({
    mimeType: input.mimeType,
    sizeBytes: input.sizeBytes,
  })

  if (!validated.ok) {
    throw createApiError(400, validated.error.code, validated.error.message, validated.error.details)
  }

  const invitationId = input.invitationId ?? null
  await assertInvitationMediaAccess(input.actor, invitationId)

  const config = resolveMediaConfig(input.event)
  const store = getMediaStore(input.event)
  const storageKey = buildStorageKey(validated.value.extension)
  const publicUrl = store.publicUrl(storageKey)
  const uploadExpiresAt = new Date(Date.now() + config.r2.uploadTtlSeconds * 1000)

  const [record] = await getDb()
    .insert(mediaAssets)
    .values({
      invitationId,
      storageKey,
      url: publicUrl,
      originalName: input.originalName.trim().slice(0, 255) || 'media',
      mimeType: validated.value.mimeType,
      kind: validated.value.kind,
      // Ukuran final diverifikasi saat commit; nilai sementara harus > 0
      // karena ada CHECK constraint `size_bytes > 0`.
      sizeBytes: Math.max(1, Math.trunc(input.sizeBytes ?? 1)),
      storageDriver: store.driver,
      status: 'pending',
      uploadExpiresAt,
      uploadedBy: input.actor.userId,
    })
    .returning()

  if (!record) {
    throw createApiError(500, 'MEDIA_INTENT_FAILED', 'Gagal menyiapkan upload media.')
  }

  const presigned = store.supportsPresignedUpload
    ? await store.createPresignedUpload({
      storageKey,
      contentType: validated.value.mimeType,
      expiresInSeconds: config.r2.presignExpiresSeconds,
    })
    : null

  if (presigned) {
    return {
      id: record.id,
      storageKey,
      url: publicUrl,
      upload: {
        mode: 'presigned-put',
        method: 'PUT',
        url: presigned.url,
        headers: presigned.headers,
        expiresAt: presigned.expiresAt,
      },
    }
  }

  // Driver filesystem (dev) tidak punya endpoint PUT: browser mengirim file ke
  // server lewat multipart, server yang menulis byte. Kontrak tetap sama.
  return {
    id: record.id,
    storageKey,
    url: publicUrl,
    upload: {
      mode: 'server-proxy',
      method: 'POST',
      // Endpoint multipart yang benar-benar menulis byte. `/commit` hanya
      // memverifikasi objek hasil presigned PUT dan tidak menerima file.
      url: '/api/v1/admin/media',
      headers: {},
      expiresAt: uploadExpiresAt.toISOString(),
    },
  }
}

async function readHeadBytes(store: MediaStore, storageKey: string): Promise<Uint8Array | null> {
  const result = await store.readObject(storageKey, { offset: 0, length: 64 })

  if (!result) {
    return null
  }

  const { body } = result

  if (typeof (body as ReadableStream<Uint8Array>).getReader === 'function') {
    const reader = (body as ReadableStream<Uint8Array>).getReader()
    const chunks: Uint8Array[] = []
    let total = 0

    try {
      while (total < 64) {
        const { done, value } = await reader.read()

        if (done) break
        if (!value) continue

        chunks.push(value)
        total += value.byteLength
      }
    }
    finally {
      try {
        await reader.cancel()
      }
      catch {
        // Stream mungkin sudah selesai.
      }
    }

    return concatBytes(chunks)
  }

  // Node Readable
  const stream = body as import('node:stream').Readable
  const chunks: Uint8Array[] = []
  let total = 0

  return await new Promise<Uint8Array>((resolve, reject) => {
    stream.on('data', (chunk: Uint8Array) => {
      if (total >= 64) return
      chunks.push(chunk)
      total += chunk.byteLength
    })
    stream.on('end', () => resolve(concatBytes(chunks)))
    stream.on('error', reject)
  })
}

function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0)
  const output = new Uint8Array(total)
  let offset = 0

  for (const chunk of chunks) {
    output.set(chunk, offset)
    offset += chunk.byteLength
  }

  return output
}

/** SHA-256 objek penuh; dipakai saat commit untuk verifikasi integritas. */
async function computeObjectChecksum(store: MediaStore, storageKey: string): Promise<string | null> {
  const result = await store.readObject(storageKey)

  if (!result) {
    return null
  }

  const { body } = result
  const hash = createHash('sha256')

  if (typeof (body as ReadableStream<Uint8Array>).getReader === 'function') {
    const reader = (body as ReadableStream<Uint8Array>).getReader()

    try {
      while (true) {
        const { done, value } = await reader.read()

        if (done) break
        if (value) hash.update(value)
      }
    }
    finally {
      try {
        await reader.cancel()
      }
      catch {
        // Selesai normal.
      }
    }

    return hash.digest('hex')
  }

  const stream = body as import('node:stream').Readable

  return await new Promise<string>((resolve, reject) => {
    stream.on('data', (chunk: Uint8Array) => hash.update(chunk))
    stream.on('end', () => resolve(hash.digest('hex')))
    stream.on('error', reject)
  })
}

/**
 * Langkah 2 upload: verifikasi objek di storage lalu tandai `committed`.
 *
 * Yang diverifikasi sebelum metadata boleh dipakai:
 * 1. objek benar-benar ada di storage (bukan hanya klaim klien);
 * 2. ukuran nyata > 0 dan <= batas jenis;
 * 3. magic bytes cocok dengan MIME yang dideklarasikan;
 * 4. checksum SHA-256 dihitung dari byte nyata.
 *
 * Bila salah satu gagal, objek dihapus dan baris ditandai `failed`.
 */
export async function commitMediaUpload(input: {
  actor: AuthenticatedActor
  assetId: string
  event?: H3Event | null
}): Promise<MediaAssetDto> {
  const [record] = await getDb()
    .select()
    .from(mediaAssets)
    .where(and(eq(mediaAssets.id, input.assetId), isNull(mediaAssets.deletedAt)))
    .limit(1)

  if (!record) {
    throw createApiError(404, 'MEDIA_NOT_FOUND', 'Media tidak ditemukan.')
  }

  // Simpan referensi non-null: narrowing `record` tidak terbawa ke closure
  // `failUpload` di bawah.
  const asset = record

  await assertAssetAccess(input.actor, asset)

  if (asset.status === 'committed') {
    return toDto(asset)
  }

  if (asset.status === 'failed') {
    throw createApiError(409, 'MEDIA_UPLOAD_FAILED', 'Upload media ini sudah gagal dan tidak dapat dilanjutkan.')
  }

  if (asset.uploadExpiresAt && asset.uploadExpiresAt.getTime() < Date.now()) {
    throw createApiError(
      410,
      'MEDIA_UPLOAD_EXPIRED',
      'Sesi upload sudah kedaluwarsa. Silakan unggah ulang.',
    )
  }

  const store = getMediaStoreForDriver(asset.storageDriver as MediaStorageDriverName, input.event)
  const kind = asset.kind as MediaKind

  async function failUpload(reason: string, code: string, status = 400): Promise<never> {
    await store.deleteObject(asset.storageKey).catch(() => undefined)
    await getDb()
      .update(mediaAssets)
      .set({ status: 'failed' })
      .where(eq(mediaAssets.id, asset.id))

    throw createApiError(status, code, reason)
  }

  const head = await store.headObject(asset.storageKey)

  if (!head) {
    return await failUpload(
      'File belum ditemukan di storage. Pastikan upload ke storage berhasil.',
      'MEDIA_OBJECT_MISSING',
      409,
    )
  }

  const sizeViolation = validateStoredSize(kind, head.sizeBytes)

  if (sizeViolation) {
    return await failUpload(
      sizeViolation.message,
      sizeViolation.code,
      sizeViolation.code === 'MEDIA_TOO_LARGE' ? 413 : 400,
    )
  }

  const headBytes = await readHeadBytes(store, asset.storageKey)

  if (!headBytes || headBytes.byteLength === 0) {
    return await failUpload('File media tidak dapat dibaca dari storage.', 'MEDIA_OBJECT_UNREADABLE', 409)
  }

  const sniffed = verifyMagicBytes(headBytes, asset.mimeType)

  if (!sniffed) {
    return await failUpload(
      'Isi file tidak sesuai dengan tipe yang dideklarasikan. Unggah file media yang benar.',
      'MEDIA_CONTENT_MISMATCH',
      400,
    )
  }

  const checksum = await computeObjectChecksum(store, asset.storageKey)
  const now = new Date()

  const [updated] = await getDb()
    .update(mediaAssets)
    .set({
      status: 'committed',
      sizeBytes: head.sizeBytes,
      checksumSha256: checksum,
      committedAt: now,
      uploadExpiresAt: null,
    })
    .where(and(eq(mediaAssets.id, asset.id), eq(mediaAssets.status, 'pending')))
    .returning()

  if (!updated) {
    throw createApiError(409, 'MEDIA_COMMIT_CONFLICT', 'Upload media sudah diproses.')
  }

  return toDto(updated)
}

/**
 * Upload langsung lewat server (multipart). Dipakai driver filesystem dan
 * sebagai fallback saat presigned URL tidak tersedia. Validasi sama ketatnya
 * dengan jalur presigned: magic bytes diperiksa dari buffer.
 */
export async function uploadMediaDirect(input: {
  actor: AuthenticatedActor
  buffer: Uint8Array
  mimeType: string
  originalName: string
  invitationId?: string | null
  event?: H3Event | null
}): Promise<MediaAssetDto> {
  const validated = validateUploadRequest({
    mimeType: input.mimeType,
    sizeBytes: input.buffer.byteLength,
  })

  if (!validated.ok) {
    throw createApiError(400, validated.error.code, validated.error.message, validated.error.details)
  }

  const sniffed = verifyMagicBytes(
    input.buffer.subarray(0, 64),
    validated.value.mimeType,
  )

  if (!sniffed) {
    throw createApiError(
      400,
      'MEDIA_CONTENT_MISMATCH',
      'Isi file tidak sesuai dengan tipe yang dideklarasikan. Unggah file media yang benar.',
    )
  }

  const invitationId = input.invitationId ?? null
  await assertInvitationMediaAccess(input.actor, invitationId)

  const store = getMediaStore(input.event)
  const storageKey = buildStorageKey(validated.value.extension)
  const stored = await store.putObject({
    storageKey,
    body: input.buffer,
    contentType: validated.value.mimeType,
  })

  const now = new Date()

  try {
    const [record] = await getDb()
      .insert(mediaAssets)
      .values({
        invitationId,
        storageKey,
        url: store.publicUrl(storageKey),
        originalName: input.originalName.trim().slice(0, 255) || 'media',
        mimeType: validated.value.mimeType,
        kind: validated.value.kind,
        sizeBytes: stored.sizeBytes,
        storageDriver: store.driver,
        status: 'committed',
        checksumSha256: stored.checksumSha256,
        committedAt: now,
        uploadedBy: input.actor.userId,
      })
      .returning()

    if (!record) {
      throw new Error('Gagal menyimpan metadata media.')
    }

    return toDto(record)
  }
  catch (error) {
    // Metadata gagal disimpan → jangan tinggalkan objek yatim di storage.
    await store.deleteObject(storageKey).catch(() => undefined)
    throw error
  }
}

/** Menghapus SATU media: objek storage dulu, baru metadata (soft delete). */
export async function deleteMedia(
  id: string,
  actor: AuthenticatedActor,
  event?: H3Event | null,
): Promise<void> {
  const [record] = await getDb()
    .select()
    .from(mediaAssets)
    .where(and(eq(mediaAssets.id, id), isNull(mediaAssets.deletedAt)))
    .limit(1)

  if (!record) {
    throw createApiError(404, 'MEDIA_NOT_FOUND', 'Media tidak ditemukan.')
  }

  await assertAssetAccess(actor, record)

  const store = getMediaStoreForDriver(record.storageDriver as MediaStorageDriverName, event)

  if (isSafeStorageKey(record.storageKey)) {
    await store.deleteObject(record.storageKey)
  }

  await getDb()
    .update(mediaAssets)
    .set({ deletedAt: new Date() })
    .where(eq(mediaAssets.id, id))
}

export async function getMediaSettingsSummary(actor: ActorScope, event?: H3Event | null): Promise<{
  assets: number
  files: number
  bytes: number
  driver: string
  presignedUploads: boolean
}> {
  const [row] = await getDb()
    .select({ total: count() })
    .from(mediaAssets)
    .where(and(isNull(mediaAssets.deletedAt), eq(mediaAssets.status, 'committed'), mediaOwnedByActor(actor)))

  const [sizeRow] = await getDb()
    .select({ bytes: sql<number>`coalesce(sum(${mediaAssets.sizeBytes}), 0)::bigint` })
    .from(mediaAssets)
    .where(and(isNull(mediaAssets.deletedAt), eq(mediaAssets.status, 'committed'), mediaOwnedByActor(actor)))

  const store = getMediaStore(event)
  const total = Number(row?.total ?? 0)

  return {
    assets: total,
    // Untuk R2, jumlah objek dihitung dari metadata (listing bucket mahal).
    files: total,
    bytes: Number(sizeRow?.bytes ?? 0),
    driver: store.driver,
    presignedUploads: store.supportsPresignedUpload,
  }
}

/** Metadata media untuk penyajian publik lewat endpoint lama. */
export async function findPublicMediaAsset(storageKey: string): Promise<{
  storageKey: string
  mimeType: string
  sizeBytes: number
  storageDriver: MediaStorageDriverName
} | null> {
  if (!isSafeStorageKey(storageKey)) {
    return null
  }

  const [record] = await getDb()
    .select({
      storageKey: mediaAssets.storageKey,
      mimeType: mediaAssets.mimeType,
      sizeBytes: mediaAssets.sizeBytes,
      storageDriver: mediaAssets.storageDriver,
      status: mediaAssets.status,
    })
    .from(mediaAssets)
    .where(and(eq(mediaAssets.storageKey, storageKey), isNull(mediaAssets.deletedAt)))
    .limit(1)

  if (!record || record.status !== 'committed') {
    return null
  }

  return {
    storageKey: record.storageKey,
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
    storageDriver: record.storageDriver as MediaStorageDriverName,
  }
}

/**
 * Media yang belum ditautkan ke undangan tetapi sudah committed. Dipakai
 * halaman media library untuk menampilkan aset yang belum dipakai.
 */
export async function listUnassignedMedia(): Promise<MediaAssetDto[]> {
  const rows = await getDb()
    .select()
    .from(mediaAssets)
    .where(and(
      isNull(mediaAssets.deletedAt),
      isNull(mediaAssets.invitationId),
      eq(mediaAssets.status, 'committed'),
    ))
    .orderBy(desc(mediaAssets.createdAt))
    .limit(200)

  return rows.map(toDto)
}

/** Menautkan media committed ke undangan (dipakai saat konten disimpan). */
export async function attachMediaToInvitation(input: {
  actor: AuthenticatedActor
  assetIds: string[]
  invitationId: string
}): Promise<number> {
  if (input.assetIds.length === 0) {
    return 0
  }

  await assertInvitationMediaAccess(input.actor, input.invitationId)

  const rows = await getDb()
    .update(mediaAssets)
    .set({ invitationId: input.invitationId })
    .where(and(
      inArray(mediaAssets.id, input.assetIds),
      isNull(mediaAssets.deletedAt),
      eq(mediaAssets.status, 'committed'),
    ))
    .returning({ id: mediaAssets.id })

  return rows.length
}
