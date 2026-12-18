import { defineEventHandler } from 'h3'
import { okResponse } from '../../../../utils/api-response'
import { requireStaffAccess } from '../../../../utils/auth-context'
import { syncCatalogTemplates } from '../../../../services/admin/template-service'

/** POST /api/v1/admin/templates/sync */
export default defineEventHandler(async (event) => {
  requireStaffAccess(event)
  const result = await syncCatalogTemplates()
  return okResponse(result)
})
