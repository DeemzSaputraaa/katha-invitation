/**
 * Migrasi media lama ber-driver `filesystem` ke Cloudflare R2.
 *
 * Latar belakang: upload yang dilakukan saat development (tanpa binding R2)
 * menulis file ke `.data/uploads` lokal dan mencatat `storage_driver =
 * 'filesystem'` di database. Jika database itu dipakai bersama production,
 * Worker production tidak bisa membaca file lokal tersebut. Script ini:
 *
 * 1. mengambil baris `committed` dengan `storage_driver = 'filesystem'`;
 * 2. mengunggah file lokal `.data/uploads/<storage_key>` ke R2 (idempotent:
 *    dilewati bila objek sudah ada di R2 dengan ukuran sama);
 * 3. memperbarui metadata `storage_driver = 'r2'` setelah objek terverifikasi.
 *
 * Penggunaan:
 *   node scripts/migrate-media-to-r2.mjs            # migrasi
 *   node scripts/migrate-media-to-r2.mjs --dry-run  # laporan saja
 *
 * Konfigurasi dibaca dari `.env` / environment: `NUXT_DATABASE_URL`
 * (atau `DATABASE_URL`), `MEDIA_R2_*` / `NUXT_MEDIA_R2_*`, dan
 * `MEDIA_UPLOAD_DIR` / `NUXT_MEDIA_UPLOAD_DIR`.
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { neon } from '@neondatabase/serverless'
import { AwsClient } from 'aws4fetch'

function loadEnvFile(file) {
  if (!existsSync(file)) {
    return
  }

  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()

    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) {
      continue
    }

    const index = trimmed.indexOf('=')
    const key = trimmed.slice(0, index).trim()
    let value = trimmed.slice(index + 1).trim()

    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith('\'') && value.endsWith('\''))) {
      value = value.slice(1, -1)
    }

    if (process.env[key] === undefined) {
      process.env[key] = value
    }
  }
}

loadEnvFile('.env')

const args = new Set(process.argv.slice(2))
const dryRun = args.has('--dry-run')

function envValue(...keys) {
  for (const key of keys) {
    const value = (process.env[key] ?? '').trim()

    if (value) {
      return value
    }
  }

  return ''
}

const databaseUrl = envValue('DATABASE_URL', 'NUXT_DATABASE_URL')
const accountId = envValue('MEDIA_R2_ACCOUNT_ID', 'NUXT_MEDIA_R2_ACCOUNT_ID')
const bucketName = envValue(
  'MEDIA_R2_BUCKET',
  'NUXT_MEDIA_R2_BUCKET',
  'NUXT_MEDIA_R2_BUCKET_NAME',
)
const accessKeyId = envValue('MEDIA_R2_ACCESS_KEY_ID', 'NUXT_MEDIA_R2_ACCESS_KEY_ID')
const secretAccessKey = envValue('MEDIA_R2_SECRET_ACCESS_KEY', 'NUXT_MEDIA_R2_SECRET_ACCESS_KEY')
const uploadRoot = path.resolve(
  process.cwd(),
  envValue('MEDIA_UPLOAD_DIR', 'NUXT_MEDIA_UPLOAD_DIR') || '.data/uploads',
)

if (!databaseUrl) {
  console.error('DATABASE_URL / NUXT_DATABASE_URL belum diatur. Migrasi dibatalkan.')
  process.exit(1)
}

if (!accountId || !bucketName || !accessKeyId || !secretAccessKey) {
  console.error('Konfigurasi R2 belum lengkap (accountId, bucket, access key, secret). Migrasi dibatalkan.')
  process.exit(1)
}

// Hanya key berbentuk `<tahun>/<bulan>/<uuid>.<ext>` yang boleh dialihkan.
const SAFE_KEY_PATTERN = /^\d{4}\/\d{2}\/[a-f0-9-]{36}\.[a-z0-9]{2,5}$/

const sql = neon(databaseUrl, { arrayMode: false, fullResults: false })
const aws = new AwsClient({
  accessKeyId,
  secretAccessKey,
  service: 's3',
  region: 'auto',
  retries: 2,
})

function objectUrl(storageKey) {
  return `https://${accountId}.r2.cloudflarestorage.com/${bucketName}/${storageKey}`
}

async function headObject(storageKey) {
  const response = await aws.fetch(objectUrl(storageKey), { method: 'HEAD' })

  if (response.status === 404) {
    return null
  }

  if (!response.ok) {
    throw new Error(`HEAD R2 gagal (${response.status}).`)
  }

  return {
    sizeBytes: Number(response.headers.get('content-length') ?? 0),
  }
}

async function putObject(storageKey, bytes, contentType) {
  const response = await aws.fetch(objectUrl(storageKey), {
    method: 'PUT',
    headers: { 'content-type': contentType },
    body: bytes,
  })

  if (!response.ok) {
    throw new Error(`PUT R2 gagal (${response.status}).`)
  }
}

async function main() {
  const rows = await sql`
    select id, storage_key, mime_type, size_bytes, checksum_sha256
    from media_assets
    where storage_driver = 'filesystem'
      and status = 'committed'
      and deleted_at is null
    order by created_at
  `

  console.log(`Kandidat media filesystem: ${rows.length}`)
  console.log(`Direktori lokal : ${uploadRoot}`)
  console.log(`Bucket R2       : ${bucketName}`)
  console.log(`Mode            : ${dryRun ? 'DRY RUN' : 'MIGRASI'}`)

  const summary = { migrated: 0, alreadyInR2: 0, missingLocal: 0, failed: 0 }

  for (const row of rows) {
    const storageKey = String(row.storage_key)

    if (!SAFE_KEY_PATTERN.test(storageKey)) {
      console.warn(`[SKIP] key tidak valid: ${storageKey}`)
      summary.failed += 1
      continue
    }

    const localPath = path.resolve(uploadRoot, storageKey)

    if (!localPath.startsWith(`${uploadRoot}${path.sep}`) || !existsSync(localPath)) {
      console.warn(`[MISSING] file lokal tidak ada: ${storageKey}`)
      summary.missingLocal += 1
      continue
    }

    try {
      const bytes = new Uint8Array(readFileSync(localPath))
      const checksum = createHash('sha256').update(bytes).digest('hex')
      const existing = await headObject(storageKey)

      if (existing && existing.sizeBytes === bytes.byteLength) {
        summary.alreadyInR2 += 1
      }
      else {
        if (dryRun) {
          console.log(`[DRY] akan unggah ${storageKey} (${bytes.byteLength} byte)`)
        }
        else {
          await putObject(storageKey, bytes, String(row.mime_type) || 'application/octet-stream')
          const uploaded = await headObject(storageKey)

          if (!uploaded || uploaded.sizeBytes !== bytes.byteLength) {
            throw new Error('ukuran objek di R2 tidak cocok setelah upload.')
          }
        }

        summary.migrated += 1
      }

      if (!dryRun) {
        await sql`
          update media_assets
          set storage_driver = 'r2',
              checksum_sha256 = coalesce(checksum_sha256, ${checksum})
          where id = ${row.id}
            and storage_driver = 'filesystem'
        `
      }
    }
    catch (error) {
      summary.failed += 1
      console.error(`[FAIL] ${storageKey}: ${error instanceof Error ? error.message : error}`)
    }
  }

  console.log('Selesai:', JSON.stringify(summary))

  if (summary.failed > 0) {
    process.exitCode = 1
  }
}

await main()
