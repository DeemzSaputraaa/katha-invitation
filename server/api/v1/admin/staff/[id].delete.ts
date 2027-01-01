import { defineEventHandler, getRouterParam } from 'h3'
import { z } from 'zod'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { requireSuperAdmin } from '../../../../utils/auth-context'
import { getAuditActorContext } from '../../../../utils/admin/audit-context'
import { deleteStaff } from '../../../../services/admin/staff-service'

/** DELETE /api/v1/admin/staff/:id — soft delete akun staff. */
export default defineEventHandler(async (event) => {
  const actor = requireSuperAdmin(event)
  const id = z.uuid().safeParse(getRouterParam(event, 'id'))

  if (!id.success) {
    throw createApiError(400, 'INVALID_ID', 'ID akun tidak valid.')
  }

  await deleteStaff(id.data, getAuditActorContext(event, actor))
  return okResponse({ deleted: true })
})
