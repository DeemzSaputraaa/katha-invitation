/**
 * Opsi SSL yang kompatibel dengan driver `postgres` (postgres.js)
 * dan `drizzle-kit`.
 */
export type DatabaseSslOption =
  | boolean
  | 'require'
  | { rejectUnauthorized: boolean }

/**
 * Menentukan opsi SSL dari query param `sslmode` pada connection string.
 * Jika tidak ada sslmode, host managed PostgreSQL seperti Neon tetap dipaksa TLS.
 */
export function detectSslFromUrl(connectionString: string): DatabaseSslOption {
  try {
    const parsed = new URL(connectionString)
    const sslMode = parsed.searchParams.get('sslmode')?.trim().toLowerCase()

    if (sslMode === 'verify-full' || sslMode === 'verify-ca') {
      return { rejectUnauthorized: true }
    }

    if (sslMode === 'require' || sslMode === 'prefer' || sslMode === 'no-verify') {
      return 'require'
    }

    if (sslMode === 'disable') {
      return false
    }

    // Managed PostgreSQL seperti Neon mewajibkan TLS meski query param sslmode tidak disertakan.
    if (parsed.hostname.endsWith('.neon.tech')) {
      return 'require'
    }
  }
  catch {
    // Abaikan jika format URL tidak standar; fallback ke non-SSL.
  }

  return false
}

/**
 * Memetakan nilai DATABASE_SSL (auto | disable | require | verify-full)
 * menjadi opsi SSL untuk driver PostgreSQL.
 */
export function resolveSslOption(
  mode: string,
  connectionString: string,
): DatabaseSslOption {
  switch (mode.trim().toLowerCase()) {
    case 'require':
      return 'require'
    case 'verify-full':
      return { rejectUnauthorized: true }
    case 'disable':
      return false
    case 'auto':
    default:
      return detectSslFromUrl(connectionString)
  }
}
