import { and, eq, isNull } from 'drizzle-orm'
import { invitations } from '../../database/schema'
import { createApiError } from '../api-response'
import type { AuthenticatedActor } from '../auth-context'
import { getDb } from '../db'

/** Identitas minimum untuk menentukan data mana yang boleh disentuh. */
export type ActorScope = Pick<AuthenticatedActor, 'userId' | 'role'>

/**
 * Filter kepemilikan undangan: `super_admin` melihat semuanya, `admin` hanya
 * undangan miliknya. `undefined` diabaikan oleh `and()` milik Drizzle.
 */
export function ownedByActor(actor: ActorScope) {
  return actor.role === 'super_admin' ? undefined : eq(invitations.userId, actor.userId)
}

/**
 * Menolak akses ke undangan milik admin lain. Sengaja 404 (bukan 403) supaya
 * keberadaan undangan orang lain tidak ikut terbocorkan.
 */
export async function assertInvitationOwnership(actor: ActorScope, invitationId: string): Promise<void> {
  const [row] = await getDb()
    .select({ id: invitations.id })
    .from(invitations)
    .where(and(
      eq(invitations.id, invitationId),
      isNull(invitations.deletedAt),
      ownedByActor(actor),
    ))
    .limit(1)

  if (!row) {
    throw createApiError(404, 'INVITATION_NOT_FOUND', 'Undangan tidak ditemukan.')
  }
}
