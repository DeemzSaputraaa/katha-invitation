import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { invitations, templates, users } from '../../server/database/schema'
import type { InvitationContent } from '../../server/database/schema'
import {
  createInvitation,
  deleteInvitation,
  getInvitationDetail,
  listInvitations,
  getPublishedInvitationBySlug,
  publishInvitation,
  unpublishInvitation,
  updateInvitation,
} from '../../server/services/admin/invitation-service'
import { deleteTemplate, updateTemplate } from '../../server/services/admin/template-service'
import type { AuditActorContext } from '../../server/services/admin/audit-service'
import { createDefaultInvitationContent } from '../../server/utils/admin/invitation-content'
import { hashPassword } from '../../server/utils/auth/password'
import { getDb } from '../../server/utils/db'
import {
  closeTestDatabase,
  getTestSql,
  setupTestDatabase,
} from './helpers/database'

const PASSWORD = 'StrongPassword123!'

function auditFor(userId: string): AuditActorContext {
  return { actorUserId: userId, actorRole: 'admin' }
}
const MEDIA_URL = '/api/v1/media/2026/10/00000000-0000-0000-0000-000000000001.jpg'

interface TestFixture {
  userId: string
  templateId: string
}

async function resetAdminTables(): Promise<void> {
  const sql = getTestSql()
  await sql`truncate table media_assets, invitations, templates, sessions, auth_rate_limits, users restart identity cascade`
}

async function createFixture(): Promise<TestFixture> {
  const db = getDb()
  const [user] = await db.insert(users).values({
    name: 'Admin Test',
    email: 'admin-test@example.com',
    passwordHash: await hashPassword(PASSWORD),
    role: 'admin',
    isActive: true,
    emailVerifiedAt: new Date(),
  }).returning()

  const [template] = await db.insert(templates).values({
    slug: 'aurelia-test',
    component: 'aurelia',
    name: 'Aurelia Test',
    category: 'Elegant',
    description: 'Template untuk integration test.',
    previewImage: '/images/templates/aurelia.svg',
    isActive: true,
    sortOrder: 1,
  }).returning()

  if (!user || !template) {
    throw new Error('Gagal membuat fixture admin/template.')
  }

  return { userId: user.id, templateId: template.id }
}

function adminScope(userId: string) {
  return { userId, role: 'admin' as const }
}

function buildValidContent(): InvitationContent {
  const content = createDefaultInvitationContent()

  content.couple.person1.name = 'Budi'
  content.couple.person2.name = 'Sinta'
  content.couple.person1.fatherName = 'Ahmad'
  content.couple.person2.motherName = 'Siti'
  content.coverImage = MEDIA_URL
  content.dateLabel = 'Sabtu, 24 Oktober 2026'
  content.shortDateLabel = '24 . 10 . 2026'
  content.countdownTo = '2026-10-24T01:00:00.000Z'
  content.venue = {
    name: 'Gedung Serbaguna',
    address: 'Jl. Melati No. 1',
    mapsUrl: '',
  }
  content.events = [
    {
      title: 'Akad Nikah',
      date: '2026-10-24',
      time: '08:00 – 10:00',
      startTime: '08:00',
      endTime: '10:00',
      venue: 'Masjid Al-Ikhlas',
      address: 'Jl. Melati No. 1',
      mapsUrl: '',
    },
    {
      title: 'Resepsi',
      date: '2026-10-24',
      time: '11:00 – 14:00',
      startTime: '11:00',
      endTime: '14:00',
      venue: 'Gedung Serbaguna',
      address: 'Jl. Melati No. 2',
      mapsUrl: '',
    },
  ]
  content.gallery = [{ src: MEDIA_URL, alt: 'Foto utama' }]
  content.story = [{ year: '2019', title: 'Pertama bertemu', text: 'Di kampus.', photo: '' }]
  content.gifts = [{ bank: 'BCA', number: '1234567890', name: 'Budi' }]
  content.opening = ['Dengan memohon rahmat Allah.']
  content.closing = ['Terima kasih atas doa dan restunya.']

  return content
}

