import { defineEventHandler, readBody } from 'h3'
import { z } from 'zod'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { requireSuperAdmin } from '../../../../utils/auth-context'
import { cleanupOrphanMediaUploads } from '../../../../services/admin/orphan-cleanup-service'
import { writeAuditLog } from '../../../../services/admin/audit-service'
import { getClientIp, getUserAgent } from '../../../../utils/auth/request'
import { getDb } from '../../../../utils/db'

const bodySchema = z
  .object({
    // Default aman: dry run. Penghapusan harus diminta eksplisit.
    dryRun: z.boolean().optional().default(true),
    failedOlderThanHours: z.number().int().min(1).max(720).optional(),
    limit: z.number().int().min(1).max(500).optional(),
  })
  .strict()

/**
 * POST /api/v1/admin/media/cleanup-orphans
 *
 * Membersihkan upload yang tidak pernah selesai (pending kedaluwarsa) dan
 * baris `failed` yang sudah lama. Default `dryRun: true` sehingga pemanggilan
 * pertama hanya melaporkan kandidat tanpa menghapus apa pun.
 *
 * Hanya super_admin, karena operasi ini menghapus objek storage.
 */
export default defineEventHandler(async (event) => {
  const actor = requireSuperAdmin(event)
  const parsed = bodySchema.safeParse((await readBody(event)) ?? {})

  if (!parsed.success) {
    throw createApiError(400, 'VALIDATION_ERROR', 'Permintaan pembersihan tidak valid.', {
      fields: parsed.error.issues.map(issue => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    })
  }

  const result = await cleanupOrphanMediaUploads({
    dryRun: parsed.data.dryRun,
    failedOlderThanHours: parsed.data.failedOlderThanHours,
    limit: parsed.data.limit,
    event,
  })

  if (!result.dryRun) {
    await writeAuditLog(getDb(), {
      actorUserId: actor.userId,
      actorRole: actor.role,
      action: 'platform.config_change',
      targetType: 'media_orphan_cleanup',
      targetId: null,
      metadata: {
        deleted: result.deleted,
        failed: result.failed.length,
        scanned: result.scanned,
      },
      ipAddress: getClientIp(event),
      userAgent: getUserAgent(event),
    })
  }

  return okResponse(result)
})
