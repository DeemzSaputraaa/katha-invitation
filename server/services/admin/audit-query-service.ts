import { and, desc, eq, gte, ilike, lte, or, sql } from 'drizzle-orm'
import type { AdminAuditAction, AdminAuditLogRecord } from '../../database/schema'
import { adminAuditLogs, users } from '../../database/schema'
import { getDb } from '../../utils/db'

export interface AuditLogListOptions {
  page: number
  pageSize: number
  actor?: string
  action?: AdminAuditAction
  targetType?: string
  from?: Date
  to?: Date
}

export interface AuditLogActor {
  userId: string | null
  name: string | null
  email: string | null
  role: string | null
}

export interface AuditLogListItem {
  id: string
  createdAt: string
  actor: AuditLogActor
  action: string
  targetType: string
  targetId: string | null
  metadata: Record<string, unknown>
  ipAddress: string | null
  userAgent: string | null
}

export interface AuditLogListResult {
  items: AuditLogListItem[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

function toListItem(
  log: AdminAuditLogRecord,
  actorName: string | null,
  actorEmail: string | null,
): AuditLogListItem {
  return {
    id: log.id,
    createdAt: log.createdAt.toISOString(),
    actor: {
      userId: log.actorUserId,
      name: actorName,
      email: actorEmail,
      role: log.actorRole,
    },
    action: log.action,
    targetType: log.targetType,
    targetId: log.targetId,
    metadata: log.metadata ?? {},
    ipAddress: log.ipAddress,
    userAgent: log.userAgent,
  }
}

/**
 * Query audit log dengan pagination dan filter server-side.
 * Hasil selalu diurutkan dari aktivitas terbaru.
 */
export async function listAuditLogs(options: AuditLogListOptions): Promise<AuditLogListResult> {
  const db = getDb()
  const conditions = []

  if (options.actor?.trim()) {
    const term = `%${options.actor.trim()}%`
    const actorCondition = or(ilike(users.name, term), ilike(users.email, term))

    if (actorCondition) {
      conditions.push(actorCondition)
    }
  }

  if (options.action) {
    conditions.push(eq(adminAuditLogs.action, options.action))
  }

  if (options.targetType?.trim()) {
    conditions.push(eq(adminAuditLogs.targetType, options.targetType.trim()))
  }

  if (options.from) {
    conditions.push(gte(adminAuditLogs.createdAt, options.from))
  }

  if (options.to) {
    conditions.push(lte(adminAuditLogs.createdAt, options.to))
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined
  const offset = (options.page - 1) * options.pageSize

  const rows = await db
    .select({
      log: adminAuditLogs,
      actorName: users.name,
      actorEmail: users.email,
    })
    .from(adminAuditLogs)
    .leftJoin(users, eq(adminAuditLogs.actorUserId, users.id))
    .where(where)
    .orderBy(desc(adminAuditLogs.createdAt))
    .limit(options.pageSize)
    .offset(offset)

  const [totalRow] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(adminAuditLogs)
    .leftJoin(users, eq(adminAuditLogs.actorUserId, users.id))
    .where(where)

  const total = Number(totalRow?.total ?? 0)

  return {
    items: rows.map(row => toListItem(row.log, row.actorName, row.actorEmail)),
    total,
    page: options.page,
    pageSize: options.pageSize,
    totalPages: Math.max(1, Math.ceil(total / options.pageSize)),
  }
}
