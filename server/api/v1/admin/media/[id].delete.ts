import { defineEventHandler, getRouterParam } from 'h3'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { requireAuthenticatedActor } from '../../../../utils/auth-context'
import { deleteMedia } from '../../../../services/admin/media-service'

/**
 * DELETE /api/v1/admin/media/:id
 *
 * Menghapus tepat satu aset: objek storage dihapus berdasarkan key yang
 * tersimpan di database, lalu metadata di-soft-delete. Tidak ada operasi
 * berbasis prefix sehingga media lain tidak mungkin ikut terhapus.
 */
export default defineEventHandler(async (event) => {
  const actor = requireAuthenticatedActor(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createApiError(400, 'INVALID_ID', 'ID media tidak valid.')
  }

  await deleteMedia(id, actor, event)
  return okResponse({ deleted: true })
})
