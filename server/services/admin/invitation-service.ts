import { and, desc, eq, ilike, isNull, or, sql } from 'drizzle-orm'
import type { InvitationContent, InvitationRecord, TemplateRecord } from '../../database/schema'
import { invitations, templates } from '../../database/schema'
import { createApiError } from '../../utils/api-response'
import type {
  CreateInvitationBody,
  UpdateInvitationBody,
  ValidatedInvitationContent,
} from '../../utils/admin/validation'
import {
  getPublishBlockingErrors,
  invitationContentSchema,
} from '../../utils/admin/validation'
import {
  createDefaultInvitationContent,
  normalizeInvitationContent,
} from '../../utils/admin/invitation-content'
import { getTemplateById } from './template-service'
import { ownedByActor, type ActorScope } from '../../utils/admin/ownership'
import { isUniqueViolation } from '../../utils/db-errors'
import { getDb } from '../../utils/db'
import type { AuditActorContext } from './audit-service'
import { writeAuditLog } from './audit-service'

export interface AdminInvitationListItem {
  id: string
  slug: string
  title: string
  status: InvitationRecord['status']
  template: {
    id: string
    slug: string
    name: string
    component: string
    theme: Record<string, unknown>
  }
  eventDate: string | null
  expiresAt: string | null
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface AdminInvitationDetail extends AdminInvitationListItem {
  userId: string
  content: InvitationContent
  draftContent: InvitationContent
  customThemeConfig: Record<string, unknown>
}

export interface AdminInvitationListResult {
  items: AdminInvitationListItem[]
  total: number
}

interface InvitationJoinRow {
  invitation: InvitationRecord
  template: TemplateRecord
}

function baseSelect() {
  return getDb()
    .select({ invitation: invitations, template: templates })
    .from(invitations)
    .innerJoin(templates, eq(invitations.templateId, templates.id))
}

function toListItem(row: InvitationJoinRow): AdminInvitationListItem {
  return {
    id: row.invitation.id,
    slug: row.invitation.slug,
    title: row.invitation.title,
    status: row.invitation.status,
    template: {
      id: row.template.id,
      slug: row.template.slug,
      name: row.template.name,
      component: row.template.component,
      theme: row.template.defaultThemeConfig,
    },
    eventDate: row.invitation.eventDate?.toISOString() ?? null,
    expiresAt: row.invitation.expiresAt?.toISOString() ?? null,
    publishedAt: row.invitation.publishedAt?.toISOString() ?? null,
    createdAt: row.invitation.createdAt.toISOString(),
    updatedAt: row.invitation.updatedAt.toISOString(),
  }
}

function toDetail(row: InvitationJoinRow): AdminInvitationDetail {
  const fallback = createDefaultInvitationContent()

  return {
    ...toListItem(row),
    userId: row.invitation.userId,
    content: row.invitation.content ?? fallback,
    draftContent: row.invitation.draftContent ?? row.invitation.content ?? fallback,
    customThemeConfig: row.invitation.customThemeConfig ?? {},
  }
}

function parseDateInput(value: string | null | undefined, endOfDay = false): Date | null | undefined {
  if (value === undefined) {
    return undefined
  }

  if (value === null || value.trim() === '') {
    return null
  }

  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T${endOfDay ? '23:59:59' : '00:00:00'}+07:00`
    : value
  const date = new Date(normalized)

  if (Number.isNaN(date.getTime())) {
    throw createApiError(400, 'INVALID_DATE', 'Format tanggal tidak valid.')
  }

  return date
}

function actorFromAudit(audit: AuditActorContext): ActorScope {
  return { userId: audit.actorUserId, role: audit.actorRole } as ActorScope
}

/** Semua operasi satu undangan lewat sini, jadi kepemilikan dicek di satu tempat. */
async function getJoinRowOrThrow(id: string, actor: ActorScope): Promise<InvitationJoinRow> {
  const [row] = await baseSelect()
    .where(and(eq(invitations.id, id), isNull(invitations.deletedAt), ownedByActor(actor)))
    .limit(1)

  if (!row) {
    throw createApiError(404, 'INVITATION_NOT_FOUND', 'Undangan tidak ditemukan.')
  }

  return row
}

export async function listInvitations(options: {
  status?: string
  search?: string
}, actor: ActorScope): Promise<AdminInvitationListResult> {
  const conditions = [isNull(invitations.deletedAt)]
  const ownership = ownedByActor(actor)

  if (ownership) {
    conditions.push(ownership)
  }

  if (options.status && ['draft', 'published', 'archived', 'expired'].includes(options.status)) {
    conditions.push(eq(invitations.status, options.status as InvitationRecord['status']))
  }

  if (options.search?.trim()) {
    const term = `%${options.search.trim()}%`
    const searchCondition = or(ilike(invitations.title, term), ilike(invitations.slug, term))
    if (searchCondition) {
      conditions.push(searchCondition)
    }
  }

  const where = and(...conditions)

  const rows = await baseSelect()
    .where(where)
    .orderBy(desc(invitations.updatedAt))
    .limit(200)

  const [totalRow] = await getDb()
    .select({ total: sql<number>`count(*)::int` })
    .from(invitations)
    .where(where)

  return {
    items: rows.map(toListItem),
    total: Number(totalRow?.total ?? 0),
  }
}

export async function getInvitationDetail(
  id: string,
  actor: ActorScope,
): Promise<AdminInvitationDetail> {
  return toDetail(await getJoinRowOrThrow(id, actor))
}

export async function createInvitation(
  input: CreateInvitationBody,
  userId: string,
  audit: AuditActorContext,
): Promise<AdminInvitationDetail> {
  const template = await getTemplateById(input.templateId)

  if (!template.isActive) {
    throw createApiError(409, 'TEMPLATE_INACTIVE', 'Template sedang nonaktif dan tidak dapat dipakai.')
  }

  const content = createDefaultInvitationContent()
  const expiresAt = parseDateInput(input.expiresAt, true) ?? null

  try {
    const db = getDb()
    const [row] = await db
      .insert(invitations)
      .values({
        userId,
        templateId: template.id,
        slug: input.slug,
        title: input.title,
        status: 'draft',
        content,
        draftContent: content,
        customThemeConfig: template.defaultThemeConfig,
        eventDate: null,
        expiresAt,
      })
      .returning()

    if (!row) {
      throw new Error('Gagal membuat undangan.')
    }

    await writeAuditLog(db, {
      ...audit,
      action: 'invitation.create',
      targetType: 'invitation',
      targetId: row.id,
      metadata: {
        slug: row.slug,
        title: row.title,
        templateId: row.templateId,
      },
    })

    return getInvitationDetail(row.id, { userId, role: 'admin' })
  }
  catch (error) {
    if (isUniqueViolation(error)) {
      throw createApiError(409, 'INVITATION_SLUG_EXISTS', 'Slug undangan sudah digunakan.')
    }

    throw error
  }
}

export async function updateInvitation(
  id: string,
  input: UpdateInvitationBody,
  actor: ActorScope,
): Promise<AdminInvitationDetail> {
  const existing = await getJoinRowOrThrow(id, actor)
  const patch: Partial<InvitationRecord> = {}

  if (input.templateId !== undefined) {
    const template = await getTemplateById(input.templateId)

    if (!template.isActive && template.id !== existing.invitation.templateId) {
      throw createApiError(409, 'TEMPLATE_INACTIVE', 'Template sedang nonaktif dan tidak dapat dipilih.')
    }

    patch.templateId = template.id
  }

  if (input.title !== undefined) patch.title = input.title
  if (input.slug !== undefined) patch.slug = input.slug

  if (input.draftContent !== undefined) {
    const parsed = invitationContentSchema.safeParse(input.draftContent)

    if (!parsed.success) {
      throw createApiError(
        400,
        'VALIDATION_ERROR',
        'Konten undangan tidak valid.',
        {
          fields: parsed.error.issues.map(issue => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        },
      )
    }

    patch.draftContent = normalizeInvitationContent(parsed.data as InvitationContent)
  }

  if (input.customThemeConfig !== undefined) {
    patch.customThemeConfig = input.customThemeConfig
  }

  const eventDate = parseDateInput(input.eventDate)
  if (eventDate !== undefined) patch.eventDate = eventDate

  const expiresAt = parseDateInput(input.expiresAt, true)
  if (expiresAt !== undefined) patch.expiresAt = expiresAt

  if (Object.keys(patch).length > 0) {
    try {
      const [updated] = await getDb()
        .update(invitations)
        .set(patch)
        .where(and(eq(invitations.id, id), isNull(invitations.deletedAt)))
        .returning()

      if (!updated) {
        throw createApiError(404, 'INVITATION_NOT_FOUND', 'Undangan tidak ditemukan.')
      }
    }
    catch (error) {
      if (isUniqueViolation(error)) {
        throw createApiError(409, 'INVITATION_SLUG_EXISTS', 'Slug undangan sudah digunakan.')
      }

      throw error
    }
  }

  return getInvitationDetail(id, actor)
}

export async function deleteInvitation(id: string, audit: AuditActorContext): Promise<void> {
  const existing = await getJoinRowOrThrow(id, actorFromAudit(audit))
  const db = getDb()

  const [updated] = await db
    .update(invitations)
    .set({ deletedAt: new Date(), status: 'archived', publishedAt: null })
    .where(and(eq(invitations.id, id), isNull(invitations.deletedAt)))
    .returning({ id: invitations.id })

  if (!updated) {
    throw createApiError(404, 'INVITATION_NOT_FOUND', 'Undangan tidak ditemukan.')
  }

  await writeAuditLog(db, {
    ...audit,
    action: 'invitation.delete',
    targetType: 'invitation',
    targetId: id,
    metadata: {
      slug: existing.invitation.slug,
      previousStatus: existing.invitation.status,
    },
  })
}

export async function publishInvitation(
  id: string,
  audit: AuditActorContext,
): Promise<AdminInvitationDetail> {
  const row = await getJoinRowOrThrow(id, actorFromAudit(audit))

  if (!row.template.isActive) {
    throw createApiError(409, 'TEMPLATE_INACTIVE', 'Aktifkan template terlebih dahulu sebelum mempublikasikan undangan.')
  }

  const rawDraft = row.invitation.draftContent ?? row.invitation.content
  const parsedResult = invitationContentSchema.safeParse(rawDraft)

  if (!parsedResult.success) {
    throw createApiError(
      400,
      'INVITATION_CONTENT_INVALID',
      'Konten undangan belum valid. Periksa kembali seluruh field.',
      {
        fields: parsedResult.error.issues.map(issue => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    )
  }

  const publishErrors = getPublishBlockingErrors(parsedResult.data)

  if (publishErrors.length > 0) {
    throw createApiError(400, 'INVITATION_NOT_READY', 'Undangan belum siap dipublikasikan.', {
      fields: publishErrors.map(message => ({ path: '(content)', message })),
    })
  }

  const publishedContent = normalizeInvitationContent(parsedResult.data as InvitationContent)
  const now = new Date()
  const db = getDb()

  const [updated] = await db
    .update(invitations)
    .set({
      content: publishedContent,
      draftContent: publishedContent,
      status: 'published',
      publishedAt: now,
    })
    .where(and(eq(invitations.id, id), isNull(invitations.deletedAt)))
    .returning({ id: invitations.id })

  if (!updated) {
    throw createApiError(404, 'INVITATION_NOT_FOUND', 'Undangan tidak ditemukan.')
  }

  await writeAuditLog(db, {
    ...audit,
    action: 'invitation.publish',
    targetType: 'invitation',
    targetId: id,
    metadata: {
      slug: row.invitation.slug,
      previousStatus: row.invitation.status,
      publishedAt: now.toISOString(),
    },
  })

  return getInvitationDetail(id, actorFromAudit(audit))
}

export async function unpublishInvitation(
  id: string,
  audit: AuditActorContext,
): Promise<AdminInvitationDetail> {
  const existing = await getJoinRowOrThrow(id, actorFromAudit(audit))
  const db = getDb()

  const [updated] = await db
    .update(invitations)
    .set({ status: 'draft', publishedAt: null })
    .where(and(eq(invitations.id, id), isNull(invitations.deletedAt)))
    .returning({ id: invitations.id })

  if (!updated) {
    throw createApiError(404, 'INVITATION_NOT_FOUND', 'Undangan tidak ditemukan.')
  }

  await writeAuditLog(db, {
    ...audit,
    action: 'invitation.unpublish',
    targetType: 'invitation',
    targetId: id,
    metadata: {
      slug: existing.invitation.slug,
      previousStatus: existing.invitation.status,
    },
  })

  return getInvitationDetail(id, actorFromAudit(audit))
}

export interface PublicInvitationResult {
  slug: string
  title: string
  template: {
    slug: string
    name: string
    component: string
    theme: Record<string, unknown>
  }
  content: InvitationContent
  expiresAt: string | null
}

/**
 * Sumber data halaman publik. Hanya mengembalikan snapshot `content` yang
 * sudah dipublikasikan; draft kerja admin tidak pernah bocor ke publik.
 */
export async function getPublishedInvitationBySlug(slug: string): Promise<PublicInvitationResult | null> {
  const [row] = await baseSelect()
    .where(and(
      eq(invitations.status, 'published'),
      isNull(invitations.deletedAt),
      sql`lower(${invitations.slug}) = ${slug.trim().toLowerCase()}`,
      or(isNull(invitations.expiresAt), sql`${invitations.expiresAt} > now()`),
    ))
    .limit(1)

  if (!row || !row.invitation.publishedAt) {
    return null
  }

  return {
    slug: row.invitation.slug,
    title: row.invitation.title,
    template: {
      slug: row.template.slug,
      name: row.template.name,
      component: row.template.component,
      theme: row.template.defaultThemeConfig,
    },
    content: row.invitation.content,
    expiresAt: row.invitation.expiresAt?.toISOString() ?? null,
  }
}

/** Data preview admin: memakai draft terbaru tanpa mengubah snapshot publik. */
export async function getInvitationPreviewData(id: string, actor: ActorScope): Promise<{
  id: string
  title: string
  template: { slug: string; name: string; component: string; theme: Record<string, unknown> }
  content: InvitationContent
}> {
  const detail = await getInvitationDetail(id, actor)

  return {
    id: detail.id,
    title: detail.title,
    template: {
      slug: detail.template.slug,
      name: detail.template.name,
      component: detail.template.component,
      theme: detail.template.theme,
    },
    content: detail.draftContent,
  }
}

export type { ValidatedInvitationContent }
