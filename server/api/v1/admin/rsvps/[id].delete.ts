import { defineEventHandler, getRouterParam } from 'h3'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { requireStaffAccess } from '../../../../utils/auth-context'
import { deleteRsvp } from '../../../../services/rsvp/rsvp-service'

/** DELETE /api/v1/admin/rsvps/:id — soft delete ucapan yang melanggar. */
export default defineEventHandler(async (event) => {
  const actor = requireStaffAccess(event)

  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createApiError(400, 'INVALID_ID', 'ID ucapan tidak valid.')
  }

  await deleteRsvp(id, actor)

  return okResponse({ id, deleted: true })
})
