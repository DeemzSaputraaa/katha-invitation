import { describe, expect, it } from 'vitest'
import { createOrderNumber, orderTimestamps } from '../../server/services/admin/order-service'
import { createOrderBodySchema, updateOrderBodySchema } from '../../server/utils/admin/order-validation'

const valid = {
  customerName: 'Budi',
  templateId: '5b0c9c1e-0b8e-4b43-9a53-1f6a3a1d2c10',
  planCode: 'premium',
  amount: 99000,
}

describe('orders', () => {
  it('membuat kode pesanan dengan tanggal WIB', () => {
    expect(createOrderNumber(new Date('2027-01-01T18:00:00Z'))).toMatch(/^KTH-20270102-[0-9A-F]{6}$/)
  })

  it('menyelaraskan waktu bayar dan batal dengan status', () => {
    const now = new Date('2027-01-02T00:00:00Z')
    const paidAt = new Date('2027-01-01T00:00:00Z')

    expect(orderTimestamps('paid', undefined, now)).toEqual({ paidAt: now, cancelledAt: null })
    expect(orderTimestamps('completed', { paidAt, cancelledAt: null }, now).paidAt).toBe(paidAt)
    expect(orderTimestamps('cancelled', { paidAt, cancelledAt: null }, now)).toEqual({ paidAt, cancelledAt: now })
    expect(orderTimestamps('pending', { paidAt, cancelledAt: now }, now)).toEqual({ paidAt: null, cancelledAt: null })
  })

  it('memvalidasi input pesanan', () => {
    expect(createOrderBodySchema.parse(valid)).toMatchObject({ status: 'pending', discountAmount: 0, invitationId: null })
    expect(createOrderBodySchema.safeParse({ ...valid, planCode: 'gratis' }).success).toBe(false)
    expect(createOrderBodySchema.safeParse({ ...valid, amount: -1 }).success).toBe(false)
    expect(createOrderBodySchema.safeParse({ ...valid, customerPhone: '<script>' }).success).toBe(false)
  })

  it('update parsial tidak menyisipkan nilai bawaan', () => {
    expect(updateOrderBodySchema.parse({ status: 'paid' })).toEqual({ status: 'paid' })
  })
})
