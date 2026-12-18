import { defineEventHandler } from 'h3'
import { revokeSessionById } from '../../../services/auth/session-service'
import { writeAuditLog } from '../../../services/admin/audit-service'
import { okResponse } from '../../../utils/api-response'
import { clearAuthCookies } from '../../../utils/auth/cookies'
import { getClientIp, getUserAgent } from '../../../utils/auth/request'
import { resolveEventSession } from '../../../utils/auth/session-context'
import { getDb } from '../../../utils/db'

/** POST /api/v1/auth/logout — mencabut session saat ini (idempotent). */
export default defineEventHandler(async (event) => {
  const auth = await resolveEventSession(event)

  if (auth) {
    const isStaff = auth.user.role === 'admin' || auth.user.role === 'super_admin'

    if (isStaff) {
      // Driver HTTP Neon tidak punya transaksi interaktif: catat audit lebih
      // dulu (jika gagal, session tidak dicabut sehingga logout staff tidak
      // pernah berhasil tanpa jejak audit), lalu cabut session.
      await writeAuditLog(getDb(), {
        actorUserId: auth.user.id,
        actorRole: auth.user.role,
        action: 'auth.logout',
        targetType: 'user',
        targetId: auth.user.id,
        metadata: { scope: 'current' },
        ipAddress: getClientIp(event),
        userAgent: getUserAgent(event),
      })

      await revokeSessionById(auth.session.id, 'logout')
    }
    else {
      await revokeSessionById(auth.session.id, 'logout')
    }
  }

  clearAuthCookies(event)

  return okResponse({ loggedOut: true })
})
