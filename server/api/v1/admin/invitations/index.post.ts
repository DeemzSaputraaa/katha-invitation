import { defineEventHandler, setResponseStatus } from 'h3'
import { okResponse } from '../../../../utils/api-response'
import { requireStaffAccess } from '../../../../utils/auth-context'
import { readStrictJson } from '../../../../utils/auth/validation'
import { createInvitationBodySchema } from '../../../../utils/admin/validation'
import { getAuditActorContext } from '../../../../utils/admin/audit-context'
import { createInvitation } from '../../../../services/admin/invitation-service'

/** POST /api/v1/admin/invitations */
export default defineEventHandler(async (event) => {
  const actor = requireStaffAccess(event)
  const body = await readStrictJson(event, createInvitationBodySchema)
  const invitation = await createInvitation(
    body,
    actor.userId,
    getAuditActorContext(event, actor),
  )
  setResponseStatus(event, 201)
  return okResponse(invitation)
})
