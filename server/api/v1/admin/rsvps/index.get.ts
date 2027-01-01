import { defineEventHandler, getQuery } from 'h3'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { requireStaffAccess } from '../../../../utils/auth-context'
import { listAdminRsvpQuerySchema } from '../../../../utils/rsvp/validation'
import { listAdminRsvpFeed } from '../../../../services/rsvp/rsvp-service'

/**
 * GET /api/v1/admin/rsvps — meja moderasi ucapan tamu lintas undangan.
 * `admin` hanya melihat ucapan undangan miliknya.
 * Mendukung filter tampil/sembunyi, satu undangan, dan pencarian teks.
 */
export default defineEventHandler(async (event) => {
  const actor = requireStaffAccess(event)

  const parsed = listAdminRsvpQuerySchema.safeParse(getQuery(event))

  if (!parsed.success) {
    throw createApiError(400, 'VALIDATION_ERROR', 'Parameter ucapan tidak valid.', {
      fields: parsed.error.issues.map(issue => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    })
  }

  return okResponse(await listAdminRsvpFeed(parsed.data, actor))
})
