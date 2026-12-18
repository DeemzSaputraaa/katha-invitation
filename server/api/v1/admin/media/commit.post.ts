import { defineEventHandler, readBody } from 'h3'
import { z } from 'zod'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { requireAuthenticatedActor } from '../../../../utils/auth-context'
import { commitMediaUpload } from '../../../../services/admin/media-service'

const bodySchema = z
  .object({
    assetId: z.uuid('ID media tidak valid.'),
  })
  .strict()

/**
 * POST /api/v1/admin/media/commit
 *
 * Langkah 2 upload: server memeriksa objek nyata di storage (ada, ukuran,
 * magic bytes) lalu menandai metadata `committed`. Tanpa langkah ini file yang
 * diunggah tidak pernah muncul di media library maupun konten undangan.
 */
export default defineEventHandler(async (event) => {
  const actor = requireAuthenticatedActor(event)
  const parsed = bodySchema.safeParse(await readBody(event))

  if (!parsed.success) {
    throw createApiError(400, 'VALIDATION_ERROR', 'Permintaan commit tidak valid.', {
      fields: parsed.error.issues.map(issue => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    })
  }

  const asset = await commitMediaUpload({
    actor,
    assetId: parsed.data.assetId,
    event,
  })

  return okResponse(asset)
})
