import { defineEventHandler, getRouterParam, setResponseHeader } from 'h3'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { getPublishedInvitationBySlug } from '../../../../services/admin/invitation-service'

/** GET /api/v1/public/invitations/:slug — hanya snapshot published & belum kedaluwarsa. */
export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')

  if (!slug) {
    throw createApiError(400, 'INVALID_SLUG', 'Slug undangan tidak valid.')
  }

  const invitation = await getPublishedInvitationBySlug(slug)

  if (!invitation) {
    throw createApiError(404, 'INVITATION_NOT_FOUND', 'Undangan tidak ditemukan atau belum dipublikasikan.')
  }

  setResponseHeader(event, 'cache-control', 'public, max-age=60, s-maxage=300')

  return okResponse(invitation)
})
