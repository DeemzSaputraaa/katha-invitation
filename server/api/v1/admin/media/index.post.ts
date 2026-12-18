import {
  defineEventHandler,
  getRequestHeader,
  readMultipartFormData,
  setResponseStatus,
} from 'h3'
import { createApiError, okResponse } from '../../../../utils/api-response'
import { requireAuthenticatedActor } from '../../../../utils/auth-context'
import { commitMediaUpload, uploadMediaDirect } from '../../../../services/admin/media-service'
import { MEDIA_RULES, resolveMediaKind } from '../../../../utils/admin/validation'

/** Batas kasar body multipart; validasi ukuran detail dilakukan per jenis file. */
const MAX_MULTIPART_BYTES = MEDIA_RULES.video.maxBytes + 1024 * 1024

/**
 * POST /api/v1/admin/media
 *
 * Upload langsung lewat server (multipart). Dipakai driver filesystem (dev) dan
 * sebagai fallback saat presigned URL belum dikonfigurasi. Validasi sama
 * ketatnya dengan jalur presigned: MIME allowlist + magic bytes + ukuran.
 *
 * Bila field `assetId` dikirim, endpoint ini bertindak sebagai langkah commit
 * untuk upload yang sudah dilakukan browser (mis. retry setelah presigned PUT).
 */
export default defineEventHandler(async (event) => {
  const actor = requireAuthenticatedActor(event)
  const contentLength = Number(getRequestHeader(event, 'content-length') ?? 0)

  if (Number.isFinite(contentLength) && contentLength > MAX_MULTIPART_BYTES) {
    throw createApiError(413, 'MEDIA_TOO_LARGE', 'Ukuran upload melebihi batas server.')
  }

  const parts = await readMultipartFormData(event)
  const assetIdPart = parts?.find(part => part.name === 'assetId')
  const assetId = assetIdPart?.data?.toString('utf8').trim()

  if (assetId) {
    const asset = await commitMediaUpload({ actor, assetId, event })
    return okResponse(asset)
  }

  const filePart = parts?.find(part => part.name === 'file' && part.data && part.filename)
  const invitationPart = parts?.find(part => part.name === 'invitationId')
  const invitationId = invitationPart?.data?.toString('utf8').trim() || null

  if (!filePart || !filePart.data) {
    throw createApiError(400, 'MEDIA_FILE_REQUIRED', 'File media wajib diunggah pada field "file".')
  }

  const mimeType = (filePart.type ?? '').trim().toLowerCase()

  if (!mimeType || !resolveMediaKind(mimeType)) {
    throw createApiError(
      400,
      'MEDIA_TYPE_UNSUPPORTED',
      'Format file tidak didukung. Gunakan gambar, video, atau audio yang diizinkan.',
    )
  }

  const asset = await uploadMediaDirect({
    actor,
    buffer: filePart.data,
    mimeType,
    originalName: filePart.filename ?? 'media',
    invitationId,
    event,
  })

  setResponseStatus(event, 201)
  return okResponse(asset)
})
