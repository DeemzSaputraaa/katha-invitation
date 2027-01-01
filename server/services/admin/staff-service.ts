import { and, asc, eq, isNull, sql } from 'drizzle-orm'
import type { UserRecord, UserRole } from '../../database/schema'
import { invitations, users } from '../../database/schema'
import { createApiError } from '../../utils/api-response'
import type { CreateStaffBody, UpdateStaffBody } from '../../utils/admin/staff-validation'
import { hashPassword } from '../../utils/auth/password'
import { isUniqueViolation } from '../../utils/db-errors'
import { getDb } from '../../utils/db'
import { revokeAllSessionsForUser } from '../auth/session-service'
import type { AuditActorContext } from './audit-service'
import { writeAuditLog } from './audit-service'

export interface StaffDto {
  id: string
  name: string
  email: string
  role: UserRole
  isActive: boolean
  invitationCount: number
  lastLoginAt: string | null
  createdAt: string
}

// Password hash tidak pernah masuk DTO.
function toDto(user: UserRecord, invitationCount = 0): StaffDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    invitationCount,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
  }
}

export async function listStaff(): Promise<StaffDto[]> {
  const db = getDb()
  const [rows, counts] = await Promise.all([
    db.select().from(users).where(isNull(users.deletedAt)).orderBy(asc(users.createdAt)),
    db
      .select({ userId: invitations.userId, total: sql<number>`count(*)::int` })
      .from(invitations)
      .where(isNull(invitations.deletedAt))
      .groupBy(invitations.userId),
  ])
  const countByUser = new Map(counts.map(row => [row.userId, Number(row.total)]))

  return rows.map(user => toDto(user, countByUser.get(user.id) ?? 0))
}

export async function createStaff(input: CreateStaffBody, audit: AuditActorContext): Promise<StaffDto> {
  const db = getDb()
  const passwordHash = await hashPassword(input.password)
  let created: UserRecord | undefined

  try {
    ;[created] = await db
      .insert(users)
      .values({
        name: input.name,
        email: input.email,
        passwordHash,
        role: input.role,
        isActive: true,
        // Akun dibuat langsung oleh super_admin, jadi tidak perlu verifikasi email.
        emailVerifiedAt: new Date(),
      })
      .returning()
  }
  catch (error) {
    if (isUniqueViolation(error)) {
      throw createApiError(409, 'STAFF_EMAIL_EXISTS', 'Email sudah dipakai akun lain.')
    }

    throw error
  }

  if (!created) {
    throw createApiError(500, 'STAFF_CREATE_FAILED', 'Gagal membuat akun.')
  }

  await writeAuditLog(db, {
    ...audit,
    action: 'staff.create',
    targetType: 'user',
    targetId: created.id,
    metadata: { email: created.email, role: created.role },
  })

  return toDto(created)
}

/**
 * Akun sendiri tidak boleh diturunkan, dinonaktifkan, atau dihapus. Dengan
 * begitu selalu tersisa minimal satu super_admin aktif (pelakunya).
 */
function assertNotSelf(id: string, audit: AuditActorContext, message: string): void {
  if (id === audit.actorUserId) {
    throw createApiError(409, 'STAFF_SELF_ACTION', message)
  }
}

async function getStaffOrThrow(id: string): Promise<UserRecord> {
  const [user] = await getDb()
    .select()
    .from(users)
    .where(and(eq(users.id, id), isNull(users.deletedAt)))
    .limit(1)

  if (!user) {
    throw createApiError(404, 'STAFF_NOT_FOUND', 'Akun tidak ditemukan.')
  }

  return user
}

export async function updateStaff(
  id: string,
  input: UpdateStaffBody,
  audit: AuditActorContext,
): Promise<StaffDto> {
  if (input.role !== undefined || input.isActive !== undefined || input.password !== undefined) {
    assertNotSelf(id, audit, 'Peran, status, dan password akun sendiri tidak dapat diubah di sini.')
  }

  const existing = await getStaffOrThrow(id)
  const db = getDb()

  const [updated] = await db
    .update(users)
    .set({
      name: input.name ?? existing.name,
      role: input.role ?? existing.role,
      isActive: input.isActive ?? existing.isActive,
      ...(input.password ? { passwordHash: await hashPassword(input.password) } : {}),
    })
    .where(and(eq(users.id, id), isNull(users.deletedAt)))
    .returning()

  if (!updated) {
    throw createApiError(404, 'STAFF_NOT_FOUND', 'Akun tidak ditemukan.')
  }

  // Ganti password atau penonaktifan harus langsung mengeluarkan akun tersebut.
  if (input.password || input.isActive === false) {
    await revokeAllSessionsForUser(id, input.password ? 'password_changed' : 'user_inactive')
  }

  const target = { targetType: 'user', targetId: id }

  if (updated.role !== existing.role) {
    await writeAuditLog(db, {
      ...audit,
      ...target,
      action: 'staff.role_change',
      metadata: { email: updated.email, from: existing.role, to: updated.role },
    })
  }

  if (updated.isActive !== existing.isActive) {
    await writeAuditLog(db, {
      ...audit,
      ...target,
      action: 'staff.status_change',
      metadata: { email: updated.email, isActive: updated.isActive },
    })
  }

  if (input.password) {
    await writeAuditLog(db, {
      ...audit,
      ...target,
      action: 'auth.password_reset_completed',
      metadata: { email: updated.email, by: 'super_admin' },
    })
  }

  return toDto(updated)
}

/** Soft delete: email bisa dipakai lagi dan undangannya tetap tersimpan. */
export async function deleteStaff(id: string, audit: AuditActorContext): Promise<void> {
  assertNotSelf(id, audit, 'Akun sendiri tidak dapat dihapus.')

  const existing = await getStaffOrThrow(id)
  const db = getDb()

  await db
    .update(users)
    .set({ deletedAt: new Date(), isActive: false })
    .where(and(eq(users.id, id), isNull(users.deletedAt)))

  await revokeAllSessionsForUser(id, 'user_deleted')

  await writeAuditLog(db, {
    ...audit,
    action: 'staff.delete',
    targetType: 'user',
    targetId: id,
    metadata: { email: existing.email, role: existing.role },
  })
}
