import type { H3Event } from 'h3'
import type { AuditActorContext } from '../../services/admin/audit-service'
import type { AuthenticatedActor } from '../auth-context'
import { getClientIp, getUserAgent } from '../auth/request'

/**
 * Membangun konteks audit dari aktor terautentikasi (session/database) dan
 * metadata request. Actor ID/role tidak pernah diambil dari body/query client.
 */
export function getAuditActorContext(
  event: H3Event,
  actor: AuthenticatedActor,
): AuditActorContext {
  return {
    actorUserId: actor.userId,
    actorRole: actor.role,
    ipAddress: getClientIp(event),
    userAgent: getUserAgent(event),
  }
}
