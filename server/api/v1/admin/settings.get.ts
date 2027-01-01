import { defineEventHandler } from 'h3'
import { okResponse } from '../../../utils/api-response'
import { requireStaffAccess } from '../../../utils/auth-context'
import { getMediaSettingsSummary } from '../../../services/admin/media-service'

/** GET /api/v1/admin/settings — profil admin & ringkasan storage. */
export default defineEventHandler(async (event) => {
  const actor = requireStaffAccess(event)

  return okResponse({
    account: {
      userId: actor.userId,
      name: actor.name,
      email: actor.email,
      role: actor.role,
      emailVerified: actor.emailVerified,
    },
    media: await getMediaSettingsSummary(actor, event),
  })
})
