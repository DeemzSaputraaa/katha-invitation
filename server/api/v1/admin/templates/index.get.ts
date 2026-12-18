import { defineEventHandler } from 'h3'
import { okResponse } from '../../../../utils/api-response'
import { requireStaffAccess } from '../../../../utils/auth-context'
import { listTemplates } from '../../../../services/admin/template-service'

/** GET /api/v1/admin/templates */
export default defineEventHandler(async (event) => {
  requireStaffAccess(event)
  return okResponse(await listTemplates())
})
