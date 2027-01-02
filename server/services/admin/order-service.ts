import { randomBytes } from 'node:crypto'
import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm'
import type { OrderRecord, OrderStatus } from '../../database/schema'
import { invitations, orders, orderStatusEnum, templates } from '../../database/schema'
import { createApiError } from '../../utils/api-response'
import type { CreateOrderBody, UpdateOrderBody } from '../../utils/admin/order-validation'
import { assertInvitationOwnership, type ActorScope } from '../../utils/admin/ownership'
import { isForeignKeyViolation } from '../../utils/db-errors'
import { getDb } from '../../utils/db'

/** Status yang berarti uangnya sudah diterima. */
const PAID_STATUSES: OrderStatus[] = ['paid', 'processing', 'completed']

export interface OrderDto {
  id: string
  orderNumber: string
  customerName: string
  customerPhone: string
  planCode: string
  amount: number
  discountAmount: number
  totalAmount: number
  status: OrderStatus
  notes: string
  template: { id: string, name: string }
  invitation: { id: string, title: string, slug: string } | null
  paidAt: string | null
  createdAt: string
}

export interface OrderListResult {
  items: OrderDto[]
  total: number
  summary: { pending: number, inProgress: number, revenue: number }
}

/** `super_admin` melihat semua pesanan, `admin` hanya yang dicatatnya sendiri. */
function ownOrders(actor: ActorScope) {
  return actor.role === 'super_admin' ? undefined : eq(orders.userId, actor.userId)
}

function baseSelect() {
  return getDb()
    .select({
      order: orders,
      templateName: templates.name,
      invitationTitle: invitations.title,
      invitationSlug: invitations.slug,
    })
    .from(orders)
    .innerJoin(templates, eq(orders.templateId, templates.id))
    .leftJoin(invitations, eq(orders.invitationId, invitations.id))
}

type OrderRow = Awaited<ReturnType<typeof baseSelect>>[number]

function toDto({ order, templateName, invitationTitle, invitationSlug }: OrderRow): OrderDto {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: String(order.metadata.customerName ?? ''),
    customerPhone: String(order.metadata.customerPhone ?? ''),
    planCode: order.planCode,
    amount: order.amount,
    discountAmount: order.discountAmount,
    totalAmount: order.totalAmount,
    status: order.status,
    notes: order.notes ?? '',
    template: { id: order.templateId, name: templateName },
    invitation: order.invitationId
      ? { id: order.invitationId, title: invitationTitle ?? '', slug: invitationSlug ?? '' }
      : null,
    paidAt: order.paidAt?.toISOString() ?? null,
    createdAt: order.createdAt.toISOString(),
  }
}

async function getRowOrThrow(id: string, actor: ActorScope): Promise<OrderRow> {
  const [row] = await baseSelect().where(and(eq(orders.id, id), ownOrders(actor))).limit(1)

  if (!row) {
    throw createApiError(404, 'ORDER_NOT_FOUND', 'Pesanan tidak ditemukan.')
  }

  return row
}

/** `KTH-20270102-9F3A1C`: tanggal WIB + acak, jadi tidak perlu penghitung. */
export function createOrderNumber(now = new Date()): string {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(now).replaceAll('-', '')
  return `KTH-${date}-${randomBytes(3).toString('hex').toUpperCase()}`
}

/** Waktu bayar/batal mengikuti status; waktu bayar pertama tidak tertimpa. */
export function orderTimestamps(
  status: OrderStatus,
  current: Pick<OrderRecord, 'paidAt' | 'cancelledAt'> = { paidAt: null, cancelledAt: null },
  now = new Date(),
): Pick<OrderRecord, 'paidAt' | 'cancelledAt'> {
  return {
    paidAt: PAID_STATUSES.includes(status)
      ? current.paidAt ?? now
      : status === 'pending' ? null : current.paidAt,
    cancelledAt: status === 'cancelled' ? current.cancelledAt ?? now : null,
  }
}

function calculateTotal(amount: number, discountAmount: number): number {
  if (discountAmount > amount) {
    throw createApiError(400, 'INVALID_DISCOUNT', 'Diskon tidak boleh melebihi harga.')
  }

  return amount - discountAmount
}

