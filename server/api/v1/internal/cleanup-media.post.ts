import { defineEventHandler, getRequestHeader } from 'h3'
import { createApiError, okResponse } from '../../../utils/api-response'
import { isValidCronAuthorization } from '../../../utils/cron-auth'
import { cleanupOrphanMediaUploads } from '../../../services/admin/orphan-cleanup-service'

/**
 * POST /api/v1/internal/cleanup-media
 *
 * Dipanggil harian oleh `.github/workflows/cleanup-media.yml`, karena
 * Cloudflare Pages tidak punya cron trigger. Hanya menghapus upload yang tidak
 * pernah selesai; file yang sudah tersimpan tidak disentuh.
 */
export default defineEventHandler(async (event) => {
  const secret = String(useRuntimeConfig(event).cronSecret ?? '')

  if (!isValidCronAuthorization(getRequestHeader(event, 'authorization'), secret)) {
    throw createApiError(401, 'UNAUTHORIZED', 'Autentikasi job tidak valid.')
  }

  const { scanned, deleted, failed, truncated } = await cleanupOrphanMediaUploads({ dryRun: false, event })
  return okResponse({ scanned, deleted, failed: failed.length, truncated })
})
