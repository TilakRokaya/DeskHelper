import { existsSync } from 'node:fs'
import { defineConfig } from 'prisma/config'

// The Prisma CLI does not read .env by itself
if (existsSync('.env')) process.loadEnvFile('.env')

export default defineConfig({
  schema: 'src/prisma/schema.prisma',
  migrations: {
    path: 'src/prisma/migrations',
    seed: 'node src/prisma/seed.ts',
  },
  datasource: {
    // Not env(): `prisma generate` must work without a DATABASE_URL
    url: process.env.DATABASE_URL!,
  },
})