beforeAll(async () => {
  await setupTestDatabase()
})

beforeEach(async () => {
  await resetAdminTables()
})

afterAll(async () => {
  await closeTestDatabase()
})

describe('admin invitation draft & publish', () => {
  it('undangan baru dimulai sebagai draft dan belum dapat dibaca publik', async () => {
    const { userId, templateId } = await createFixture()

    const created = await createInvitation({
      templateId,
      title: 'Budi & Sinta',
      slug: 'budi-sinta',
    }, userId, auditFor(userId))

    expect(created.status).toBe('draft')
    expect(created.slug).toBe('budi-sinta')
    await expect(getPublishedInvitationBySlug('budi-sinta')).resolves.toBeNull()
  })

  it('menyimpan draft tanpa mengubah snapshot publik, lalu publikasi menyalin draft', async () => {
    const { userId, templateId } = await createFixture()
    const created = await createInvitation({
      templateId,
      title: 'Budi & Sinta',
      slug: 'budi-sinta',
    }, userId, auditFor(userId))

    await updateInvitation(created.id, { draftContent: buildValidContent() }, adminScope(userId))
    await expect(getPublishedInvitationBySlug('budi-sinta')).resolves.toBeNull()

    const published = await publishInvitation(created.id, auditFor(userId))
    expect(published.status).toBe('published')
    expect(published.content.couple.person1.name).toBe('Budi')

    const publicBefore = await getPublishedInvitationBySlug('budi-sinta')
    expect(publicBefore?.content.couple.person1.name).toBe('Budi')

    const edited = buildValidContent()
    edited.couple.person1.name = 'Budi Santoso'
    await updateInvitation(created.id, { draftContent: edited }, adminScope(userId))

    // Draft baru belum boleh mengubah snapshot publik.
    const publicAfterDraft = await getPublishedInvitationBySlug('budi-sinta')
    expect(publicAfterDraft?.content.couple.person1.name).toBe('Budi')

    await publishInvitation(created.id, auditFor(userId))
    const publicAfterPublish = await getPublishedInvitationBySlug('budi-sinta')
    expect(publicAfterPublish?.content.couple.person1.name).toBe('Budi Santoso')
  })

  it('menolak publikasi jika konten wajib belum lengkap', async () => {
    const { userId, templateId } = await createFixture()
    const created = await createInvitation({
      templateId,
      title: 'Belum Lengkap',
      slug: 'belum-lengkap',
    }, userId, auditFor(userId))

    await expect(publishInvitation(created.id, auditFor(userId))).rejects.toMatchObject({
      statusCode: 400,
      data: { error: { code: 'INVITATION_NOT_READY' } },
    })
  })

  it('membatalkan publikasi menyembunyikan undangan tetapi mempertahankan draft', async () => {
    const { userId, templateId } = await createFixture()
    const created = await createInvitation({
      templateId,
      title: 'Budi & Sinta',
      slug: 'budi-sinta',
    }, userId, auditFor(userId))

    await updateInvitation(created.id, { draftContent: buildValidContent() }, adminScope(userId))
    await publishInvitation(created.id, auditFor(userId))
    await unpublishInvitation(created.id, auditFor(userId))

    await expect(getPublishedInvitationBySlug('budi-sinta')).resolves.toBeNull()

    const detail = await getDb()
      .select()
      .from(invitations)
      .where(eq(invitations.id, created.id))
      .limit(1)
    expect(detail[0]?.status).toBe('draft')
    expect(detail[0]?.draftContent?.couple.person1.name).toBe('Budi')
  })

  it('undangan yang sudah kedaluwarsa tidak tampil di endpoint publik', async () => {
    const { userId, templateId } = await createFixture()
    const created = await createInvitation({
      templateId,
      title: 'Budi & Sinta',
      slug: 'budi-sinta',
    }, userId, auditFor(userId))

    await updateInvitation(created.id, {
      draftContent: buildValidContent(),
      expiresAt: '2020-01-01',
    }, adminScope(userId))
    await publishInvitation(created.id, auditFor(userId))

    await expect(getPublishedInvitationBySlug('budi-sinta')).resolves.toBeNull()
  })

  it('soft delete menyembunyikan undangan dan membebaskan slug', async () => {
    const { userId, templateId } = await createFixture()
    const created = await createInvitation({
      templateId,
      title: 'Budi & Sinta',
      slug: 'budi-sinta',
    }, userId, auditFor(userId))

    await updateInvitation(created.id, { draftContent: buildValidContent() }, adminScope(userId))
    await publishInvitation(created.id, auditFor(userId))
    await deleteInvitation(created.id, auditFor(userId))

    await expect(getPublishedInvitationBySlug('budi-sinta')).resolves.toBeNull()

    const recreated = await createInvitation({
      templateId,
      title: 'Budi & Sinta Baru',
      slug: 'budi-sinta',
    }, userId, auditFor(userId))
    expect(recreated.status).toBe('draft')
  })
})

