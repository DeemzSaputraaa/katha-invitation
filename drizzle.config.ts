import { defineConfig } from 'drizzle-kit'
import { resolveSslOption } from './server/utils/database-ssl'

const databaseUrl = (process.env.DATABASE_URL ?? process.env.NUXT_DATABASE_URL ?? '').trim()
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
