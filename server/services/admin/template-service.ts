import { asc, count, eq, sql } from 'drizzle-orm'
import { templates as catalogTemplates } from '../../../app/data/templates'
import type { TemplateRecord } from '../../database/schema'
import { invitations, orders, templates } from '../../database/schema'
import { createApiError } from '../../utils/api-response'
import type { CreateTemplateBody, UpdateTemplateBody } from '../../utils/admin/validation'
import { isSupportedTemplateComponent } from '../../utils/admin/template-components'
import { normalizeTemplateDemoPhotos, type NormalizedTemplateDemoPhotos } from '../../utils/template-demo-photos'
import { isForeignKeyViolation, isUniqueViolation } from '../../utils/db-errors'
import { getDb } from '../../utils/db'

export interface AdminTemplateDto {
  id: string
  slug: string
  component: string
  name: string
  category: string
  description: string
  previewImage: string
  demoPhotos: NormalizedTemplateDemoPhotos
  defaultThemeConfig: Record<string, unknown>
  isActive: boolean
  sortOrder: number
  invitationCount: number
  createdAt: string
  updatedAt: string
}

export interface AdminTemplateListResult {
  items: AdminTemplateDto[]
}

function toDto(template: TemplateRecord, invitationCount: number): AdminTemplateDto {
  return {
    id: template.id,
    slug: template.slug,
    component: template.component,
    name: template.name,
    category: template.category,
    description: template.description,
    previewImage: template.previewImage,
    demoPhotos: normalizeTemplateDemoPhotos(template.demoPhotos),
    defaultThemeConfig: template.defaultThemeConfig,
    isActive: template.isActive,
    sortOrder: template.sortOrder,
    invitationCount,
    createdAt: template.createdAt.toISOString(),
    updatedAt: template.updatedAt.toISOString(),
  }
}

export async function listTemplates(): Promise<AdminTemplateListResult> {
  const db = getDb()
  const rows = await db.select().from(templates).orderBy(asc(templates.sortOrder), asc(templates.name))
  const counts = await db
    .select({ templateId: invitations.templateId, total: count() })
    .from(invitations)
    .where(sql`${invitations.deletedAt} is null`)
    .groupBy(invitations.templateId)

  const countMap = new Map(counts.map(row => [row.templateId, Number(row.total)]))

  return {
    items: rows.map(row => toDto(row, countMap.get(row.id) ?? 0)),
  }
}

export async function getTemplateById(id: string): Promise<TemplateRecord> {
  const [template] = await getDb().select().from(templates).where(eq(templates.id, id)).limit(1)

  if (!template) {
    throw createApiError(404, 'TEMPLATE_NOT_FOUND', 'Template tidak ditemukan.')
  }

  return template
}

function assertComponent(component: string): void {
  if (!isSupportedTemplateComponent(component)) {
    throw createApiError(
      400,
      'UNSUPPORTED_TEMPLATE_COMPONENT',
      'Komponen desain template tidak tersedia.',
      { component },
    )
  }
}

export async function createTemplate(input: CreateTemplateBody): Promise<AdminTemplateDto> {
  assertComponent(input.component)
  const db = getDb()

  try {
    const [template] = await db
      .insert(templates)
      .values({
        slug: input.slug,
        component: input.component,
        name: input.name,
        category: input.category,
        description: input.description,
        previewImage: input.previewImage,
        demoPhotos: normalizeTemplateDemoPhotos(input.demoPhotos),
        defaultThemeConfig: input.defaultThemeConfig ?? {},
        isActive: input.isActive ?? true,
        sortOrder: input.sortOrder ?? 0,
      })
      .returning()

    if (!template) {
      throw new Error('Gagal membuat template.')
    }

    return toDto(template, 0)
  }
  catch (error) {
    if (isUniqueViolation(error)) {
      throw createApiError(409, 'TEMPLATE_SLUG_EXISTS', 'Slug template sudah digunakan.')
    }

    throw error
  }
}

