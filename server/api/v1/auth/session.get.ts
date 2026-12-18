import { defineEventHandler } from 'h3'
import { createApiError, okResponse } from '../../../utils/api-response'
import { toPublicUserDto } from '../../../utils/auth/dto'
import { ensureCsrfTokenForSession, resolveEventSession } from '../../../utils/auth/session-context'

/**
 * GET /api/v1/auth/session
 * Mengembalikan user dari database (role tidak dipercaya dari cookie) dan token
 * CSRF untuk request mutasi berikutnya.
 */
export default defineEventHandler(async (event) => {
  const auth = await resolveEventSession(event)

  if (!auth) {
    throw createApiError(401, 'UNAUTHORIZED', 'Session tidak ditemukan atau sudah berakhir.')
  }

  const csrfToken = await ensureCsrfTokenForSession(event, auth)

  return okResponse({
    user: toPublicUserDto(auth.user),
    csrfToken,
    session: {
      expiresAt: auth.session.expiresAt.toISOString(),
      lastSeenAt: auth.session.lastSeenAt.toISOString(),
    },
  })
})
