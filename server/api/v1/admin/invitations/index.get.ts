import { defineEventHandler, getQuery } from 'h3'
import { okResponse } from '../../../../utils/api-response'
import { requireStaffAccess } from '../../../../utils/auth-context'
import { listInvitations } from '../../../../services/admin/invitation-service'

/** GET /api/v1/admin/invitations?status=&q= */
export default defineEventHandler(async (event) => {
  const actor = requireStaffAccess(event)
  const query = getQuery(event)
  const status = typeof query.status === 'string' ? query.status : undefined
  const search = typeof query.q === 'string' ? query.q : undefined

  return okResponse(await listInvitations({ status, search }, actor))
})
