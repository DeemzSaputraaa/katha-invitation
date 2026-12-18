import { defineEventHandler } from 'h3'
import { revokeAllSessionsForUser } from '../../../services/auth/session-service'
import { writeAuditLog } from '../../../services/admin/audit-service'
import { okResponse } from '../../../utils/api-response'
import { clearAuthCookies } from '../../../utils/auth/cookies'
import { getClientIp, getUserAgent } from '../../../utils/auth/request'
import { requireAuthenticatedActor } from '../../../utils/auth-context'
import { getDb } from '../../../utils/db'

/** POST /api/v1/auth/logout-all — mencabut seluruh session milik user. */
export default defineEventHandler(async (event) => {
  const actor = requireAuthenticatedActor(event)

  const revokedSessions = await revokeAllSessionsForUser(actor.userId, 'logout_all')

  // Catat audit setelah pencabutan berhasil. Driver HTTP Neon tidak punya
  // transaksi interaktif, jadi urutan ini yang paling aman: session sudah
  // dicabut (efek utama), audit mencatat jumlah session yang dicabut.
  if (actor.role === 'admin' || actor.role === 'super_admin') {
    await writeAuditLog(getDb(), {
      actorUserId: actor.userId,
      actorRole: actor.role,
      action: 'auth.logout',
      targetType: 'user',
      targetId: actor.userId,
      metadata: { scope: 'all', revokedSessions },
      ipAddress: getClientIp(event),
      userAgent: getUserAgent(event),
    })
  }

  clearAuthCookies(event)

  return okResponse({
    loggedOut: true,
    revokedSessions,
  })
})
