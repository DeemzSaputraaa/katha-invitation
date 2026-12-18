import { defineEventHandler } from 'h3'
import { loginUser } from '../../../services/auth/auth-service'
import { okResponse } from '../../../utils/api-response'
import { setCsrfCookie, setSessionCookie } from '../../../utils/auth/cookies'
import { toPublicUserDto } from '../../../utils/auth/dto'
import { getClientIp, getUserAgent } from '../../../utils/auth/request'
import { readStrictJson, loginBodySchema } from '../../../utils/auth/validation'

/**
 * POST /api/v1/auth/login
 * Membuat session opaque baru dan menulis token ke cookie HttpOnly.
 * Token mentah tidak pernah muncul di body response.
 */
export default defineEventHandler(async (event) => {
  const body = await readStrictJson(event, loginBodySchema)
  const { user, session } = await loginUser(body, {
    ipAddress: getClientIp(event),
    userAgent: getUserAgent(event),
  })

  setSessionCookie(event, session.token, session.expiresAt)
  setCsrfCookie(event, session.csrfToken, session.expiresAt)

  return okResponse({
    user: toPublicUserDto(user),
    csrfToken: session.csrfToken,
    session: {
      expiresAt: session.expiresAt.toISOString(),
    },
  })
})
