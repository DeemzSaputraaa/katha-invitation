import { defineEventHandler, getRouterParam } from 'h3'
import { z } from 'zod'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { requireStaffAccess } from '../../../../utils/auth-context'
import { readStrictJson } from '../../../../utils/auth/validation'
import { updateOrderBodySchema } from '../../../../utils/admin/order-validation'
import { updateOrder } from '../../../../services/admin/order-service'

/**
 * PATCH /api/v1/admin/orders/:id
 *
 * Pesanan sengaja tidak bisa dihapus: gunakan status `cancelled` supaya
 * riwayat transaksi tetap utuh.
 */
export default defineEventHandler(async (event) => {
  const actor = requireStaffAccess(event)
  const id = z.uuid().safeParse(getRouterParam(event, 'id'))

  if (!id.success) {
    throw createApiError(400, 'INVALID_ID', 'ID pesanan tidak valid.')
  }

  return okResponse(await updateOrder(id.data, await readStrictJson(event, updateOrderBodySchema), actor))
})
