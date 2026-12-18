import { defineEventHandler, getRouterParam } from 'h3'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { requireStaffAccess } from '../../../../utils/auth-context'
import { readStrictJson } from '../../../../utils/auth/validation'
import { updateTemplateBodySchema } from '../../../../utils/admin/validation'
import { updateTemplate } from '../../../../services/admin/template-service'

/** PATCH /api/v1/admin/templates/:id */
export default defineEventHandler(async (event) => {
  requireStaffAccess(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createApiError(400, 'INVALID_ID', 'ID template tidak valid.')
  }

  const body = await readStrictJson(event, updateTemplateBodySchema)
  return okResponse(await updateTemplate(id, body))
})
