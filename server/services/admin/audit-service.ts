import type { AppDatabase } from '../../utils/db'
import { getDb } from '../../utils/db'
import type { AdminAuditAction, UserRole } from '../../database/schema'
import { adminAuditLogs } from '../../database/schema'

/**
 * Executor database. Driver HTTP Neon tidak mendukung transaksi interaktif,
 * jadi executor selalu berupa instance `AppDatabase`.
 */
export type AuditExecutor = AppDatabase

export interface AuditActorContext {
  actorUserId: string | null
  actorRole: UserRole | null
  ipAddress?: string | null
  userAgent?: string | null
}

export interface WriteAuditLogInput extends AuditActorContext {
  action: AdminAuditAction
  targetType: string
  targetId?: string | null
  metadata?: Record<string, unknown>
}

const SENSITIVE_KEY_PATTERN = /pass(word)?|secret|token|credential|session|csrf|authorization|cookie|hash|otp|pin|api[-_]?key/i
const MAX_DEPTH = 3
const MAX_KEYS = 30
const MAX_ARRAY_ITEMS = 20
const MAX_STRING_LENGTH = 500

function sanitizeValue(value: unknown, depth: number, seen: WeakSet<object>): unknown {
  if (value === null) {
    return null
  }

  if (typeof value === 'string') {
    return value.length > MAX_STRING_LENGTH ? `${value.slice(0, MAX_STRING_LENGTH)}…` : value
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null
  }

  if (typeof value === 'boolean') {
    return value
  }

  if (typeof value === 'bigint') {
    return value.toString()
  }

  if (value instanceof Date) {
    return value.toISOString()
  }

  if (Array.isArray(value)) {
    if (depth >= MAX_DEPTH) {
      return []
    }

    return value
      .slice(0, MAX_ARRAY_ITEMS)
      .map(item => sanitizeValue(item, depth + 1, seen))
  }

  if (typeof value === 'object') {
    if (depth >= MAX_DEPTH || seen.has(value)) {
      return '[truncated]'
    }

    seen.add(value)

    const result: Record<string, unknown> = {}
    let keyCount = 0

    for (const [key, entry] of Object.entries(value)) {
      if (keyCount >= MAX_KEYS) {
        break
      }

      if (SENSITIVE_KEY_PATTERN.test(key)) {
        continue
      }

      result[key] = sanitizeValue(entry, depth + 1, seen)
      keyCount += 1
    }

    return result
  }

  // undefined, function, symbol, dan tipe tak dikenal tidak disimpan.
  return undefined
}

/**
 * Membersihkan metadata audit dari kunci sensitif (password/token/session/hash),
 * membatasi kedalaman/ukuran, dan memastikan hasilnya objek JSON yang aman.
 */
export function sanitizeAuditMetadata(input: unknown): Record<string, unknown> {
  const sanitized = sanitizeValue(input, 0, new WeakSet<object>())

  if (!sanitized || typeof sanitized !== 'object' || Array.isArray(sanitized)) {
    return {}
  }

  return sanitized as Record<string, unknown>
}

function truncate(value: string | null | undefined, maxLength: number): string | null {
  if (!value) {
    return null
  }

  const trimmed = value.trim()

  if (!trimmed) {
    return null
  }

  return trimmed.slice(0, maxLength)
}

/**
 * Menulis satu baris audit memakai executor yang diberikan.
 */
export async function writeAuditLog(
  executor: AuditExecutor,
  input: WriteAuditLogInput,
): Promise<void> {
  await executor.insert(adminAuditLogs).values({
    actorUserId: input.actorUserId,
    actorRole: input.actorRole,
    action: input.action,
    targetType: truncate(input.targetType, 40) ?? 'unknown',
    targetId: truncate(input.targetId, 120),
    metadata: sanitizeAuditMetadata(input.metadata ?? {}),
    ipAddress: truncate(input.ipAddress, 64),
    userAgent: truncate(input.userAgent, 300),
  })
}

/**
 * Menulis audit pada transaksi tersendiri. Dipakai untuk aktivitas yang tidak
 * mengubah data penting (mis. login gagal) agar kegagalan audit tidak menutupi
 * error autentikasi asli.
 */
export async function recordAuditLog(input: WriteAuditLogInput): Promise<void> {
  await writeAuditLog(getDb(), input)
}
