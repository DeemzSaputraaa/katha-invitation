import { defineEventHandler, getRouterParam } from 'h3'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { requireStaffAccess } from '../../../../utils/auth-context'
import { readStrictJson } from '../../../../utils/auth/validation'
import { updateRsvpBodySchema } from '../../../../utils/rsvp/validation'
import { setRsvpVisibility } from '../../../../services/rsvp/rsvp-service'

/** PATCH /api/v1/admin/rsvps/:id — sembunyikan atau tampilkan kembali satu ucapan. */
export default defineEventHandler(async (event) => {
  const actor = requireStaffAccess(event)

  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createApiError(400, 'INVALID_ID', 'ID ucapan tidak valid.')
  }

  const body = await readStrictJson(event, updateRsvpBodySchema)
  await setRsvpVisibility(id, body.isVisible, actor)

  return okResponse({ id, isVisible: body.isVisible })
})
