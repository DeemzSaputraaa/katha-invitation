import { defineEventHandler, getRouterParam } from 'h3'
import { z } from 'zod'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { requireSuperAdmin } from '../../../../utils/auth-context'
import { readStrictJson } from '../../../../utils/auth/validation'
import { getAuditActorContext } from '../../../../utils/admin/audit-context'
import { updateStaffBodySchema } from '../../../../utils/admin/staff-validation'
import { updateStaff } from '../../../../services/admin/staff-service'

/** PATCH /api/v1/admin/staff/:id — ubah nama, peran, status, atau password. */
export default defineEventHandler(async (event) => {
  const actor = requireSuperAdmin(event)
  const id = z.uuid().safeParse(getRouterParam(event, 'id'))

  if (!id.success) {
    throw createApiError(400, 'INVALID_ID', 'ID akun tidak valid.')
  }

  const body = await readStrictJson(event, updateStaffBodySchema)
  return okResponse(await updateStaff(id.data, body, getAuditActorContext(event, actor)))
})
