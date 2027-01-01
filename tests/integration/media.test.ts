import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { and, eq } from 'drizzle-orm'
import type { AuthenticatedActor } from '../../server/utils/auth-context'
import { invitations, mediaAssets, templates, users } from '../../server/database/schema'
import {
  assertInvitationMediaAccess,
  commitMediaUpload,
  createMediaUploadIntent,
  deleteMedia,
  findPublicMediaAsset,
  getMediaSettingsSummary,
  listMedia,
  uploadMediaDirect,
} from '../../server/services/admin/media-service'
import { cleanupOrphanMediaUploads } from '../../server/services/admin/orphan-cleanup-service'
import { createDefaultInvitationContent } from '../../server/utils/admin/invitation-content'
import { hashPassword } from '../../server/utils/auth/password'
import { getDb } from '../../server/utils/db'
import { getMediaStore } from '../../server/utils/media/store'
import { closeTestDatabase, getTestSql, setupTestDatabase } from './helpers/database'

/**
 * Integration test media storage.
 *
 * Semua test memakai driver filesystem di direktori sementara: tidak ada
 * kredensial R2 dan tidak ada file di `.data/uploads` yang tersentuh.
 *
 * `admin` hanya boleh menyentuh media undangan miliknya; `super_admin` boleh
 * semuanya. Selain itu diuji validasi berkas, integritas storage, dan siklus
 * hidup metadata.
 */

let uploadRoot = ''
let ownerActor: AuthenticatedActor
let otherActor: AuthenticatedActor
let staffActor: AuthenticatedActor
let invitationA = ''
let invitationB = ''

const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
  0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4,
  0x89, 0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41,
  0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00,
  0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE,
  0x42, 0x60, 0x82,
])

/** MP4 header (ftyp + brand isom) — cukup untuk lolos sniffing magic bytes. */
const MP4_BYTES = new Uint8Array([
  0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70,
  0x69, 0x73, 0x6F, 0x6D, 0x00, 0x00, 0x02, 0x00,
  0x69, 0x73, 0x6F, 0x6D, 0x69, 0x73, 0x6F, 0x32,
  0x61, 0x76, 0x63, 0x31, 0x6D, 0x70, 0x34, 0x31,
])

/** MP3 dengan header ID3. */
const MP3_BYTES = new Uint8Array([
  0x49, 0x44, 0x33, 0x03, 0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0xFF, 0xFB, 0x90, 0x64, 0x00, 0x00,
])

const HTML_BYTES = new TextEncoder().encode('<html><body>not an image</body></html>')

async function resetTables(): Promise<void> {
  const sql = getTestSql()
  await sql`truncate table media_assets, invitation_rsvps, orders, invitations, templates, sessions, auth_rate_limits, users restart identity cascade`
}

async function createFixture(): Promise<{
  owner: AuthenticatedActor
  other: AuthenticatedActor
  staff: AuthenticatedActor
  invitationA: string
  invitationB: string
}> {
  const db = getDb()
  const passwordHash = await hashPassword('StrongPassword123!')

  const [owner] = await db.insert(users).values({
    name: 'Admin Undangan A',
    email: 'owner-media@example.com',
    passwordHash,
    role: 'admin',
    isActive: true,
    emailVerifiedAt: new Date(),
  }).returning()

  const [other] = await db.insert(users).values({
    name: 'Admin Undangan B',
    email: 'other-media@example.com',
    passwordHash,
    role: 'admin',
    isActive: true,
    emailVerifiedAt: new Date(),
  }).returning()

  const [staff] = await db.insert(users).values({
    name: 'Staff Media',
    email: 'staff-media@example.com',
    passwordHash,
    role: 'super_admin',
    isActive: true,
    emailVerifiedAt: new Date(),
  }).returning()

  const [template] = await db.insert(templates).values({
    slug: 'aurelia-media-test',
    component: 'aurelia',
    name: 'Aurelia Media Test',
    category: 'Elegant',
    description: 'Template untuk integration test media.',
    previewImage: '/images/templates/aurelia.svg',
    isActive: true,
    sortOrder: 1,
  }).returning()

  if (!owner || !other || !staff || !template) {
    throw new Error('Gagal membuat fixture media.')
  }

  const content = createDefaultInvitationContent()

  const [a] = await db.insert(invitations).values({
    userId: owner.id,
    templateId: template.id,
    slug: 'media-invitation-a',
    title: 'Undangan A',
    status: 'published',
    content,
    draftContent: content,
    publishedAt: new Date(),
  }).returning()

  const [b] = await db.insert(invitations).values({
    userId: other.id,
    templateId: template.id,
    slug: 'media-invitation-b',
    title: 'Undangan B',
    status: 'published',
    content,
    draftContent: content,
    publishedAt: new Date(),
  }).returning()

  if (!a || !b) {
    throw new Error('Gagal membuat undangan uji media.')
  }

  const actorFor = (user: typeof owner): AuthenticatedActor => ({
    userId: user.id,
    sessionId: 'test-session',
    role: user.role,
    email: user.email,
    name: user.name,
    emailVerified: true,
  })

  return {
    owner: actorFor(owner),
    other: actorFor(other),
    staff: actorFor(staff),
    invitationA: a.id,
    invitationB: b.id,
  }
}

