import { defineEventHandler } from 'h3'
import { verifyEmailWithToken } from '../../../services/auth/email-auth-service'
import { okResponse } from '../../../utils/api-response'
import { toPublicUserDto } from '../../../utils/auth/dto'
import { getClientIp, getUserAgent } from '../../../utils/auth/request'
import { readStrictJson, verifyEmailBodySchema } from '../../../utils/auth/validation'

/**
 * POST /api/v1/auth/verify-email
 *
 * Menukar token verifikasi dengan status email terverifikasi.
 *
 * Token dikirim lewat body, bukan query string, agar tidak tersimpan di access
 * log server/reverse proxy maupun riwayat browser. Halaman frontend membaca
 * `?token=` sekali lalu mengirimkannya ke endpoint ini.
 *
 * Tidak memerlukan session: pengguna memverifikasi email justru sebelum bisa
 * login.
 */
export default defineEventHandler(async (event) => {
  const body = await readStrictJson(event, verifyEmailBodySchema)

  const result = await verifyEmailWithToken(body.token, {
    ipAddress: getClientIp(event),
    userAgent: getUserAgent(event),
  })

  return okResponse(
    {
      verified: result.verified,
      alreadyVerified: result.alreadyVerified,
      user: result.user ? toPublicUserDto(result.user) : null,
    },
    {
      // Frontend memakai flag ini untuk menampilkan pesan "silakan login".
      canLogin: true,
    },
  )
})
