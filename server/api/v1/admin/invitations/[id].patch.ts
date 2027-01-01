import { defineEventHandler, getRouterParam } from 'h3'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { requireStaffAccess } from '../../../../utils/auth-context'
import { readStrictJson } from '../../../../utils/auth/validation'
import { updateInvitationBodySchema } from '../../../../utils/admin/validation'
import { updateInvitation } from '../../../../services/admin/invitation-service'

/** PATCH /api/v1/admin/invitations/:id — menyimpan draft kerja. */
export default defineEventHandler(async (event) => {
  const actor = requireStaffAccess(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createApiError(400, 'INVALID_ID', 'ID undangan tidak valid.')
  }

  const body = await readStrictJson(event, updateInvitationBodySchema)
  return okResponse(await updateInvitation(id, body, actor))
})