async function getErrorMessage(promise: Promise<unknown>): Promise<{ statusCode?: number, code?: string, message: string }> {
  try {
    await promise
  }
  catch (error) {
    const typed = error as { statusCode?: number, statusMessage?: string, message?: string }
    return {
      statusCode: typed.statusCode,
      code: typed.statusMessage,
      message: typed.message ?? '',
    }
  }

  throw new Error('Operasi seharusnya gagal tetapi berhasil.')
}

describe('media storage (integration)', () => {
  beforeAll(async () => {
    await setupTestDatabase()
    uploadRoot = await mkdtemp(path.join(tmpdir(), 'katha-media-'))
    // Driver filesystem di direktori sementara; tidak menyentuh .data/uploads.
    process.env.MEDIA_DRIVER = 'filesystem'
    process.env.MEDIA_UPLOAD_DIR = uploadRoot
  })

  beforeEach(async () => {
    await resetTables()
    const fixture = await createFixture()
    ownerActor = fixture.owner
    otherActor = fixture.other
    staffActor = fixture.staff
    invitationA = fixture.invitationA
    invitationB = fixture.invitationB
  })

  afterAll(async () => {
    await resetTables()
    await closeTestDatabase()
    await rm(uploadRoot, { recursive: true, force: true })
    delete process.env.MEDIA_DRIVER
    delete process.env.MEDIA_UPLOAD_DIR
  })

  it('mengunggah foto dan bisa diakses lewat URL media lama', async () => {
    const asset = await uploadMediaDirect({
      actor: ownerActor,
      buffer: PNG_BYTES,
      mimeType: 'image/png',
      originalName: 'foto-mempelai.png',
      invitationId: invitationA,
    })

    expect(asset.kind).toBe('image')
    expect(asset.status).toBe('committed')
    expect(asset.sizeBytes).toBe(PNG_BYTES.byteLength)
    expect(asset.url).toBe(`/api/v1/media/${asset.url.split('/api/v1/media/')[1]}`)
    expect(asset.invitationId).toBe(invitationA)

    // File benar-benar ada di storage dan bisa dibaca kembali.
    const storageKey = asset.url.replace('/api/v1/media/', '')
    const store = getMediaStore()
    const head = await store.headObject(storageKey)
    expect(head?.sizeBytes).toBe(PNG_BYTES.byteLength)

    const read = await store.readObject(storageKey)
    expect(read).not.toBeNull()

    // Metadata publik dikenali untuk penyajian lewat endpoint lama.
    const publicAsset = await findPublicMediaAsset(storageKey)
    expect(publicAsset).toMatchObject({
      storageKey,
      mimeType: 'image/png',
      sizeBytes: PNG_BYTES.byteLength,
      storageDriver: 'filesystem',
    })
  })

  it('mengunggah video dan musik', async () => {
    const video = await uploadMediaDirect({
      actor: ownerActor,
      buffer: MP4_BYTES,
      mimeType: 'video/mp4',
      originalName: 'video-akad.mp4',
      invitationId: invitationA,
    })

    const audio = await uploadMediaDirect({
      actor: ownerActor,
      buffer: MP3_BYTES,
      mimeType: 'audio/mpeg',
      originalName: 'musik.mp3',
      invitationId: invitationA,
    })

    expect(video.kind).toBe('video')
    expect(audio.kind).toBe('audio')

    const listed = await listMedia({ invitationId: invitationA }, staffActor)
    expect(listed.map(item => item.kind).sort()).toEqual(['audio', 'video'])
  })

  it('menolak file dengan MIME palsu', async () => {
    const error = await getErrorMessage(uploadMediaDirect({
      actor: ownerActor,
      buffer: HTML_BYTES,
      mimeType: 'image/png',
      originalName: 'palsu.png',
      invitationId: invitationA,
    }))

    expect(error.statusCode).toBe(400)
    expect(error.code).toBe('MEDIA_CONTENT_MISMATCH')

    // Tidak ada metadata yang tersimpan untuk upload yang ditolak.
    const rows = await getDb().select().from(mediaAssets)
    expect(rows).toHaveLength(0)
  })

  it('menolak admin mengunggah ke undangan admin lain', async () => {
    const error = await getErrorMessage(uploadMediaDirect({
      actor: otherActor,
      buffer: PNG_BYTES,
      mimeType: 'image/png',
      originalName: 'undangan-lain.png',
      invitationId: invitationA,
    }))

    expect(error.statusCode).toBe(404)
    expect(await listMedia({ invitationId: invitationA }, staffActor)).toHaveLength(0)
  })

  it('mengizinkan media tanpa invitation_id (media library staff)', async () => {
    const asset = await uploadMediaDirect({
      actor: ownerActor,
      buffer: PNG_BYTES,
      mimeType: 'image/png',
      originalName: 'tanpa-undangan.png',
      invitationId: null,
    })

    expect(asset.status).toBe('committed')
    expect(asset.invitationId).toBeNull()
  })

  it('menolak media yang menautkan undangan tidak dikenal', async () => {
    const error = await getErrorMessage(uploadMediaDirect({
      actor: ownerActor,
      buffer: PNG_BYTES,
      mimeType: 'image/png',
      originalName: 'undangan-hantu.png',
      invitationId: '00000000-0000-0000-0000-000000000000',
    }))

    expect(error.statusCode).toBe(404)
    expect(error.code).toBe('INVITATION_NOT_FOUND')
  })

  it('memisahkan daftar media per undangan', async () => {
    const assetA = await uploadMediaDirect({
      actor: ownerActor,
      buffer: PNG_BYTES,
      mimeType: 'image/png',
      originalName: 'milik-a.png',
      invitationId: invitationA,
    })

    // Media undangan A tidak muncul pada daftar undangan B.
    const listB = await listMedia({ invitationId: invitationB }, staffActor)
    expect(listB).toHaveLength(0)

    // Daftar global admin lain tidak memuat media undangan A.
    expect(await listMedia({}, otherActor)).toHaveLength(0)
    expect(await listMedia({}, ownerActor)).toHaveLength(1)

    // Admin lain ditolak; super_admin boleh menghapus lintas undangan.
    const error = await getErrorMessage(deleteMedia(assetA.id, otherActor))
    expect(error.statusCode).toBe(404)

    await deleteMedia(assetA.id, staffActor)
    expect(await listMedia({ invitationId: invitationA }, staffActor)).toHaveLength(0)
  })

  it('menghapus satu media tanpa menyentuh media lain', async () => {
    const keep = await uploadMediaDirect({
      actor: ownerActor,
      buffer: PNG_BYTES,
      mimeType: 'image/png',
      originalName: 'simpan.png',
      invitationId: invitationA,
    })

    const remove = await uploadMediaDirect({
      actor: ownerActor,
      buffer: PNG_BYTES,
      mimeType: 'image/png',
      originalName: 'hapus.png',
      invitationId: invitationA,
    })

    await deleteMedia(remove.id, ownerActor)

    const remaining = await listMedia({ invitationId: invitationA }, staffActor)
    expect(remaining.map(item => item.id)).toEqual([keep.id])

    // Objek yang dihapus hilang dari storage; objek lain tetap ada.
    const store = getMediaStore()
    const removedKey = remove.url.replace('/api/v1/media/', '')
    const keptKey = keep.url.replace('/api/v1/media/', '')

    expect(await store.headObject(removedKey)).toBeNull()
    expect(await store.headObject(keptKey)).not.toBeNull()

    // Metadata di-soft-delete, bukan dihapus fisik.
    const [row] = await getDb()
      .select()
      .from(mediaAssets)
      .where(eq(mediaAssets.id, remove.id))
    expect(row?.deletedAt).toBeInstanceOf(Date)
  })

  it('menolak file melebihi ukuran maksimum', async () => {
    const tooLarge = new Uint8Array(8 * 1024 * 1024 + 1)
    tooLarge.set(PNG_BYTES)

    const error = await getErrorMessage(uploadMediaDirect({
      actor: ownerActor,
      buffer: tooLarge,
      mimeType: 'image/png',
      originalName: 'besar.png',
      invitationId: invitationA,
    }))

    expect(error.statusCode).toBe(400)
    expect(error.code).toBe('MEDIA_TOO_LARGE')
  })

  it('menolak MIME yang tidak didukung', async () => {
    const error = await getErrorMessage(uploadMediaDirect({
      actor: ownerActor,
      buffer: PNG_BYTES,
      mimeType: 'application/pdf',
      originalName: 'dokumen.pdf',
      invitationId: invitationA,
    }))

    expect(error.code).toBe('MEDIA_TYPE_UNSUPPORTED')
  })

  describe('alur upload dua tahap (presigned)', () => {
    it('menolak commit bila objek belum ada di storage', async () => {
      const intent = await createMediaUploadIntent({
        actor: ownerActor,
        mimeType: 'image/png',
        sizeBytes: PNG_BYTES.byteLength,
        originalName: 'belum-diunggah.png',
        invitationId: invitationA,
      })

      expect(intent.upload.mode).toBe('server-proxy')

      const error = await getErrorMessage(commitMediaUpload({
        actor: ownerActor,
        assetId: intent.id,
      }))

      expect(error.statusCode).toBe(409)
      expect(error.code).toBe('MEDIA_OBJECT_MISSING')

      // Metadata tidak boleh berubah menjadi committed.
      const [row] = await getDb()
        .select()
        .from(mediaAssets)
        .where(eq(mediaAssets.id, intent.id))
      expect(row?.status).toBe('failed')
    })

    it('menolak commit bila isi file tidak sesuai MIME (metadata palsu)', async () => {
      const intent = await createMediaUploadIntent({
        actor: ownerActor,
        mimeType: 'image/png',
        sizeBytes: HTML_BYTES.byteLength,
        originalName: 'palsu.png',
        invitationId: invitationA,
      })

      // Simulasikan browser yang mengunggah HTML dengan MIME image/png.
      const store = getMediaStore()
      await store.putObject({
        storageKey: intent.storageKey,
        body: HTML_BYTES,
        contentType: 'image/png',
      })

      const error = await getErrorMessage(commitMediaUpload({
        actor: ownerActor,
        assetId: intent.id,
      }))

      expect(error.statusCode).toBe(400)
      expect(error.code).toBe('MEDIA_CONTENT_MISMATCH')

      const [row] = await getDb()
        .select()
        .from(mediaAssets)
        .where(eq(mediaAssets.id, intent.id))
      expect(row?.status).toBe('failed')

      // Objek yang gagal diverifikasi dihapus dari storage.
      expect(await store.headObject(intent.storageKey)).toBeNull()
    })

    it('commit berhasil menyimpan ukuran nyata dan checksum', async () => {
      const intent = await createMediaUploadIntent({
        actor: ownerActor,
        mimeType: 'image/png',
        sizeBytes: PNG_BYTES.byteLength,
        originalName: 'valid.png',
        invitationId: invitationA,
      })

      const store = getMediaStore()
      await store.putObject({
        storageKey: intent.storageKey,
        body: PNG_BYTES,
        contentType: 'image/png',
      })

      const committed = await commitMediaUpload({
        actor: ownerActor,
        assetId: intent.id,
      })

      expect(committed.status).toBe('committed')
      expect(committed.sizeBytes).toBe(PNG_BYTES.byteLength)

      const [row] = await getDb()
        .select()
        .from(mediaAssets)
        .where(eq(mediaAssets.id, intent.id))

      expect(row?.checksumSha256).toMatch(/^[a-f0-9]{64}$/)
      expect(row?.committedAt).toBeInstanceOf(Date)
      expect(row?.uploadExpiresAt).toBeNull()
    })

    it('menolak commit setelah presigned URL kedaluwarsa', async () => {
      const intent = await createMediaUploadIntent({
        actor: ownerActor,
        mimeType: 'image/png',
        sizeBytes: PNG_BYTES.byteLength,
        originalName: 'kedaluwarsa.png',
        invitationId: invitationA,
      })

      // Simulasikan TTL upload yang sudah lewat.
      await getDb()
        .update(mediaAssets)
        .set({ uploadExpiresAt: new Date(Date.now() - 1000) })
        .where(eq(mediaAssets.id, intent.id))

      const error = await getErrorMessage(commitMediaUpload({
        actor: ownerActor,
        assetId: intent.id,
      }))

      expect(error.statusCode).toBe(410)
      expect(error.code).toBe('MEDIA_UPLOAD_EXPIRED')
    })

    it('commit hanya butuh undangan yang valid, bukan kepemilikan', async () => {
      const intent = await createMediaUploadIntent({
        actor: ownerActor,
        mimeType: 'image/png',
        sizeBytes: PNG_BYTES.byteLength,
        originalName: 'milik-a.png',
        invitationId: invitationA,
      })

      const store = getMediaStore()
      await store.putObject({
        storageKey: intent.storageKey,
        body: PNG_BYTES,
        contentType: 'image/png',
      })

      const committed = await commitMediaUpload({
        actor: otherActor,
        assetId: intent.id,
      })

      expect(committed.status).toBe('committed')
    })
  })

  describe('pembersihan orphan upload', () => {
    it('dry run tidak menghapus apa pun', async () => {
      const intent = await createMediaUploadIntent({
        actor: ownerActor,
        mimeType: 'image/png',
        sizeBytes: PNG_BYTES.byteLength,
        originalName: 'orphan.png',
        invitationId: invitationA,
      })

      await getDb()
        .update(mediaAssets)
        .set({ uploadExpiresAt: new Date(Date.now() - 60_000) })
        .where(eq(mediaAssets.id, intent.id))

      const result = await cleanupOrphanMediaUploads({ dryRun: true })

      expect(result.dryRun).toBe(true)
      expect(result.candidates.map(item => item.id)).toContain(intent.id)
      expect(result.deleted).toBe(0)

      const [row] = await getDb()
        .select()
        .from(mediaAssets)
        .where(eq(mediaAssets.id, intent.id))
      expect(row?.deletedAt).toBeNull()
    })

    it('menghapus objek pending kedaluwarsa satu per satu', async () => {
      const intent = await createMediaUploadIntent({
        actor: ownerActor,
        mimeType: 'image/png',
        sizeBytes: PNG_BYTES.byteLength,
        originalName: 'orphan.png',
        invitationId: invitationA,
      })

      const store = getMediaStore()
      await store.putObject({
        storageKey: intent.storageKey,
        body: PNG_BYTES,
        contentType: 'image/png',
      })

      await getDb()
        .update(mediaAssets)
        .set({ uploadExpiresAt: new Date(Date.now() - 60_000) })
        .where(eq(mediaAssets.id, intent.id))

      // Media committed lain tidak boleh tersentuh.
      const committed = await uploadMediaDirect({
        actor: ownerActor,
        buffer: PNG_BYTES,
        mimeType: 'image/png',
        originalName: 'aman.png',
        invitationId: invitationA,
      })

      const result = await cleanupOrphanMediaUploads({ dryRun: false })

      expect(result.deleted).toBe(1)
      expect(await store.headObject(intent.storageKey)).toBeNull()
      expect(await store.headObject(committed.url.replace('/api/v1/media/', ''))).not.toBeNull()

      const [row] = await getDb()
        .select()
        .from(mediaAssets)
        .where(eq(mediaAssets.id, intent.id))
      expect(row?.deletedAt).toBeInstanceOf(Date)
    })

    it('tidak pernah menghapus media committed tanpa invitation_id', async () => {
      const orphanCommitted = await uploadMediaDirect({
        actor: staffActor,
        buffer: PNG_BYTES,
        mimeType: 'image/png',
        originalName: 'staff-library.png',
        invitationId: null,
      })

      const result = await cleanupOrphanMediaUploads({ dryRun: false })

      expect(result.deleted).toBe(0)

      const [row] = await getDb()
        .select()
        .from(mediaAssets)
        .where(eq(mediaAssets.id, orphanCommitted.id))
      expect(row?.deletedAt).toBeNull()
    })
  })

  it('menghitung ringkasan storage dari metadata committed', async () => {
    await uploadMediaDirect({
      actor: ownerActor,
      buffer: PNG_BYTES,
      mimeType: 'image/png',
      originalName: 'satu.png',
      invitationId: invitationA,
    })

    await uploadMediaDirect({
      actor: ownerActor,
      buffer: MP3_BYTES,
      mimeType: 'audio/mpeg',
      originalName: 'dua.mp3',
      invitationId: invitationA,
    })

    const summary = await getMediaSettingsSummary(staffActor)

    expect(summary.assets).toBe(2)
    expect(summary.files).toBe(2)
    expect(summary.bytes).toBe(PNG_BYTES.byteLength + MP3_BYTES.byteLength)
    expect(summary.driver).toBe('filesystem')
    expect(summary.presignedUploads).toBe(false)
  })

  it('pemeriksaan akses media memvalidasi keberadaan dan kepemilikan undangan', async () => {
    // Status verifikasi email bukan urusan service media: guard ada di
    // endpoint (requireStaffAccess/requireVerifiedActor).
    const unverified: AuthenticatedActor = { ...ownerActor, emailVerified: false }

    await expect(assertInvitationMediaAccess(unverified, invitationA)).resolves.toBeUndefined()
    await expect(assertInvitationMediaAccess(staffActor, invitationA)).resolves.toBeUndefined()

    await expect(assertInvitationMediaAccess(staffActor, null)).resolves.toBeUndefined()
    await expect(assertInvitationMediaAccess(otherActor, invitationA)).rejects.toMatchObject({ statusCode: 404 })

    const error = await getErrorMessage(
      assertInvitationMediaAccess(staffActor, '00000000-0000-0000-0000-000000000000'),
    )
    expect(error.statusCode).toBe(404)
    expect(error.code).toBe('INVITATION_NOT_FOUND')
  })

  it('tidak menyisakan metadata aktif untuk media yang dihapus', async () => {
    const asset = await uploadMediaDirect({
      actor: ownerActor,
      buffer: PNG_BYTES,
      mimeType: 'image/png',
      originalName: 'sekali.png',
      invitationId: invitationA,
    })

    await deleteMedia(asset.id, ownerActor)

    const activeRows = await getDb()
      .select()
      .from(mediaAssets)
      .where(and(eq(mediaAssets.id, asset.id), eq(mediaAssets.status, 'committed')))

    expect(activeRows[0]?.deletedAt).toBeInstanceOf(Date)
    expect(await findPublicMediaAsset(asset.url.replace('/api/v1/media/', ''))).toBeNull()
  })
})
