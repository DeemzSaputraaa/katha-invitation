/**
 * Logging error server-side yang aman untuk Cloudflare Real-time Logs.
 *
 * Hanya mencatat metadata error yang tidak sensitif (nama, pesan yang sudah
 * diredaksi, kode, stack, dan rantai `cause`). Body request, header, cookie,
 * token, password, connection string, email, dan parameter query database
 * (mis. `DrizzleQueryError.params`) TIDAK pernah dicatat.
 */

export interface SafeErrorLogContext {
  method?: string
  path?: string
  status?: number
  code?: string
  stage?: string
  ray?: string
}

export interface SerializedServerError {
  name: string
  message?: string
  code?: string | number
  statusCode?: number
  statusMessage?: string
  stack?: string
  cause?: SerializedServerError
}

const MAX_MESSAGE_LENGTH = 1500
const MAX_STACK_LENGTH = 3000
const MAX_CODE_LENGTH = 64
const MAX_STATUS_MESSAGE_LENGTH = 120
const MAX_PATH_LENGTH = 256
const MAX_CAUSE_DEPTH = 3

const SENSITIVE_KEY_VALUE_PATTERN = /\b(password|passwd|pwd|secret|token|access[_-]?token|refresh[_-]?token|api[_-]?key|authorization|cookie|session[_-]?id|csrf[_-]?token)\b(\s*[:=]\s*)([^\s,;'"&]+)/gi
const QUERY_SECRET_PATTERN = /([?&](?:password|pass|token|secret|api[_-]?key|apikey)=)[^&\s]+/gi
const AUTH_SCHEME_PATTERN = /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi
const POSTGRES_URL_PATTERN = /postgres(?:ql)?:\/\/[^\s"'`]+/gi
const URL_CREDENTIAL_PATTERN = /\b(https?|wss?):\/\/[^\s/@'"`]+@/gi
const KATHA_COOKIE_PATTERN = /\b(__Host-)?katha_(session|csrf)=[^;\s]+/gi
const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi
const DRIZZLE_PARAMS_PATTERN = /\nparams:[\s\S]*$/i

/** Mengganti nilai yang berpotensi sensitif di teks bebas sebelum dicatat. */
export function redactSensitiveText(value: string): string {
  return value
    .replace(DRIZZLE_PARAMS_PATTERN, '\nparams: [redacted]')
    .replace(POSTGRES_URL_PATTERN, 'postgresql://[redacted]')
    .replace(URL_CREDENTIAL_PATTERN, '$1://[redacted]@')
    .replace(AUTH_SCHEME_PATTERN, '$1 [redacted]')
    .replace(KATHA_COOKIE_PATTERN, '$1katha_$2=[redacted]')
    .replace(SENSITIVE_KEY_VALUE_PATTERN, '$1$2[redacted]')
    .replace(QUERY_SECRET_PATTERN, '$1[redacted]')
    .replace(EMAIL_PATTERN, '[email]')
}

function truncate(value: string, maxLength: number): string {
  return value.length > maxLength ? `${value.slice(0, maxLength)}…` : value
}

function sanitizePath(path: string | undefined): string | undefined {
  if (!path) {
    return undefined
  }

  const withoutQuery = path.split('?')[0] ?? path
  return truncate(withoutQuery, MAX_PATH_LENGTH)
}

function readString(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== 'string') {
    return undefined
  }

  const trimmed = value.trim()

  if (!trimmed) {
    return undefined
  }

  return truncate(redactSensitiveText(trimmed), maxLength)
}

function readCode(value: unknown): string | number | undefined {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed ? truncate(redactSensitiveText(trimmed), MAX_CODE_LENGTH) : undefined
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  return undefined
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function serializeError(error: unknown, depth: number, seen: WeakSet<object>): SerializedServerError {
  if (!isRecord(error)) {
    return {
      name: 'NonError',
      message: readString(typeof error === 'string' ? error : String(error), MAX_MESSAGE_LENGTH),
    }
  }

  if (seen.has(error)) {
    return { name: 'CircularError' }
  }

  seen.add(error)

  const name = readString(error.name, MAX_CODE_LENGTH) ?? 'Error'
  const message = readString(error.message, MAX_MESSAGE_LENGTH)
  const code = readCode(error.code)
  const statusCode = typeof error.statusCode === 'number' && Number.isFinite(error.statusCode)
    ? error.statusCode
    : undefined
  // `stack` tidak memuat nilai parameter, tetapi tetap diredaksi untuk berjaga-jaga.
  const stack = readString(error.stack, MAX_STACK_LENGTH)
  const statusMessage = readString(error.statusMessage, MAX_STATUS_MESSAGE_LENGTH)

  const serialized: SerializedServerError = {
    name,
    ...(message ? { message } : {}),
    ...(code !== undefined ? { code } : {}),
    ...(statusCode !== undefined ? { statusCode } : {}),
    ...(statusMessage ? { statusMessage } : {}),
    ...(stack ? { stack } : {}),
  }

  if (depth < MAX_CAUSE_DEPTH && error.cause !== undefined) {
    serialized.cause = serializeError(error.cause, depth + 1, seen)
  }

  return serialized
}

/** Membentuk satu baris log terstruktur yang aman untuk dikirim ke console.error. */
export function formatSafeErrorLog(
  prefix: string,
  error: unknown,
  context: SafeErrorLogContext = {},
): string {
  const payload = {
    ...(context.stage ? { stage: context.stage } : {}),
    ...(context.method ? { method: context.method.toUpperCase() } : {}),
    ...(context.path ? { path: sanitizePath(context.path) } : {}),
    ...(context.status !== undefined ? { status: context.status } : {}),
    ...(context.code ? { code: truncate(context.code, MAX_CODE_LENGTH) } : {}),
    ...(context.ray ? { ray: truncate(context.ray, MAX_CODE_LENGTH) } : {}),
    error: serializeError(error, 0, new WeakSet<object>()),
  }

  try {
    return `${prefix} ${JSON.stringify(payload)}`
  }
  catch {
    return `${prefix} {"error":{"name":"SerializeError","message":"Gagal menyerialisasi detail error."}}`
  }
}

/** Mencatat error server ke log tanpa pernah melempar exception baru. */
export function logSafeServerError(
  prefix: string,
  error: unknown,
  context: SafeErrorLogContext = {},
): void {
  try {
    console.error(formatSafeErrorLog(prefix, error, context))
  }
  catch {
    // Logging tidak boleh mengubah respons error aplikasi.
  }
}
