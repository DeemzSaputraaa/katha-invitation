import { defineEventHandler, getRouterParam } from 'h3'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { requireStaffAccess } from '../../../../utils/auth-context'
import { deleteTemplate } from '../../../../services/admin/template-service'

/** DELETE /api/v1/admin/templates/:id */
export default defineEventHandler(async (event) => {
  requireStaffAccess(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createApiError(400, 'INVALID_ID', 'ID template tidak valid.')
  }

  await deleteTemplate(id)
  return okResponse({ deleted: true })
})
