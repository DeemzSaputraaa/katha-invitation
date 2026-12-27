import { defineEventHandler, getRouterParam, setResponseHeader } from 'h3'
import { createApiError, okResponse } from '../../../../../utils/api-response'
import { getTemplateDemoBySlug } from '../../../../../services/public/template-service'

/** GET /api/v1/public/templates/:slug/demo — override foto demo yang diatur admin. */
export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')

  if (!slug) {
    throw createApiError(400, 'INVALID_SLUG', 'Slug template tidak valid.')
  }

  const demo = await getTemplateDemoBySlug(slug)

  if (!demo) {
    throw createApiError(404, 'TEMPLATE_NOT_FOUND', 'Template tidak ditemukan.')
  }

  // Perubahan dari admin harus langsung terlihat saat halaman demo dimuat ulang.
  setResponseHeader(event, 'cache-control', 'no-store')

  return okResponse(demo)
})
