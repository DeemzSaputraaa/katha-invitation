import { z } from 'zod'
import { orderStatusEnum } from '../../database/schema'
import { pricingPlans } from '../../../app/data/pricing'

const MAX_AMOUNT = 1_000_000_000

const planCodes = pricingPlans.map(plan => plan.id) as [string, ...string[]]

const fields = {
  customerName: z.string().trim().min(2, 'Nama pemesan minimal 2 karakter.').max(120, 'Nama pemesan terlalu panjang.'),
  customerPhone: z.string().trim().max(30, 'Nomor WhatsApp terlalu panjang.').regex(/^\+?[\d\s().-]*$/, 'Nomor WhatsApp tidak valid.'),
  templateId: z.uuid('Template wajib dipilih.'),
  invitationId: z.uuid('Undangan tidak valid.').nullable(),
  planCode: z.enum(planCodes, 'Paket tidak dikenal.'),
  amount: z.number('Harga wajib diisi.').int().min(0, 'Harga tidak boleh negatif.').max(MAX_AMOUNT),
  discountAmount: z.number().int().min(0, 'Diskon tidak boleh negatif.').max(MAX_AMOUNT),
  status: z.enum(orderStatusEnum.enumValues),
  notes: z.string().trim().max(2000, 'Catatan terlalu panjang.'),
}

export const createOrderBodySchema = z
  .object({
    ...fields,
    customerPhone: fields.customerPhone.default(''),
    invitationId: fields.invitationId.default(null),
    discountAmount: fields.discountAmount.default(0),
    status: fields.status.default('pending'),
    notes: fields.notes.default(''),
  })
  .strict()

export const updateOrderBodySchema = z.object(fields).partial().strict()

export type CreateOrderBody = z.infer<typeof createOrderBodySchema>
export type UpdateOrderBody = z.infer<typeof updateOrderBodySchema>
