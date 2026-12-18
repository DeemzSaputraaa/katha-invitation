import { defineEventHandler, setResponseStatus } from 'h3'
import { resendVerificationEmail } from '../../../services/auth/email-auth-service'
import { okResponse } from '../../../utils/api-response'
import { getClientIp, getUserAgent } from '../../../utils/auth/request'
import { readStrictJson, resendVerificationBodySchema } from '../../../utils/auth/validation'

/**
 * POST /api/v1/auth/resend-verification
 *
 * Mengirim ulang email verifikasi.
 *
 * **Anti-enumeration:** respons selalu `202` dengan pesan generik, baik email
 * terdaftar maupun tidak. Status pengiriman sebenarnya tidak pernah
 * dikembalikan ke client — kegagalan penyedia hanya dicatat di log server.
 */
export default defineEventHandler(async (event) => {
  const body = await readStrictJson(event, resendVerificationBodySchema)

  await resendVerificationEmail(body.email, {
    ipAddress: getClientIp(event),
    userAgent: getUserAgent(event),
  })

  setResponseStatus(event, 202)

  return okResponse(
    { accepted: true },
    {
      message: 'Jika email terdaftar dan belum terverifikasi, tautan verifikasi telah dikirim. Periksa kotak masuk Anda.',
    },
  )
})
