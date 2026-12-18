import { send, setResponseHeaders, setResponseStatus } from 'h3'
import { defineNitroErrorHandler } from 'nitropack/runtime/error'
import type { ApiErrorResponse } from './utils/api-response'

function isApiPath(path: string): boolean {
  return path === '/api' || path.startsWith('/api/')
}

/**
 * Error handler API yang konsisten dan tidak membocorkan detail internal.
 * Error non-API (halaman) tetap ditangani default handler Nitro.
 */
export default defineNitroErrorHandler((error, event, { defaultHandler }) => {
  if (!isApiPath(event.path)) {
    return defaultHandler(error, event)
  }

  const statusCode = error.statusCode || 500
  const isSensitive = Boolean(error.unhandled || error.fatal || statusCode >= 500)
  const existing = error.data as ApiErrorResponse | undefined
  const code = isSensitive
    ? 'INTERNAL_SERVER_ERROR'
    : (existing?.error?.code ?? error.statusMessage ?? 'API_ERROR')
  const message = isSensitive
    ? 'Terjadi kesalahan pada server.'
    : (existing?.error?.message ?? error.message ?? 'Permintaan gagal.')

  if (isSensitive) {
    // Hanya pesan generik yang dicatat; nilai body/token/password tidak pernah masuk log.
    console.error(`[api-error] ${event.method} ${statusCode} ${code}`)
  }

  const payload: ApiErrorResponse = {
    ok: false,
    error: {
      code,
      message,
      ...(isSensitive ? {} : (existing?.error ?? {})),
    },
  }

  setResponseHeaders(event, {
    'content-type': 'application/json',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'referrer-policy': 'no-referrer',
  })
  setResponseStatus(event, statusCode, isSensitive ? 'Internal Server Error' : (error.statusMessage ?? 'Error'))

  return send(event, JSON.stringify(payload))
})
