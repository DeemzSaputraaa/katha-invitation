import { defineEventHandler, getQuery, getRouterParam } from 'h3'
import { createApiError, okResponse } from '../../../../../../utils/api-response'
import { requireStaffAccess } from '../../../../../../utils/auth-context'
import { assertInvitationOwnership } from '../../../../../../utils/admin/ownership'
import { listRsvpQuerySchema } from '../../../../../../utils/rsvp/validation'
import { listAdminRsvps } from '../../../../../../services/rsvp/rsvp-service'

/** GET /api/v1/admin/invitations/:id/rsvps — daftar ucapan termasuk yang disembunyikan. */
export default defineEventHandler(async (event) => {
  const actor = requireStaffAccess(event)

  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createApiError(400, 'INVALID_ID', 'ID undangan tidak valid.')
  }

  const parsed = listRsvpQuerySchema.safeParse(getQuery(event))

  if (!parsed.success) {
    throw createApiError(400, 'VALIDATION_ERROR', 'Parameter ucapan tidak valid.')
  }

  await assertInvitationOwnership(actor, id)

  return okResponse(await listAdminRsvps(id, parsed.data))
})