async function guardTemplate<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run()
  }
  catch (error) {
    if (isForeignKeyViolation(error)) {
      throw createApiError(400, 'TEMPLATE_NOT_FOUND', 'Template tidak ditemukan.')
    }

    throw error
  }
}

export async function listOrders(
  options: { status?: string, search?: string },
  actor: ActorScope,
): Promise<OrderListResult> {
  const status = orderStatusEnum.enumValues.find(value => value === options.status)
  // `%` dan `_` dari pengguna dicari apa adanya, bukan sebagai wildcard.
  const term = options.search?.trim() ? `%${options.search.trim().replace(/[\\%_]/g, '\\$&')}%` : null
  const where = and(
    ownOrders(actor),
    status ? eq(orders.status, status) : undefined,
    term
      ? or(
          ilike(orders.orderNumber, term),
          sql`${orders.metadata}->>'customerName' ilike ${term}`,
          sql`${orders.metadata}->>'customerPhone' ilike ${term}`,
        )
      : undefined,
  )

  const [rows, [totalRow], [summary]] = await Promise.all([
    baseSelect().where(where).orderBy(desc(orders.createdAt)).limit(200),
    getDb().select({ total: sql<number>`count(*)::int` }).from(orders).where(where),
    getDb()
      .select({
        pending: sql<number>`count(*) filter (where ${eq(orders.status, 'pending')})::int`,
        inProgress: sql<number>`count(*) filter (where ${inArray(orders.status, ['paid', 'processing'])})::int`,
        revenue: sql<number>`coalesce(sum(${orders.totalAmount}) filter (where ${inArray(orders.status, PAID_STATUSES)}), 0)`,
      })
      .from(orders)
      .where(ownOrders(actor)),
  ])

  return {
    items: rows.map(toDto),
    total: Number(totalRow?.total ?? 0),
    summary: {
      pending: Number(summary?.pending ?? 0),
      inProgress: Number(summary?.inProgress ?? 0),
      revenue: Number(summary?.revenue ?? 0),
    },
  }
}

export async function createOrder(input: CreateOrderBody, actor: ActorScope): Promise<OrderDto> {
  const totalAmount = calculateTotal(input.amount, input.discountAmount)

  if (input.invitationId) {
    await assertInvitationOwnership(actor, input.invitationId)
  }

  const [created] = await guardTemplate(() => getDb()
    .insert(orders)
    .values({
      orderNumber: createOrderNumber(),
      userId: actor.userId,
      templateId: input.templateId,
      invitationId: input.invitationId,
      planCode: input.planCode,
      amount: input.amount,
      discountAmount: input.discountAmount,
      totalAmount,
      status: input.status,
      notes: input.notes || null,
      metadata: { customerName: input.customerName, customerPhone: input.customerPhone },
      ...orderTimestamps(input.status),
    })
    .returning({ id: orders.id }))

  if (!created) {
    throw createApiError(500, 'ORDER_CREATE_FAILED', 'Gagal menyimpan pesanan.')
  }

  return toDto(await getRowOrThrow(created.id, actor))
}

export async function updateOrder(id: string, input: UpdateOrderBody, actor: ActorScope): Promise<OrderDto> {
  const { order } = await getRowOrThrow(id, actor)
  const amount = input.amount ?? order.amount
  const discountAmount = input.discountAmount ?? order.discountAmount
  const totalAmount = calculateTotal(amount, discountAmount)
  const status = input.status ?? order.status

  if (input.invitationId && input.invitationId !== order.invitationId) {
    await assertInvitationOwnership(actor, input.invitationId)
  }

  await guardTemplate(() => getDb()
    .update(orders)
    .set({
      templateId: input.templateId ?? order.templateId,
      invitationId: input.invitationId === undefined ? order.invitationId : input.invitationId,
      planCode: input.planCode ?? order.planCode,
      amount,
      discountAmount,
      totalAmount,
      status,
      notes: input.notes === undefined ? order.notes : input.notes || null,
      metadata: {
        ...order.metadata,
        ...(input.customerName === undefined ? {} : { customerName: input.customerName }),
        ...(input.customerPhone === undefined ? {} : { customerPhone: input.customerPhone }),
      },
      ...orderTimestamps(status, order),
    })
    .where(and(eq(orders.id, id), ownOrders(actor))))

  return toDto(await getRowOrThrow(id, actor))
}
