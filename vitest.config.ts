import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  for (const [key, value] of Object.entries(env)) {
    if (process.env[key] === undefined) {
      process.env[key] = value
    }
  }

  return {
    test: {
      environment: 'node',
      include: ['tests/**/*.test.ts'],
      testTimeout: 30_000,
      hookTimeout: 60_000,
      // Integration test memakai satu database test; jalankan file secara serial.
      fileParallelism: false,
      coverage: {
        reporter: ['text'],
      },
    },
  }
})
