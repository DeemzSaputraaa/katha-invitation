import { defineEventHandler } from 'h3'
import { okResponse } from '../../../../utils/api-response'
import { requireSuperAdmin } from '../../../../utils/auth-context'
import { listStaff } from '../../../../services/admin/staff-service'

/** GET /api/v1/admin/staff — hanya super_admin. */
export default defineEventHandler(async (event) => {
  requireSuperAdmin(event)
  return okResponse({ items: await listStaff() })
})
