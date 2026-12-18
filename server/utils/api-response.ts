import { createError } from 'h3'

export interface ApiSuccessResponse<T> {
  ok: true
  data: T
  meta?: Record<string, unknown>
}

export interface ApiErrorPayload {
  code: string
  message: string
  [key: string]: unknown
}

export interface ApiErrorResponse {
  ok: false
  error: ApiErrorPayload
}

export function okResponse<T>(data: T, meta?: Record<string, unknown>): ApiSuccessResponse<T> {
  return meta ? { ok: true, data, meta } : { ok: true, data }
}

export function createApiError(
  statusCode: number,
  code: string,
  message: string,
  details?: Record<string, unknown>,
) {
  return createError({
    statusCode,
    statusMessage: code,
    message,
    data: {
      ok: false,
      error: { code, message, ...details },
    } satisfies ApiErrorResponse,
  })
}
