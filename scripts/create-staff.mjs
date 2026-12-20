/**
 * Membuat atau memperbarui akun staff (`admin` / `super_admin`) di database.
 *
 * Password di-hash dengan argon2id murni JS — format PHC-nya sama persis
 * dengan runtime server dan `scripts/seed.mjs`, sehingga aman dipakai di
 * Cloudflare Workers.
 *
 * Contoh:
 *   npm run staff:create -- --role super_admin --email admin@katha.web.id --password "rahasia-kuat" --name "Super Admin"
 *   npm run staff:create -- --role admin --email staff@katha.web.id --password "rahasia-kuat" --name "Admin Katha"
 *
 * Opsi:
 *   --role <admin|super_admin>   wajib
 *   --email <email>              wajib (fallback env STAFF_EMAIL)
 *   --password <password>        wajib, min 8 karakter (fallback env STAFF_PASSWORD)
 *   --name <nama>                opsional (fallback env STAFF_NAME)
 *   --update-password            ganti password akun yang sudah ada
 *   --help                       tampilkan bantuan
 *
 * Bila email sudah terdaftar (aktif), akun diperbarui role/status aktif/
 * verifikasinya tanpa mengubah password kecuali `--update-password` diberikan.
 */
import { existsSync, readFileSync } from 'node:fs'
import { neon } from '@neondatabase/serverless'
import { argon2idAsync } from '@noble/hashes/argon2.js'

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

const USAGE = `Pemakaian:
  npm run staff:create -- --role <admin|super_admin> --email <email> --password <min 8 karakter> [--name <nama>] [--update-password]

Contoh:
  npm run staff:create -- --role super_admin --email admin@katha.web.id --password "rahasia-kuat" --name "Super Admin"
  npm run staff:create -- --role admin --email staff@katha.web.id --password "rahasia-kuat" --name "Admin Katha"

Env fallback: STAFF_EMAIL, STAFF_PASSWORD, STAFF_NAME`

function parseArgs(argv) {
  const flags = { help: false, updatePassword: false }

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]

    if (arg === '--help' || arg === '-h') {
      flags.help = true
      continue
    }

    if (arg === '--update-password') {
      flags.updatePassword = true
      continue
    }

    if (!arg.startsWith('--')) {
      throw new Error(`Argumen tidak dikenal: ${arg}`)
    }

    const eqIndex = arg.indexOf('=')
    let key = eqIndex === -1 ? arg.slice(2) : arg.slice(2, eqIndex)
    let value

    if (eqIndex !== -1) {
      value = arg.slice(eqIndex + 1)
    }
    else {
      value = argv[i + 1]

      if (value === undefined || value.startsWith('--')) {
        throw new Error(`Nilai untuk --${key} belum diisi.`)
      }

      i++
    }

    key = key.replace(/-([a-z])/g, (_, char) => char.toUpperCase())
    flags[key] = value
  }

  return flags
}

function base64Url(bytes) {
  return Buffer.from(bytes).toString('base64').replace(/=+$/, '')
}

async function hashPassword(password) {
  // Argon2id murni JS: hash yang sama persis dengan runtime server
  // (tanpa modul native maupun Wasm, sehingga aman di Cloudflare Workers).
  // Format PHC-nya identik dengan hash-wasm/@node-rs/argon2.
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16))
  const digest = await argon2idAsync(password, salt, {
    t: 2,
    m: 19456,
    p: 1,
    version: 19,
    dkLen: 32,
  })

  return `$argon2id$v=19$m=19456,t=2,p=1$${base64Url(salt)}$${base64Url(digest)}`
}

async function main() {
  const args = parseArgs(process.argv.slice(2))

  if (args.help) {
    console.log(USAGE)
    return
  }

  const role = (args.role ?? process.env.STAFF_ROLE ?? '').trim()
  const email = (args.email ?? process.env.STAFF_EMAIL ?? '').trim().toLowerCase()
  const password = args.password ?? process.env.STAFF_PASSWORD ?? ''
  const defaultName = role === 'super_admin' ? 'Super Admin Katha' : 'Admin Katha'
  const name = (args.name ?? process.env.STAFF_NAME ?? defaultName).trim()

  if (role !== 'admin' && role !== 'super_admin') {
    throw new Error('Role wajib diisi: admin atau super_admin.')
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Email tidak valid.')
  }

  if (password.length < 8) {
    throw new Error('Password minimal 8 karakter.')
  }

  const databaseUrl = (
    process.env.DATABASE_URL
    || process.env.DATABASE_URL_DIRECT
    || process.env.NUXT_DATABASE_URL
    || ''
  ).trim()

  if (!databaseUrl) {
    throw new Error('DATABASE_URL atau NUXT_DATABASE_URL belum diatur.')
  }

  const sql = neon(databaseUrl, { arrayMode: false, fullResults: false })

  const existing = await sql`
    select id from users
    where lower(email) = ${email} and deleted_at is null
    limit 1
  `

  if (existing.length > 0) {
    if (args.updatePassword) {
      const passwordHash = await hashPassword(password)

      await sql`
        update users
        set name = ${name}, role = ${role}, is_active = true,
            email_verified_at = coalesce(email_verified_at, now()),
            password_hash = ${passwordHash}, updated_at = now()
        where id = ${existing[0].id}
      `
      console.log(`Akun ${email} diperbarui ke role ${role}; password diganti.`)
    }
    else {
      await sql`
        update users
        set name = ${name}, role = ${role}, is_active = true,
            email_verified_at = coalesce(email_verified_at, now()),
            updated_at = now()
        where id = ${existing[0].id}
      `
      console.log(`Akun ${email} sudah ada; role ${role} & verifikasi dipastikan aktif (password tidak diubah).`)
    }

    return
  }

  const passwordHash = await hashPassword(password)

  await sql`
    insert into users (name, email, password_hash, role, is_active, email_verified_at)
    values (${name}, ${email}, ${passwordHash}, ${role}, true, now())
  `

  console.log(`Akun ${role} ${email} berhasil dibuat.`)
}

try {
  await main()
}
catch (error) {
  console.error('Gagal membuat akun staff:', error instanceof Error ? error.message : error)
  process.exitCode = 1
}
