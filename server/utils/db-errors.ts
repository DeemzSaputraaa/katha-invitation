/**
 * Drizzle membungkus PostgresError di `cause`. Cek beberapa level agar kode
 * unique violation (23505) tetap terdeteksi di berbagai versi driver.
 */
export function isUniqueViolation(error: unknown): boolean {
  return hasPgCode(error, '23505')
}

/**
 * Foreign key violation (23503). Dipakai untuk mengubah kegagalan hapus karena
 * masih direferensikan baris lain menjadi respons 409 yang jelas, bukan 500.
 */
export function isForeignKeyViolation(error: unknown): boolean {
  return hasPgCode(error, '23503')
}

function hasPgCode(error: unknown, code: string): boolean {
  let current: unknown = error

  for (let depth = 0; depth < 5 && current && typeof current === 'object'; depth += 1) {
    if ((current as { code?: unknown }).code === code) {
      return true
    }

    current = (current as { cause?: unknown }).cause
  }

  return false
}
