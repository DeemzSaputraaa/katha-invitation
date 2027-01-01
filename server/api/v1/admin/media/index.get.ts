import { defineEventHandler, getQuery } from 'h3'
import { okResponse } from '../../../../utils/api-response'
import { requireAuthenticatedActor } from '../../../../utils/auth-context'
import { assertInvitationMediaAccess, listMedia } from '../../../../services/admin/media-service'

/** GET /api/v1/admin/media?kind=image|video|audio&invitationId=<uuid> */
export default defineEventHandler(async (event) => {
  const actor = requireAuthenticatedActor(event)
  const query = getQuery(event)
  const kind = typeof query.kind === 'string' ? query.kind : undefined
  const invitationId = typeof query.invitationId === 'string' && query.invitationId.trim()
    ? query.invitationId.trim()
    : undefined
  const includePending = query.includePending === '1' || query.includePending === 'true'

  if (invitationId) {
    await assertInvitationMediaAccess(actor, invitationId)
  }

  const items = await listMedia({ kind, invitationId, includePending }, actor)

  return okResponse({ items })
})
