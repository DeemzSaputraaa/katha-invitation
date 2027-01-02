import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { invitations, templates, users } from '../../server/database/schema'
import { createOrder, listOrders, updateOrder } from '../../server/services/admin/order-service'
import { createDefaultInvitationContent } from '../../server/utils/admin/invitation-content'
import { createOrderBodySchema } from '../../server/utils/admin/order-validation'
import { getDb } from '../../server/utils/db'
import { closeTestDatabase, getTestSql, setupTestDatabase } from './helpers/database'

type Actor = { userId: string, role: 'admin' | 'super_admin' }

let admin: Actor
let other: Actor
let boss: Actor
let templateId: string
let invitationId: string

const body = (extra: Record<string, unknown> = {}) => createOrderBodySchema.parse({
  customerName: 'Budi 100%',
  customerPhone: '081234567890',
  templateId,
  planCode: 'premium',
  amount: 99000,
  discountAmount: 9000,
  ...extra,
})

beforeAll(setupTestDatabase)
afterAll(closeTestDatabase)

beforeEach(async () => {
  await getTestSql()`truncate table orders, invitations, templates, users restart identity cascade`
  const rows = await getDb().insert(users).values((['admin', 'admin', 'super_admin'] as const).map((role, i) => ({
    name: `User ${i}`, email: `user${i}@example.com`, passwordHash: 'x', role,
  }))).returning()
  ;[admin, other, boss] = rows.map(row => ({ userId: row.id, role: row.role })) as [Actor, Actor, Actor]
  const [template] = await getDb().insert(templates).values({
    slug: 'aurelia', component: 'aurelia', name: 'Celestine', category: 'Elegant', description: 'x', previewImage: '/x.webp',
  }).returning()
  templateId = template!.id
  const [invitation] = await getDb().insert(invitations).values({
    userId: admin.userId, templateId, slug: 'budi-sinta-test', title: 'Budi & Sinta', content: createDefaultInvitationContent(),
  }).returning()
  invitationId = invitation!.id
})

describe('order-service', () => {
  it('menyimpan, menghitung total, dan merangkum pemasukan', async () => {
    const order = await createOrder(body({ invitationId }), admin)
    expect(order).toMatchObject({ totalAmount: 90000, status: 'pending', paidAt: null, invitation: { slug: 'budi-sinta-test' } })
    expect((await listOrders({}, admin)).summary).toEqual({ pending: 1, inProgress: 0, revenue: 0 })

    const paid = await updateOrder(order.id, { status: 'paid' }, admin)
    expect(paid.paidAt).not.toBeNull()
    expect(paid).toMatchObject({ customerName: 'Budi 100%', totalAmount: 90000, invitation: { id: invitationId } })
    expect((await listOrders({}, admin)).summary).toEqual({ pending: 0, inProgress: 1, revenue: 90000 })

    expect((await updateOrder(order.id, { invitationId: null }, admin)).invitation).toBeNull()
  })

  it('mencari secara literal dan memfilter status', async () => {
    await createOrder(body(), admin)
    await createOrder(body({ customerName: 'Sinta', customerPhone: '', status: 'paid' }), admin)
    expect((await listOrders({ search: '100%' }, admin)).items).toHaveLength(1)
    expect((await listOrders({ search: 'KTH-' }, admin)).total).toBe(2)
    expect((await listOrders({ status: 'paid' }, admin)).items[0]?.customerName).toBe('Sinta')
  })

  it('mengisolasi pesanan antar admin', async () => {
    const order = await createOrder(body(), admin)
    expect((await listOrders({}, other))).toMatchObject({ total: 0, summary: { pending: 0 } })
    await expect(updateOrder(order.id, { status: 'paid' }, other)).rejects.toMatchObject({ statusCode: 404 })
    await expect(createOrder(body({ invitationId }), other)).rejects.toMatchObject({ statusCode: 404 })
    expect((await listOrders({}, boss)).total).toBe(1)
  })

  it('menolak diskon berlebih dan template yang tidak ada', async () => {
    await expect(createOrder(body({ discountAmount: 100000 }), admin)).rejects.toMatchObject({ statusCode: 400 })
    await expect(createOrder(body({ templateId: admin.userId }), admin)).rejects.toMatchObject({ statusCode: 400 })
  })
})
