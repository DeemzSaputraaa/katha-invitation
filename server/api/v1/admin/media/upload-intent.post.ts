import { defineEventHandler, readBody, setResponseStatus } from 'h3'
import { z } from 'zod'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { requireAuthenticatedActor } from '../../../../utils/auth-context'
import { createMediaUploadIntent } from '../../../../services/admin/media-service'

const bodySchema = z
  .object({
    mimeType: z.string().trim().min(1, 'Tipe file wajib diisi.').max(150),
    sizeBytes: z.number().int().positive().max(1024 * 1024 * 1024).optional(),
    originalName: z.string().trim().max(255).optional().default('media'),
    invitationId: z.uuid('ID undangan tidak valid.').nullish(),
  })
  .strict()

/**
 * POST /api/v1/admin/media/upload-intent
 *
 * Langkah 1 upload media. Membuat metadata `pending` dan mengembalikan target
 * upload:
 * - production (R2): presigned PUT, browser mengunggah langsung ke R2;
 * - development (filesystem): `server-proxy`, browser mengirim file ke
 *   `/api/v1/admin/media` (multipart).
 *
 * Metadata belum boleh dipakai di konten undangan sampai `commit` berhasil.
 */
export default defineEventHandler(async (event) => {
  const actor = requireAuthenticatedActor(event)
  const parsed = bodySchema.safeParse(await readBody(event))

  if (!parsed.success) {
    throw createApiError(400, 'VALIDATION_ERROR', 'Permintaan upload tidak valid.', {
      fields: parsed.error.issues.map(issue => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    })
  }

  const intent = await createMediaUploadIntent({
    actor,
    mimeType: parsed.data.mimeType,
    sizeBytes: parsed.data.sizeBytes,
    originalName: parsed.data.originalName,
    invitationId: parsed.data.invitationId ?? null,
    event,
  })

  setResponseStatus(event, 201)
  return okResponse(intent)
})
