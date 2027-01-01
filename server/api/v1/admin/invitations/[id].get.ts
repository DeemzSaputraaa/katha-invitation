import { defineEventHandler, getRouterParam } from 'h3'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { requireStaffAccess } from '../../../../utils/auth-context'
import { getInvitationDetail } from '../../../../services/admin/invitation-service'

/** GET /api/v1/admin/invitations/:id */
export default defineEventHandler(async (event) => {
  const actor = requireStaffAccess(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createApiError(400, 'INVALID_ID', 'ID undangan tidak valid.')
  }

  return okResponse(await getInvitationDetail(id, actor))
})
