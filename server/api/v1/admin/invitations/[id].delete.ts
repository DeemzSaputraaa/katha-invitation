import { defineEventHandler, getRouterParam } from 'h3'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { requireStaffAccess } from '../../../../utils/auth-context'
import { getAuditActorContext } from '../../../../utils/admin/audit-context'
import { deleteInvitation } from '../../../../services/admin/invitation-service'

/** DELETE /api/v1/admin/invitations/:id — soft delete. */
export default defineEventHandler(async (event) => {
  const actor = requireStaffAccess(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createApiError(400, 'INVALID_ID', 'ID undangan tidak valid.')
  }

  await deleteInvitation(id, getAuditActorContext(event, actor))
  return okResponse({ deleted: true })
})
