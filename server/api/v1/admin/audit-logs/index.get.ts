import { defineEventHandler, getQuery } from 'h3'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { requireSuperAdmin } from '../../../../utils/auth-context'
import {
  auditLogQuerySchema,
  parseAuditDate,
} from '../../../../utils/admin/audit-validation'
import { listAuditLogs } from '../../../../services/admin/audit-query-service'

/**
 * GET /api/v1/admin/audit-logs
 * Hanya super_admin. Pagination dan filter diproses di server.
 */
export default defineEventHandler(async (event) => {
  requireSuperAdmin(event)

  const parsed = auditLogQuerySchema.safeParse(getQuery(event))

  if (!parsed.success) {
    throw createApiError(
      400,
      'VALIDATION_ERROR',
      'Parameter audit log tidak valid.',
      {
        fields: parsed.error.issues.map(issue => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    )
  }

  const { page, pageSize, actor, action, targetType, from, to } = parsed.data
  const fromDate = parseAuditDate(from, false)
  const toDate = parseAuditDate(to, true)

  if (fromDate && toDate && fromDate.getTime() > toDate.getTime()) {
    throw createApiError(400, 'INVALID_DATE_RANGE', 'Rentang tanggal tidak valid.')
  }

  const result = await listAuditLogs({
    page,
    pageSize,
    actor,
    action,
    targetType,
    from: fromDate,
    to: toDate,
  })

  return okResponse({
    items: result.items,
    pagination: {
      page: result.page,
      pageSize: result.pageSize,
      total: result.total,
      totalPages: result.totalPages,
    },
  })
})
