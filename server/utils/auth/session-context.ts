import type { H3Event } from 'h3'
import type { SessionRecord, UserRecord } from '../../database/schema'
import { rotateCsrfToken, validateSession } from '../../services/auth/session-service'
import { setActor, type AuthenticatedActor } from '../auth-context'
import { setCsrfCookie, clearAuthCookies, readCsrfCookie, readSessionToken } from './cookies'
import { hashToken, safeTokenEqual } from './tokens'

export interface AuthenticatedRequestContext {
  session: SessionRecord
  user: UserRecord
  actor: AuthenticatedActor
}

interface AuthContextState {
  resolved: boolean
  auth: AuthenticatedRequestContext | null
}

const AUTH_CONTEXT_KEY = 'kathaAuth'

function getState(event: H3Event): AuthContextState {
  const context = event.context as Record<string, unknown>
  const existing = context[AUTH_CONTEXT_KEY] as AuthContextState | undefined

  if (existing) {
    return existing
  }

  const state: AuthContextState = { resolved: false, auth: null }
  context[AUTH_CONTEXT_KEY] = state
  return state
}

/**
 * Memuat session dari cookie (jika ada) dan menempelkan aktor ke event context.
 * Hasil di-cache per request agar middleware dan handler tidak query dua kali.
 */
export async function resolveEventSession(
  event: H3Event,
  options: { touch?: boolean } = {},
): Promise<AuthenticatedRequestContext | null> {
  const state = getState(event)

  if (state.resolved) {
    return state.auth
  }

  state.resolved = true

  const rawToken = readSessionToken(event)

  if (!rawToken) {
    return null
  }

  const valid = await validateSession(rawToken, { touch: options.touch })

  if (!valid) {
    clearAuthCookies(event)
    return null
  }

  const actor: AuthenticatedActor = {
    userId: valid.user.id,
    sessionId: valid.session.id,
    role: valid.user.role,
    email: valid.user.email,
    name: valid.user.name,
    emailVerified: valid.user.emailVerifiedAt !== null,
  }

  setActor(event, actor)
  state.auth = {
    session: valid.session,
    user: valid.user,
    actor,
  }

  return state.auth
}

/**
 * Mengembalikan token CSRF yang valid untuk response. Jika cookie CSRF hilang
 * atau tidak cocok dengan hash session, token dirotasi dan cookie diperbarui.
 */
export async function ensureCsrfTokenForSession(
  event: H3Event,
  auth: AuthenticatedRequestContext,
): Promise<string> {
  const cookieToken = readCsrfCookie(event)

  if (cookieToken && safeTokenEqual(hashToken(cookieToken), auth.session.csrfTokenHash)) {
    return cookieToken
  }

  const csrfToken = await rotateCsrfToken(auth.session.id)
  auth.session.csrfTokenHash = hashToken(csrfToken)
  setCsrfCookie(event, csrfToken, auth.session.expiresAt)
  return csrfToken
}
