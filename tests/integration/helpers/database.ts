import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import { migrate } from 'drizzle-orm/neon-http/migrator'
import { closeDb } from '../../../server/utils/db'

function getTestDatabaseUrl(): string {
  const url = (process.env.DATABASE_URL ?? '').trim()

  if (!url) {
    throw new Error('DATABASE_URL untuk integration test belum diatur.')
  }

  return url
}

function getDatabaseName(connectionString: string): string {
  return decodeURIComponent(new URL(connectionString).pathname.replace(/^\//, ''))
}

function assertSafeTestDatabase(connectionString: string): string {
  const databaseName = getDatabaseName(connectionString)

  // Pengaman keras: integration test tidak boleh menyentuh database development.
  if (!/^[a-zA-Z0-9_]+_test$/.test(databaseName)) {
    throw new Error(
      `Integration test menolak database "${databaseName}". Nama database wajib berakhiran "_test".`,
    )
  }

  return databaseName
}

/**
 * Klien HTTP Neon untuk test.
 *
 * Driver HTTP bersifat stateless (setiap query = satu request HTTPS), jadi
 * tidak ada pool koneksi yang perlu ditutup. `arrayMode: false` dipakai agar
 * bentuk hasil konsisten dengan runtime aplikasi.
 */
function createTestClient() {
  const url = getTestDatabaseUrl()
  assertSafeTestDatabase(url)

  return neon(url, { arrayMode: false, fullResults: false })
}

/** Klien SQL mentah untuk menyiapkan/membersihkan data test. */
export function getTestSql() {
  return createTestClient()
}

/** Membuat/menyiapkan database test dan menerapkan seluruh migrasi Drizzle. */
export async function setupTestDatabase(): Promise<void> {
  const url = getTestDatabaseUrl()
  assertSafeTestDatabase(url)

  const db = drizzle(neon(url, { arrayMode: false, fullResults: false }))

  // Driver HTTP tidak mendukung transaksi interaktif: bila satu migrasi gagal,
  // tidak ada rollback otomatis. Migrasi dijalankan berurutan dan aman diulang.
  await migrate(db, { migrationsFolder: './server/database/migrations' })
}

/** Membersihkan hanya tabel auth pada database test. Tidak menyentuh database development. */
export async function cleanupAuthTables(): Promise<void> {
  const sql = getTestSql()
  assertSafeTestDatabase(getTestDatabaseUrl())
  await sql`truncate table sessions, auth_rate_limits, users restart identity cascade`
}

export async function closeTestDatabase(): Promise<void> {
  await closeDb()
}
