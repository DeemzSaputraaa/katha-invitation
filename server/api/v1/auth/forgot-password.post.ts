import { defineEventHandler, setResponseStatus } from 'h3'
import { requestPasswordReset } from '../../../services/auth/email-auth-service'
import { okResponse } from '../../../utils/api-response'
import { getClientIp, getUserAgent } from '../../../utils/auth/request'
import { forgotPasswordBodySchema, readStrictJson } from '../../../utils/auth/validation'

/**
 * POST /api/v1/auth/forgot-password
 *
 * Meminta tautan reset password.
 *
 * **Anti-enumeration:** respons selalu `202` dengan pesan generik. Client tidak
 * dapat membedakan "email terdaftar" dari "email tidak terdaftar", sehingga
 * endpoint ini tidak bisa dipakai untuk memetakan akun.
 */
export default defineEventHandler(async (event) => {
  const body = await readStrictJson(event, forgotPasswordBodySchema)

  await requestPasswordReset(body.email, {
    ipAddress: getClientIp(event),
    userAgent: getUserAgent(event),
  })

  setResponseStatus(event, 202)

  return okResponse(
    { accepted: true },
    {
      message: 'Jika email terdaftar, tautan reset password telah dikirim. Periksa kotak masuk Anda.',
    },
  )
})
