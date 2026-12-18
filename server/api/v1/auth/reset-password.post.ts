import { defineEventHandler } from 'h3'
import { resetPasswordWithToken } from '../../../services/auth/email-auth-service'
import { okResponse } from '../../../utils/api-response'
import { clearAuthCookies } from '../../../utils/auth/cookies'
import { getClientIp, getUserAgent } from '../../../utils/auth/request'
import { readStrictJson, resetPasswordBodySchema } from '../../../utils/auth/validation'

/**
 * POST /api/v1/auth/reset-password
 *
 * Menyelesaikan reset password dengan token dari email.
 *
 * Setelah berhasil:
 * - seluruh session lama dicabut (di service, atomik dengan perubahan password);
 * - cookie session/CSRF milik browser yang sedang dipakai ikut dihapus agar
 *   tidak ada cookie basi yang tersisa;
 * - pengguna diarahkan login ulang dengan password baru.
 *
 * Token tidak pernah dikembalikan di response.
 */
export default defineEventHandler(async (event) => {
  const body = await readStrictJson(event, resetPasswordBodySchema)

  const result = await resetPasswordWithToken(
    { token: body.token, password: body.password },
    {
      ipAddress: getClientIp(event),
      userAgent: getUserAgent(event),
    },
  )

  // Session yang tercatat di cookie request ini sudah tidak valid setelah
  // password berubah, jadi cookie dibersihkan agar browser tidak mengirim
  // token mati pada request berikutnya.
  clearAuthCookies(event)

  return okResponse({
    reset: true,
    revokedSessions: result.revokedSessions,
  })
})
