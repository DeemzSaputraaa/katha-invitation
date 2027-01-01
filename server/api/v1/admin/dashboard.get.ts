import { defineEventHandler } from 'h3'
import { requireStaffAccess } from '../../../utils/auth-context'
import { okResponse } from '../../../utils/api-response'
import { getDashboardData } from '../../../services/admin/dashboard-service'

/** GET /api/v1/admin/dashboard — ringkasan operasional admin. */
export default defineEventHandler(async (event) => {
  const actor = requireStaffAccess(event)
  return okResponse(await getDashboardData(actor))
})
