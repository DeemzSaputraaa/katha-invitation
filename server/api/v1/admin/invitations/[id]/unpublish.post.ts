import { defineEventHandler, getRouterParam } from 'h3'
import { createApiError, okResponse } from '../../../../../utils/api-response'
import { requireStaffAccess } from '../../../../../utils/auth-context'
import { getAuditActorContext } from '../../../../../utils/admin/audit-context'
import { unpublishInvitation } from '../../../../../services/admin/invitation-service'

/** POST /api/v1/admin/invitations/:id/unpublish */
export default defineEventHandler(async (event) => {
  const actor = requireStaffAccess(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createApiError(400, 'INVALID_ID', 'ID undangan tidak valid.')
  }

  return okResponse(await unpublishInvitation(id, getAuditActorContext(event, actor)))
})
