import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { parseEnv } from 'node:util'

// Browser tests have their own settings, database and ports, so they never touch development data
const envFile = path.resolve(import.meta.dirname, '../../server/.env.test')
if (!existsSync(envFile)) {
  throw new Error('server/.env.test is missing. Copy server/.env.test.example and fill it in.')
}

/** Every setting in server/.env.test. Importing this fails unless it names a test database. */
export const testEnv = parseEnv(readFileSync(envFile, 'utf8')) as Record<string, string>

function required(name: string): string {
  const value = testEnv[name]
  if (!value) throw new Error(`Set ${name} in server/.env.test.`)
  return value
}

export const port = required('PORT')
export const clientOrigin = required('CLIENT_ORIGIN')
export const adminEmail = required('SEED_ADMIN_EMAIL')
export const adminPassword = required('SEED_ADMIN_PASSWORD')

if (!new URL(required('DATABASE_URL')).pathname.endsWith('_test')) {
  throw new Error('The database name in server/.env.test must end in "_test".')
}
