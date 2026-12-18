import { defineEventHandler } from 'h3'
import { assertSessionCsrf, assertTrustedOrigin, isSafeMethod } from '../utils/auth/csrf'
import { resolveEventSession } from '../utils/auth/session-context'

/**
 * Authentication + CSRF middleware untuk seluruh API.
 *
 * - Request aman (GET/HEAD/OPTIONS): session opsional divalidasi dan aktor ditempel.
 * - Request mutasi: Origin/Referer wajib valid. Jika ada session cookie yang
 *   valid, token CSRF per-session juga wajib cocok (default deny).
 *
 * Endpoint yang membutuhkan login tetap harus memanggil guard di auth-context.
 */
export default defineEventHandler(async (event) => {
  if (event.path !== '/api' && !event.path.startsWith('/api/')) {
    return
  }

  if (isSafeMethod(event.method)) {
    await resolveEventSession(event)
    return
  }

  assertTrustedOrigin(event)

  const auth = await resolveEventSession(event)

  if (auth) {
    assertSessionCsrf(event, auth.session)
  }
})
