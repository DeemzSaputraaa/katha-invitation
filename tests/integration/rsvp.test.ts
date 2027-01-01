import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { invitations, templates, users } from '../../server/database/schema'
import {
  createRsvp,
  listAdminRsvpFeed,
  listPublicRsvps,
  resolvePublicInvitationId,
  setRsvpVisibility,
} from '../../server/services/rsvp/rsvp-service'
import { createDefaultInvitationContent } from '../../server/utils/admin/invitation-content'
import { hashPassword } from '../../server/utils/auth/password'
import { getDb } from '../../server/utils/db'
import { closeTestDatabase, getTestSql, setupTestDatabase } from './helpers/database'

const META = { ipHash: 'a'.repeat(64), userAgent: 'vitest' }

let invitationId = ''

async function resetTables(): Promise<void> {
  const sql = getTestSql()
  await sql`truncate table media_assets, invitation_rsvps, orders, invitations, templates, sessions, auth_rate_limits, users restart identity cascade`
}

async function createPublishedInvitation(): Promise<string> {
  const db = getDb()

  const [user] = await db.insert(users).values({
    name: 'Admin Test',
    email: 'admin-rsvp@example.com',
    passwordHash: await hashPassword('StrongPassword123!'),
    role: 'admin',
    isActive: true,
    emailVerifiedAt: new Date(),
  }).returning()

  const [template] = await db.insert(templates).values({
    slug: 'aurelia-rsvp-test',
    component: 'aurelia',
    name: 'Aurelia RSVP Test',
    category: 'Elegant',
    description: 'Template untuk integration test RSVP.',
    previewImage: '/images/templates/aurelia.svg',
    isActive: true,
    sortOrder: 1,
  }).returning()

  if (!user || !template) {
    throw new Error('Gagal membuat fixture RSVP.')
  }

  const content = createDefaultInvitationContent()

  const [invitation] = await db.insert(invitations).values({
    userId: user.id,
    templateId: template.id,
    slug: 'rsvp-integration-test',
    title: 'RSVP Integration Test',
    status: 'published',
    content,
    draftContent: content,
    publishedAt: new Date(),
  }).returning()

  if (!invitation) {
    throw new Error('Gagal membuat undangan uji.')
  }

  return invitation.id
}

describe('RSVP publik (integration)', () => {
  beforeAll(async () => {
    await setupTestDatabase()
  })

  beforeEach(async () => {
    await resetTables()
    invitationId = await createPublishedInvitation()
  })

  afterAll(async () => {
    await resetTables()
    await closeTestDatabase()
  })

  it('menyimpan tamu hadir beserta jumlah tamu', async () => {
    const created = await createRsvp(invitationId, {
      guestName: 'Rina',
      message: 'Selamat!',
      attendance: 'hadir',
      guestCount: 4,
    }, META)

    expect(created.attendance).toBe('hadir')
    expect(created.guestCount).toBe(4)
  })

  it('menyimpan ragu dan tidak hadir dengan jumlah tamu 0', async () => {
    const ragu = await createRsvp(invitationId, {
      guestName: 'Dimas',
      message: 'Semoga bisa datang.',
      attendance: 'ragu',
      guestCount: 3,
    }, META)

    const absent = await createRsvp(invitationId, {
      guestName: 'Sari',
      message: '',
      attendance: 'tidak_hadir',
      guestCount: 2,
    }, META)

    expect(ragu.guestCount).toBe(0)
    expect(absent.guestCount).toBe(0)
  })

  it('meringkas tiga status kehadiran dan menyembunyikan ucapan tersembunyi', async () => {
    const hadir = await createRsvp(invitationId, {
      guestName: 'Rina',
      message: 'Selamat!',
      attendance: 'hadir',
      guestCount: 2,
    }, META)

    await createRsvp(invitationId, {
      guestName: 'Dimas',
      message: 'Masih ragu.',
      attendance: 'ragu',
      guestCount: 1,
    }, META)

    await createRsvp(invitationId, {
      guestName: 'Sari',
      message: '',
      attendance: 'tidak_hadir',
      guestCount: 1,
    }, META)

    const feed = await listPublicRsvps(invitationId, { limit: 30 })

    expect(feed.summary).toEqual({ hadir: 1, tidakHadir: 1, ragu: 1, total: 3 })
    expect(feed.items).toHaveLength(3)
    expect(feed.items.find(item => item.guestName === 'Rina')?.guestCount).toBe(2)

    const stranger = { userId: '00000000-0000-0000-0000-000000000001', role: 'admin' as const }
    await expect(setRsvpVisibility(hadir.id, false, stranger)).rejects.toMatchObject({ statusCode: 404 })

    await setRsvpVisibility(hadir.id, false, { userId: stranger.userId, role: 'super_admin' })

    const afterHide = await listPublicRsvps(invitationId, { limit: 30 })
    expect(afterHide.summary).toEqual({ hadir: 0, tidakHadir: 1, ragu: 1, total: 2 })
  })

  it('menghitung agregat admin termasuk ragu', async () => {
    await createRsvp(invitationId, {
      guestName: 'Rina',
      message: 'Selamat!',
      attendance: 'hadir',
      guestCount: 2,
    }, META)

    await createRsvp(invitationId, {
      guestName: 'Dimas',
      message: 'Masih ragu.',
      attendance: 'ragu',
      guestCount: 1,
    }, META)

    const feed = await listAdminRsvpFeed({ limit: 30, visibility: 'all' }, { userId: '00000000-0000-0000-0000-000000000001', role: 'super_admin' })

    expect(feed.totals).toMatchObject({
      total: 2,
      visible: 2,
      hidden: 0,
      hadir: 1,
      tidakHadir: 0,
      ragu: 1,
    })
  })

  it('hanya undangan published yang menerima RSVP', async () => {
    await expect(resolvePublicInvitationId('rsvp-integration-test')).resolves.toBe(invitationId)

    await getDb().update(invitations).set({ status: 'draft' })
    await expect(resolvePublicInvitationId('rsvp-integration-test')).resolves.toBeNull()
  })
})
