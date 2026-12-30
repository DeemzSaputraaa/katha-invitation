import {
  defineEventHandler,
  getRequestHeader,
  getRouterParam,
  sendStream,
  setResponseHeader,
  setResponseStatus,
} from 'h3'
import { findPublicMediaAsset } from '../../../services/admin/media-service'
import { isSafeStorageKey, mimeForExtension } from '../../../utils/media/storage-keys'
import { getMediaStoreForDriver } from '../../../utils/media/store'

/**
 * GET /api/v1/media/:key — penyajian file publik dari media storage.
 *
 * URL ini adalah kontrak lama yang sudah dipakai di konten undangan, sehingga
 * tetap dipertahankan. Endpoint tidak memerlukan autentikasi (undangan publik),
 * tetapi hanya key UUID hasil server yang diterima.
 *
 * Driver mengikuti metadata aset: media lama di filesystem tetap terbaca
 * setelah produksi pindah ke R2, dan sebaliknya.
 */
export default defineEventHandler(async (event) => {
  const rawKey = getRouterParam(event, 'key')

  if (!rawKey) {
    setResponseStatus(event, 404)
    return { ok: false }
  }

  const storageKey = decodeURIComponent(rawKey).replace(/\\/g, '/')

  if (!isSafeStorageKey(storageKey)) {
    setResponseStatus(event, 404)
    return { ok: false }
  }

  const asset = await findPublicMediaAsset(storageKey)
  let store = getMediaStoreForDriver(asset?.storageDriver ?? null, event)
  let file = await store.readObject(storageKey)

  // Aset lama yang tercatat `filesystem` (diunggah saat development) tidak
  // punya file di disk Worker production. Setelah objeknya dipindahkan ke R2,
  // baca lewat R2 agar URL lama tetap hidup walau metadata belum diperbarui.
  if (!file && store.driver === 'filesystem') {
    store = getMediaStoreForDriver('r2', event)
    file = await store.readObject(storageKey)
  }

  if (!file) {
    setResponseStatus(event, 404)
    return { ok: false }
  }

  const extension = storageKey.split('.').pop() ?? ''
  const mimeType = asset?.mimeType
    || file.contentType
    || mimeForExtension(extension)
    || 'application/octet-stream'

  setResponseHeader(event, 'content-type', mimeType)
  setResponseHeader(event, 'content-length', file.sizeBytes)
  setResponseHeader(event, 'cache-control', 'public, max-age=31536000, immutable')
  setResponseHeader(event, 'x-content-type-options', 'nosniff')
  // Media adalah objek immutable; ETag dari ukuran+key cukup untuk cache browser.
  setResponseHeader(event, 'etag', `"${storageKey.replace(/[^\w.-]/g, '-')}-${file.sizeBytes}"`)

  // Dukung range request sederhana untuk video/audio agar seek berfungsi.
  const rangeHeader = getRequestHeader(event, 'range')

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim())

    if (match) {
      const startRaw = match[1] ?? ''
      const endRaw = match[2] ?? ''
      const total = file.sizeBytes

      let start = startRaw ? Number(startRaw) : 0
      let end = endRaw ? Number(endRaw) : total - 1

      if (!startRaw && endRaw) {
        // Suffix range: bytes=-N (N byte terakhir).
        start = Math.max(0, total - Number(endRaw))
        end = total - 1
      }

      if (Number.isFinite(start) && Number.isFinite(end) && start <= end && start < total) {
        end = Math.min(end, total - 1)
        const ranged = await store.readObject(storageKey, { offset: start, length: end - start + 1 })

        if (ranged) {
          setResponseStatus(event, 206)
          setResponseHeader(event, 'content-range', `bytes ${start}-${end}/${total}`)
          setResponseHeader(event, 'content-length', end - start + 1)
          setResponseHeader(event, 'accept-ranges', 'bytes')
          return sendStream(event, ranged.body as Parameters<typeof sendStream>[1])
        }
      }
    }
  }

  setResponseHeader(event, 'accept-ranges', 'bytes')
  return sendStream(event, file.body as Parameters<typeof sendStream>[1])
})
