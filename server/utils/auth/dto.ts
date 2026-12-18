import type { UserRecord, UserRole } from '../../database/schema'

/**
 * DTO user yang aman untuk response API.
 * Tidak pernah memuat passwordHash, token session, CSRF hash, atau data internal lain.
 */
export interface PublicUserDto {
  id: string
  name: string
  email: string
  phone: string | null
  role: UserRole
  isActive: boolean
  emailVerified: boolean
  emailVerifiedAt: string | null
  lastLoginAt: string | null
  createdAt: string
}

export function toPublicUserDto(user: UserRecord): PublicUserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    emailVerified: user.emailVerifiedAt !== null,
    emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
  }
}
