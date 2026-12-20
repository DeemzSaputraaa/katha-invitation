import { existsSync } from 'node:fs'
import { defineConfig } from 'drizzle-kit'
import { resolveSslOption } from './server/utils/database-ssl'

// `drizzle-kit` tidak otomatis membaca `.env`; muat sendiri agar perintah CLI
// (`npm run db:migrate`, `db:push`) memakai kredensial yang sama dengan aplikasi.
for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) {
    process.loadEnvFile(file)
  }
}

const databaseUrl = (
  process.env.DATABASE_URL
  || process.env.DATABASE_URL_DIRECT
  || process.env.NUXT_DATABASE_URL
  || ''
).trim()
const sslMode = process.env.DATABASE_SSL ?? 'auto'

export default defineConfig({
  dialect: 'postgresql',
  schema: './server/database/schema/index.ts',
  out: './server/database/migrations',
  dbCredentials: {
    url: databaseUrl,
    ssl: resolveSslOption(sslMode, databaseUrl),
  },
  verbose: true,
  strict: true,
})
