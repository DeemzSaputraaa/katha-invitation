import type { AdminMediaAsset } from '~/types/admin'
import { compressImageIfNeeded } from '~/utils/image-compression'

interface ApiEnvelope<T> {
  ok: true
  data: T
}

export interface MediaUploadIntent {
  id: string
  storageKey: string
  url: string
  upload: {
    mode: 'presigned-put' | 'server-proxy'
    method: 'PUT' | 'POST'
    url: string
    headers: Record<string, string>
    expiresAt: string | null
  }
}

/** Ringkasan kompresi gambar yang dilakukan sebelum upload. */
export interface MediaCompressionInfo {
  originalBytes: number
  finalBytes: number
}

interface XhrUploadResult {
  ok: boolean
  status: number
  responseText: string
}

/**
 * Upload media dua tahap.
 *
 * 0. Gambar JPG/JPEG/PNG berukuran > 1 MB dikompres dulu di browser menjadi
 *    WebP (`compressImageIfNeeded`) supaya byte besar tidak pernah dikirim ke
 *    storage dan halaman undangan tetap ringan. Bila kompresi tidak tersedia
 *    atau gagal, file asli yang diunggah (upload tidak pernah diblokir).
 * 1. `POST /api/v1/admin/media/upload-intent` → metadata `pending` + target.
 * 2. Kirim byte:
 *    - `presigned-put` (R2): `fetch` langsung ke R2 dengan header yang
 *      ditandatangani, lalu `POST /commit`;
 *    - `server-proxy` (dev/filesystem): multipart ke `/api/v1/admin/media`,
 *      server menulis byte dan langsung commit.
 *
 * Metadata hanya dipakai setelah server memverifikasi objek nyata, sehingga
 * tidak ada cara membuat aset "palsu" dari klien.
 *
 * `onProgress` opsional: bila diisi, body dikirim lewat XHR karena `fetch`
 * tidak melaporkan progres upload.
 */
