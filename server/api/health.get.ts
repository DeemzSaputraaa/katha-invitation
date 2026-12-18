import { checkDatabaseHealth } from '../utils/db'
import { okResponse } from '../utils/api-response'

/**
 * GET /api/health
 * Endpoint kesehatan server & konektivitas database.
 * Tidak mengekspos informasi sensitif (connection string, stack trace, atau versi DB internal).
 */
export default defineEventHandler(async (event) => {
  const dbHealth = await checkDatabaseHealth()

  if (dbHealth.status === 'unreachable') {
    setResponseStatus(event, 503)
  }

  return okResponse({
    service: 'katha-api',
    status: dbHealth.status === 'unreachable' ? 'degraded' : 'ok',
    timestamp: new Date().toISOString(),
    database: dbHealth,
  })
})