describe('isolasi undangan antar admin', () => {
  it('admin lain tidak bisa melihat, mengubah, atau menghapus; super_admin bisa', async () => {
    const { userId, templateId } = await createFixture()
    const created = await createInvitation({
      templateId,
      title: 'Budi & Sinta',
      slug: 'budi-sinta',
    }, userId, auditFor(userId))

    const stranger = '00000000-0000-0000-0000-000000000001'
    const notFound = { statusCode: 404, data: { error: { code: 'INVITATION_NOT_FOUND' } } }

    await expect(listInvitations({}, adminScope(stranger))).resolves.toMatchObject({ total: 0 })
    await expect(getInvitationDetail(created.id, adminScope(stranger))).rejects.toMatchObject(notFound)
    await expect(updateInvitation(created.id, { title: 'Dibajak' }, adminScope(stranger))).rejects.toMatchObject(notFound)
    await expect(deleteInvitation(created.id, auditFor(stranger))).rejects.toMatchObject(notFound)

    await expect(listInvitations({}, adminScope(userId))).resolves.toMatchObject({ total: 1 })
    await expect(listInvitations({}, { userId: stranger, role: 'super_admin' })).resolves.toMatchObject({ total: 1 })
  })
})

describe('admin template guard', () => {
  it('menolak menghapus template yang masih dipakai undangan', async () => {
    const { userId, templateId } = await createFixture()
    await createInvitation({
      templateId,
      title: 'Budi & Sinta',
      slug: 'budi-sinta',
    }, userId, auditFor(userId))

    await expect(deleteTemplate(templateId)).rejects.toMatchObject({
      statusCode: 409,
      data: { error: { code: 'TEMPLATE_IN_USE' } },
    })
  })

  it('menolak menghapus template yang masih direferensikan undangan terhapus (409, bukan 500)', async () => {
    const { userId, templateId } = await createFixture()
    const created = await createInvitation({
      templateId,
      title: 'Budi & Sinta',
      slug: 'budi-sinta',
    }, userId, auditFor(userId))
    await deleteInvitation(created.id, auditFor(userId))

    await expect(deleteTemplate(templateId)).rejects.toMatchObject({
      statusCode: 409,
      data: { error: { code: 'TEMPLATE_IN_USE' } },
    })
  })

  it('menolak komponen template yang tidak terdaftar', async () => {
    const { templateId } = await createFixture()

    await expect(updateTemplate(templateId, { component: 'tidak-ada' })).rejects.toMatchObject({
      statusCode: 400,
      data: { error: { code: 'UNSUPPORTED_TEMPLATE_COMPONENT' } },
    })
  })
})
