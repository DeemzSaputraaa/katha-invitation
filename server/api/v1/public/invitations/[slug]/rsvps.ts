import { defineEventHandler, getRouterParam, getQuery } from 'h3'
import { createApiError, okResponse } from '../../../../../utils/api-response'
import { readStrictJson } from '../../../../../utils/auth/validation'
import { getClientIp, getUserAgent } from '../../../../../utils/auth/request'
import { consumeRateLimit } from '../../../../../services/auth/rate-limit-service'
import { createRsvpBodySchema, listRsvpQuerySchema } from '../../../../../utils/rsvp/validation'
import {
  createRsvp,
  hashIp,
  listPublicRsvps,
  resolvePublicInvitationId,
} from '../../../../../services/rsvp/rsvp-service'

/**
 * GET  /api/v1/public/invitations/:slug/rsvps — feed ucapan + ringkasan hadir.
 * POST /api/v1/public/invitations/:slug/rsvps — kirim ucapan baru (RSVP).
 *
 * Keduanya publik tanpa autentikasi karena tamu memang tidak punya akun.
 * Penyalahgunaan dicegah lewat rate limit per IP dan validasi panjang teks.
 */

/** Satu tamu maksimal 6 ucapan per 10 menit; lebih dari itu diblokir 15 menit. */
const RSVP_RATE_LIMIT = {
  limit: 6,
  windowSeconds: 600,
  blockSeconds: 900,
}

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')

  if (!slug) {
    throw createApiError(400, 'INVALID_SLUG', 'Slug undangan tidak valid.')
  }

  const invitationId = await resolvePublicInvitationId(slug)

  if (!invitationId) {
    throw createApiError(404, 'INVITATION_NOT_FOUND', 'Undangan tidak ditemukan atau belum dipublikasikan.')
  }

  if (event.method === 'GET') {
    const parsed = listRsvpQuerySchema.safeParse(getQuery(event))

    if (!parsed.success) {
      throw createApiError(400, 'VALIDATION_ERROR', 'Parameter ucapan tidak valid.', {
        fields: parsed.error.issues.map(issue => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      })
    }

    return okResponse(await listPublicRsvps(invitationId, parsed.data))
  }

  const ip = getClientIp(event)
  const limit = await consumeRateLimit(`rsvp:${invitationId}:${hashIp(ip)}`, RSVP_RATE_LIMIT)

  if (!limit.allowed) {
    event.node.res.setHeader('retry-after', String(limit.retryAfterSeconds))
    throw createApiError(
      429,
      'RSVP_RATE_LIMITED',
      'Terlalu banyak ucapan dikirim dari perangkat ini. Coba lagi beberapa saat lagi.',
    )
  }

  const body = await readStrictJson(event, createRsvpBodySchema)
  const created = await createRsvp(invitationId, body, {
    ipHash: hashIp(ip),
    userAgent: getUserAgent(event),
  })

  return okResponse(created)
})
