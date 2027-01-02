import { defineEventHandler, setResponseStatus } from 'h3'
import { okResponse } from '../../../../utils/api-response'
import { requireStaffAccess } from '../../../../utils/auth-context'
import { readStrictJson } from '../../../../utils/auth/validation'
import { createOrderBodySchema } from '../../../../utils/admin/order-validation'
import { createOrder } from '../../../../services/admin/order-service'

/** POST /api/v1/admin/orders — catat pesanan dari WhatsApp. */
export default defineEventHandler(async (event) => {
  const actor = requireStaffAccess(event)
  const order = await createOrder(await readStrictJson(event, createOrderBodySchema), actor)
  setResponseStatus(event, 201)
  return okResponse(order)
})
