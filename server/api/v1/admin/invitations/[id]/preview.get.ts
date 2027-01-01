import { defineEventHandler, getRouterParam } from 'h3'
import { createApiError, okResponse } from '../../../../../utils/api-response'
import { requireStaffAccess } from '../../../../../utils/auth-context'
import { getInvitationPreviewData } from '../../../../../services/admin/invitation-service'

/** GET /api/v1/admin/invitations/:id/preview — draft terbaru, bukan snapshot publik. */
export default defineEventHandler(async (event) => {
  const actor = requireStaffAccess(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createApiError(400, 'INVALID_ID', 'ID undangan tidak valid.')
  }

  return okResponse(await getInvitationPreviewData(id, actor))
})