export function useMediaUpload() {
  const { adminFetch, ensureCsrfToken } = useAdminApi()

  /**
   * Siapkan file untuk diunggah: kompres gambar besar ke WebP bila memungkinkan.
   * Mengembalikan file yang sama persis bila tidak ada kompresi.
   */
  async function prepareFile(file: File): Promise<{
    file: File
    compressed: boolean
    info: MediaCompressionInfo | null
  }> {
    const result = await compressImageIfNeeded(file)

    if (!result.compressed) {
      return { file, compressed: false, info: null }
    }

    return {
      file: result.file,
      compressed: true,
      info: { originalBytes: result.originalBytes, finalBytes: result.finalBytes },
    }
  }

  async function requestIntent(input: {
    file: File
    invitationId?: string | null
  }): Promise<MediaUploadIntent> {
    const response = await adminFetch<ApiEnvelope<MediaUploadIntent>>(
      '/api/v1/admin/media/upload-intent',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: {
          mimeType: input.file.type,
          sizeBytes: input.file.size,
          originalName: input.file.name,
          invitationId: input.invitationId ?? null,
        },
      },
    )

    return response.data
  }

  async function commit(assetId: string): Promise<AdminMediaAsset> {
    const response = await adminFetch<ApiEnvelope<AdminMediaAsset>>(
      '/api/v1/admin/media/commit',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: { assetId },
      },
    )

    return response.data
  }

  async function uploadDirectProxy(input: {
    file: File
    invitationId?: string | null
    onProgress?: (percent: number) => void
  }): Promise<AdminMediaAsset> {
    const formData = new FormData()
    formData.append('file', input.file)

    if (input.invitationId) {
      formData.append('invitationId', input.invitationId)
    }

    if (!input.onProgress) {
      const response = await adminFetch<ApiEnvelope<AdminMediaAsset>>('/api/v1/admin/media', {
        method: 'POST',
        body: formData,
      })

      return response.data
    }

    // Jalur progres: XHR mengirim multipart yang sama, CSRF tetap disertakan.
    const result = await sendWithProgress({
      url: '/api/v1/admin/media',
      method: 'POST',
      headers: { 'X-CSRF-Token': await ensureCsrfToken() },
      body: formData,
      onProgress: input.onProgress,
    })

    if (!result.ok) {
      throw new Error(
        result.status === 413
          ? 'Ukuran file melebihi batas server.'
          : `Upload gagal (${result.status}).`,
      )
    }

    const parsed = JSON.parse(result.responseText) as ApiEnvelope<AdminMediaAsset>
    return parsed.data
  }

  /** Kirim body dengan progres 0–100 (hanya dipakai bila progres diminta). */
  function sendWithProgress(input: {
    url: string
    method: 'PUT' | 'POST'
    headers: Record<string, string>
    body: File | FormData
    onProgress: (percent: number) => void
  }): Promise<XhrUploadResult> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open(input.method, input.url, true)

      for (const [key, value] of Object.entries(input.headers)) {
        xhr.setRequestHeader(key, value)
      }

      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable && event.total > 0) {
          input.onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)))
        }
      })

      xhr.addEventListener('load', () => {
        input.onProgress(100)
        resolve({
          ok: xhr.status >= 200 && xhr.status < 300,
          status: xhr.status,
          responseText: xhr.responseText,
        })
      })
      xhr.addEventListener('error', () => reject(new Error('Koneksi upload terputus.')))
      xhr.addEventListener('abort', () => reject(new Error('Upload dibatalkan.')))
      xhr.send(input.body)
    })
  }

  async function upload(input: {
    file: File
    invitationId?: string | null
    onProgress?: (percent: number) => void
    /** Dipanggil saat kompresi gambar dimulai/selesai (opsional). */
    onCompress?: (state: 'start' | 'done', info: MediaCompressionInfo | null) => void
  }): Promise<AdminMediaAsset> {
    // Kompres dulu SEBELUM minta intent: ukuran & MIME yang dikirim ke server
    // adalah ukuran file final (WebP), bukan file asli yang besar.
    input.onCompress?.('start', null)
    const prepared = await prepareFile(input.file)
    input.onCompress?.('done', prepared.info)

    const file = prepared.file
    const intent = await requestIntent({ file, invitationId: input.invitationId })

    if (intent.upload.mode === 'presigned-put') {
      // Upload langsung ke R2: TIDAK memakai cookie/CSRF aplikasi, hanya
      // header yang ikut ditandatangani (content-type).
      let uploaded = false

      try {
        if (input.onProgress) {
          const result = await sendWithProgress({
            url: intent.upload.url,
            method: 'PUT',
            headers: intent.upload.headers,
            body: file,
            onProgress: input.onProgress,
          })

          uploaded = result.ok
        }
        else {
          const putResponse = await fetch(intent.upload.url, {
            method: 'PUT',
            headers: intent.upload.headers,
            body: file,
          })

          uploaded = putResponse.ok
        }
      }
      catch {
        // Gagal jaringan/CORS (mis. bucket R2 belum punya aturan CORS untuk
        // origin admin): `uploaded` tetap false, unggah lewat origin aplikasi
        // di bawah.
      }

      if (uploaded) {
        // Server memverifikasi objek nyata sebelum metadata boleh dipakai.
        return await commit(intent.id)
      }

      // Fallback same-origin: server yang menulis byte ke R2. Tidak butuh CORS
      // bucket dan tetap tervalidasi (MIME, magic bytes, ukuran, checksum).
      return await uploadDirectProxy({
        file,
        invitationId: input.invitationId,
        onProgress: input.onProgress,
      })
    }

    // Mode dev/filesystem: browser mengirim file ke server, server yang
    // menulis byte. Baris `pending` dari intent dibiarkan dan akan dibersihkan
    // oleh orphan cleanup bila tidak pernah dipakai.
    return await uploadDirectProxy({
      file,
      invitationId: input.invitationId,
      onProgress: input.onProgress,
    })
  }

  return { upload, requestIntent, commit, uploadDirectProxy, prepareFile }
}
