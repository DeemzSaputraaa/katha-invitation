import { neon } from '@neondatabase/serverless'
import { sql } from 'drizzle-orm'
import { drizzle, type NeonHttpDatabase } from 'drizzle-orm/neon-http'
import * as schema from '../database/schema'
import { logSafeServerError } from './server-error-log'

/**
 * Tipe database aplikasi. Memakai driver HTTP Neon (`drizzle-orm/neon-http`)
 * sehingga tidak membuka socket TCP — cocok untuk Cloudflare Pages/Workers
 * maupun Node.js (dev, test, seed).
 *
 * Konsekuensi penting: `db.transaction()` TIDAK tersedia pada driver HTTP.
 * Gunakan `db.batch([...])` untuk beberapa statement yang harus dikirim dalam
 * satu round-trip (satu transaksi implisit di sisi Neon), atau urutkan operasi
 * secara eksplisit.
 */
export type AppDatabase = NeonHttpDatabase<typeof schema>

const globalForDb = globalThis as typeof globalThis & {
  __kathaDb?: AppDatabase
  __kathaNeonUrl?: string
}

interface DatabaseRuntimeConfig {
  databaseUrl?: string
}

/** Aman dipanggil di luar konteks Nitro (mis. integration test service-level). */
function readDatabaseRuntimeConfig(): DatabaseRuntimeConfig {
  try {
    if (typeof useRuntimeConfig === 'function') {
      return useRuntimeConfig() as DatabaseRuntimeConfig
    }
  }
  catch {
    // Fallback ke environment variable.
  }

  return {}
}

function getDatabaseUrl(): string {
  const config = readDatabaseRuntimeConfig()
  // Mendukung NUXT_DATABASE_URL (runtimeConfig) maupun DATABASE_URL standar di runtime produksi.
  return (config.databaseUrl || process.env.NUXT_DATABASE_URL || process.env.DATABASE_URL || '').trim()
}

export function isDatabaseConfigured(): boolean {
  return getDatabaseUrl().length > 0
}

/**
 * Mengembalikan instance Drizzle ORM di atas Neon HTTP.
 *
 * Driver HTTP bersifat stateless (setiap query = satu request HTTPS), jadi
 * satu instance aman dipakai ulang lintas request di Node maupun Workers.
 * Instance di-cache per connection string agar pergantian URL (mis. pada
 * integration test) tidak memakai client lama.
 */
export function getDb(): AppDatabase {
  const databaseUrl = getDatabaseUrl()

  if (!databaseUrl) {
    const config = readDatabaseRuntimeConfig()
    // Hanya mencatat keberadaan variabel (bukan nilainya) untuk diagnosis konfigurasi.
    console.error('[db] Konfigurasi koneksi database tidak tersedia.', JSON.stringify({
      runtimeConfigDatabaseUrl: Boolean(config.databaseUrl),
      nuxtDatabaseUrl: Boolean(process.env.NUXT_DATABASE_URL),
      databaseUrl: Boolean(process.env.DATABASE_URL),
    }))
    throw createError({
      statusCode: 500,
      statusMessage: 'Database unavailable',
      message: 'Konfigurasi koneksi database server belum tersedia.',
    })
  }

  if (globalForDb.__kathaDb && globalForDb.__kathaNeonUrl === databaseUrl) {
    return globalForDb.__kathaDb
  }

  const client = neon(databaseUrl, {
    // Array mode default; Drizzle membutuhkan `arrayMode: false` untuk
    // `fullResults` dan tipe hasil yang konsisten.
    arrayMode: false,
    fullResults: false,
  })

  const db = drizzle(client, { schema })

  globalForDb.__kathaDb = db
  globalForDb.__kathaNeonUrl = databaseUrl

  return db
}

/**
 * Driver HTTP tidak memelihara pool koneksi, sehingga tidak ada yang perlu
 * ditutup. Fungsi ini dipertahankan agar kontrak `closeDb()` tetap ada
 * (dipakai integration test & shutdown handler).
 */
export async function closeDb(): Promise<void> {
  delete globalForDb.__kathaDb
  delete globalForDb.__kathaNeonUrl
}

export interface DatabaseHealthStatus {
  configured: boolean
  status: 'ok' | 'not_configured' | 'unreachable'
  latencyMs?: number
}

/** Memeriksa konektivitas database secara aman tanpa mengekspos detail kredensial. */
export async function checkDatabaseHealth(): Promise<DatabaseHealthStatus> {
  if (!isDatabaseConfigured()) {
    return {
      configured: false,
      status: 'not_configured',
    }
  }

  const startedAt = Date.now()

  try {
    const db = getDb()
    await db.execute(sql`select 1`)

    return {
      configured: true,
      status: 'ok',
      latencyMs: Date.now() - startedAt,
    }
  }
  catch (error) {
    logSafeServerError('[db] Pemeriksaan kesehatan database gagal', error, {
      stage: 'health_check',
    })

    return {
      configured: true,
      status: 'unreachable',
    }
  }
}