export async function updateTemplate(id: string, input: UpdateTemplateBody): Promise<AdminTemplateDto> {
  const existing = await getTemplateById(id)

  if (input.component !== undefined) {
    assertComponent(input.component)
  }

  const patch: Partial<TemplateRecord> = {}

  if (input.slug !== undefined) patch.slug = input.slug
  if (input.component !== undefined) patch.component = input.component
  if (input.name !== undefined) patch.name = input.name
  if (input.category !== undefined) patch.category = input.category
  if (input.description !== undefined) patch.description = input.description
  if (input.previewImage !== undefined) patch.previewImage = input.previewImage
  if (input.demoPhotos !== undefined) patch.demoPhotos = normalizeTemplateDemoPhotos(input.demoPhotos)
  if (input.defaultThemeConfig !== undefined) patch.defaultThemeConfig = input.defaultThemeConfig
  if (input.isActive !== undefined) patch.isActive = input.isActive
  if (input.sortOrder !== undefined) patch.sortOrder = input.sortOrder

  if (Object.keys(patch).length === 0) {
    return toDto(existing, await countInvitationsForTemplate(id))
  }

  try {
    const [updated] = await getDb()
      .update(templates)
      .set(patch)
      .where(eq(templates.id, id))
      .returning()

    if (!updated) {
      throw createApiError(404, 'TEMPLATE_NOT_FOUND', 'Template tidak ditemukan.')
    }

    return toDto(updated, await countInvitationsForTemplate(id))
  }
  catch (error) {
    if (isUniqueViolation(error)) {
      throw createApiError(409, 'TEMPLATE_SLUG_EXISTS', 'Slug template sudah digunakan.')
    }

    throw error
  }
}

async function countInvitationsForTemplate(id: string): Promise<number> {
  const [row] = await getDb()
    .select({ total: count() })
    .from(invitations)
    .where(sql`${invitations.templateId} = ${id} and ${invitations.deletedAt} is null`)

  return Number(row?.total ?? 0)
}

export async function deleteTemplate(id: string): Promise<void> {
  await getTemplateById(id)
  const invitationCount = await countInvitationsForTemplate(id)

  if (invitationCount > 0) {
    throw createApiError(
      409,
      'TEMPLATE_IN_USE',
      'Template masih dipakai oleh undangan. Nonaktifkan template atau pindahkan undangan terlebih dahulu.',
      { invitationCount },
    )
  }

  // Undangan yang sudah dihapus (soft delete) dan order lama tetap memegang
  // foreign key ke template. Tanpa pemeriksaan ini, DELETE akan gagal di
  // database dan pengguna hanya melihat error 500.
  const references = await countTemplateReferences(id)

  if (references > 0) {
    throw createApiError(
      409,
      'TEMPLATE_IN_USE',
      'Template masih direferensikan riwayat undangan atau order. Nonaktifkan template saja agar tidak bisa dipakai undangan baru.',
      { references },
    )
  }

  try {
    await getDb().delete(templates).where(eq(templates.id, id))
  }
  catch (error) {
    if (isForeignKeyViolation(error)) {
      throw createApiError(
        409,
        'TEMPLATE_IN_USE',
        'Template masih direferensikan data lain. Nonaktifkan template saja agar tidak bisa dipakai undangan baru.',
      )
    }

    throw error
  }
}

/**
 * Jumlah baris yang masih menunjuk ke template, termasuk undangan yang sudah
 * di-soft-delete dan order. Dipakai hanya sebagai penjaga sebelum DELETE.
 */
async function countTemplateReferences(id: string): Promise<number> {
  const db = getDb()
  const [invitationRow] = await db
    .select({ total: count() })
    .from(invitations)
    .where(eq(invitations.templateId, id))
  const [orderRow] = await db
    .select({ total: count() })
    .from(orders)
    .where(eq(orders.templateId, id))

  return Number(invitationRow?.total ?? 0) + Number(orderRow?.total ?? 0)
}

export interface SyncCatalogTemplatesResult {
  added: number
  total: number
}

/**
 * Menyinkronkan template dari katalog frontend (`app/data/templates.ts`) ke tabel `templates`.
 * Hanya menambahkan slug yang belum ada agar konfigurasi admin yang sudah diubah tidak tertimpa.
 */
export async function syncCatalogTemplates(): Promise<SyncCatalogTemplatesResult> {
  const db = getDb()
  const syncable = catalogTemplates.filter(item => !item.portfolioOnly && isSupportedTemplateComponent(item.component))
  let added = 0

  for (const [index, item] of syncable.entries()) {
    const inserted = await db
      .insert(templates)
      .values({
        slug: item.slug,
        component: item.component,
        name: item.name,
        category: item.category,
        description: item.description,
        previewImage: item.previewImage,
        demoPhotos: {},
        defaultThemeConfig: {},
        isActive: true,
        sortOrder: (index + 1) * 10,
      })
      .onConflictDoNothing({ target: templates.slug })
      .returning({ id: templates.id })

    if (inserted.length > 0) {
      added += 1
    }
  }

  return { added, total: syncable.length }
}
