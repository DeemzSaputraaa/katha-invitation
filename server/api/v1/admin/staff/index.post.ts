import { defineEventHandler, setResponseStatus } from 'h3'
import { okResponse } from '../../../../utils/api-response'
import { requireSuperAdmin } from '../../../../utils/auth-context'
import { readStrictJson } from '../../../../utils/auth/validation'
import { getAuditActorContext } from '../../../../utils/admin/audit-context'
import { createStaffBodySchema } from '../../../../utils/admin/staff-validation'
import { createStaff } from '../../../../services/admin/staff-service'

/** POST /api/v1/admin/staff — hanya super_admin. */
export default defineEventHandler(async (event) => {
  const actor = requireSuperAdmin(event)
  const body = await readStrictJson(event, createStaffBodySchema)
  const staff = await createStaff(body, getAuditActorContext(event, actor))
  setResponseStatus(event, 201)
  return okResponse(staff)
})
