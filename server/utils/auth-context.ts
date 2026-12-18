import type { H3Event } from 'h3'
import type { UserRole } from '../database/schema'
import { createApiError } from './api-response'

/**
 * Kontrak aktor terautentikasi. Nilai role dan status verifikasi selalu berasal
 * dari database, bukan dari cookie/client.
 */
export interface AuthenticatedActor {
  userId: string
  sessionId: string
  role: UserRole
  email: string
  name: string
  emailVerified: boolean
}

export function setActor(event: H3Event, actor: AuthenticatedActor): void {
  event.context.actor = actor
}

export function getActorFromEvent(event: H3Event): AuthenticatedActor | null {
  const actor = event.context.actor as AuthenticatedActor | undefined
  return actor ?? null
}

/** Default deny: seluruh endpoint terlindungi wajib memanggil guard ini. */
export function requireAuthenticatedActor(event: H3Event): AuthenticatedActor {
  const actor = getActorFromEvent(event)

  if (!actor) {
    throw createApiError(401, 'UNAUTHORIZED', 'Autentikasi diperlukan untuk mengakses resource ini.')
  }

  return actor
}

/** Alias eksplisit untuk guard autentikasi dasar. */
export const requireAuth = requireAuthenticatedActor

/** Memastikan request memiliki aktor dengan salah satu role yang diizinkan. */
export function requireActorRole(event: H3Event, allowedRoles: readonly UserRole[]): AuthenticatedActor {
  const actor = requireAuthenticatedActor(event)

  if (!allowedRoles.includes(actor.role)) {
    throw createApiError(403, 'FORBIDDEN', 'Anda tidak memiliki izin untuk mengakses resource ini.')
  }

  return actor
}

/** Menolak akun yang belum memenuhi persyaratan verifikasi email. */
export function requireVerifiedActor(event: H3Event): AuthenticatedActor {
  const actor = requireAuthenticatedActor(event)

  if (!actor.emailVerified) {
    throw createApiError(
      403,
      'EMAIL_VERIFICATION_REQUIRED',
      'Akun harus diverifikasi sebelum mengakses fitur ini.',
    )
  }

  return actor
}

/**
 * Guard area admin: `admin` dan `super_admin`.
 *
 * Nama eksplisit dipakai agar tidak ambigu dengan role `admin`; `super_admin`
 * adalah superset `admin` untuk seluruh operasi operasional.
 */
export function requireStaffAccess(event: H3Event): AuthenticatedActor {
  return requireActorRole(event, ['admin', 'super_admin'])
}

/** Guard khusus tindakan sensitif yang hanya boleh dilakukan `super_admin`. */
export function requireSuperAdmin(event: H3Event): AuthenticatedActor {
  return requireActorRole(event, ['super_admin'])
}
