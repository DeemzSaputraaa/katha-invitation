import { defineEventHandler, setResponseStatus } from 'h3'
import { okResponse } from '../../../../utils/api-response'
import { requireStaffAccess } from '../../../../utils/auth-context'
import { readStrictJson } from '../../../../utils/auth/validation'
import { createTemplateBodySchema } from '../../../../utils/admin/validation'
import { createTemplate } from '../../../../services/admin/template-service'

/** POST /api/v1/admin/templates */
export default defineEventHandler(async (event) => {
  requireStaffAccess(event)
  const body = await readStrictJson(event, createTemplateBodySchema)
  const template = await createTemplate(body)
  setResponseStatus(event, 201)
  return okResponse(template)
})
