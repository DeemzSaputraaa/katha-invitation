import { and, desc, eq, gte, isNotNull, isNull, lte, sql } from 'drizzle-orm'
import { invitations, templates, users } from '../../database/schema'
import { getDb } from '../../utils/db'
import { ownedByActor, type ActorScope } from '../../utils/admin/ownership'

export interface DashboardSummary {
  totalInvitations: number
  publishedInvitations: number
  draftInvitations: number
  totalTemplates: number
  activeTemplates: number
  expiringSoon: number
  totalStaff: number
}

export interface DashboardRecentInvitation {
  id: string
  title: string
  slug: string
  status: string
  coupleName: string
  templateName: string
  updatedAt: string
  expiresAt: string | null
}

async function scalarCount(query: Promise<Array<{ total: number }>>): Promise<number> {
  const [row] = await query
  return Number(row?.total ?? 0)
}

export async function getDashboardData(actor: ActorScope): Promise<{
  summary: DashboardSummary
  recentInvitations: DashboardRecentInvitation[]
}> {
  const db = getDb()
  const visible = and(isNull(invitations.deletedAt), ownedByActor(actor))
  const now = new Date()
  const inThirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)

  const [
    totalInvitations,
    publishedInvitations,
    draftInvitations,
    totalTemplates,
    activeTemplates,
    totalStaff,
    expiringSoon,
    recentRows,
  ] = await Promise.all([
    scalarCount(
      db.select({ total: sql<number>`count(*)::int` }).from(invitations).where(visible),
    ),
    scalarCount(
      db
        .select({ total: sql<number>`count(*)::int` })
        .from(invitations)
        .where(and(visible, eq(invitations.status, 'published'))),
    ),
    scalarCount(
      db
        .select({ total: sql<number>`count(*)::int` })
        .from(invitations)
        .where(and(visible, eq(invitations.status, 'draft'))),
    ),
    scalarCount(db.select({ total: sql<number>`count(*)::int` }).from(templates)),
    scalarCount(
      db
        .select({ total: sql<number>`count(*)::int` })
        .from(templates)
        .where(eq(templates.isActive, true)),
    ),
    scalarCount(
      db
        .select({ total: sql<number>`count(*)::int` })
        .from(users)
        .where(isNull(users.deletedAt)),
    ),
    scalarCount(
      db
        .select({ total: sql<number>`count(*)::int` })
        .from(invitations)
        .where(and(
          visible,
          eq(invitations.status, 'published'),
          isNotNull(invitations.expiresAt),
          gte(invitations.expiresAt, now),
          lte(invitations.expiresAt, inThirtyDays),
        )),
    ),
    db
      .select({ invitation: invitations, template: templates })
      .from(invitations)
      .innerJoin(templates, eq(invitations.templateId, templates.id))
      .where(visible)
      .orderBy(desc(invitations.updatedAt))
      .limit(6),
  ])

  return {
    summary: {
      totalInvitations,
      publishedInvitations,
      draftInvitations,
      totalTemplates,
      activeTemplates,
      expiringSoon,
      totalStaff,
    },
    recentInvitations: recentRows.map((row) => {
      const content = row.invitation.draftContent ?? row.invitation.content
      const coupleName = [content?.couple?.person1?.name, content?.couple?.person2?.name]
        .filter(Boolean)
        .join(' & ')

      return {
        id: row.invitation.id,
        title: row.invitation.title,
        slug: row.invitation.slug,
        status: row.invitation.status,
        coupleName: coupleName || 'Belum diisi',
        templateName: row.template.name,
        updatedAt: row.invitation.updatedAt.toISOString(),
        expiresAt: row.invitation.expiresAt?.toISOString() ?? null,
      }
    }),
  }
}
