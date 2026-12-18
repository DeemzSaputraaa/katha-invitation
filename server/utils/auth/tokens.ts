import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

/** Minimal 32 byte cryptographically secure random (base64url ~43 karakter). */
export const SESSION_TOKEN_BYTES = 32
export const CSRF_TOKEN_BYTES = 32

/** Membuat token opaque acak berbasis CSPRNG Node.js. */
export function generateOpaqueToken(byteLength: number = SESSION_TOKEN_BYTES): string {
  if (!Number.isInteger(byteLength) || byteLength < 32) {
    throw new Error('Panjang token minimal 32 byte.')
  }

  return randomBytes(byteLength).toString('base64url')
}

export function generateSessionToken(): string {
  return generateOpaqueToken(SESSION_TOKEN_BYTES)
}

export function generateCsrfToken(): string {
  return generateOpaqueToken(CSRF_TOKEN_BYTES)
}

/**
 * Hash satu arah untuk nilai token yang disimpan di database.
 * Token mentah tidak pernah disimpan.
 */
export function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

/** Perbandingan hash/token dalam waktu konstan untuk menghindari timing leak. */
export function safeTokenEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left, 'utf8')
  const rightBuffer = Buffer.from(right, 'utf8')

  if (leftBuffer.length !== rightBuffer.length) {
    return false
  }

  return timingSafeEqual(leftBuffer, rightBuffer)
}
