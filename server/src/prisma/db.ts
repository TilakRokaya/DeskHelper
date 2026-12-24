import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from './generated/client.ts'

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL is not set. Add it to server/.env (see .env.example).')

/** One client, and so one connection pool, for the whole process. */
export const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) })

/** Runs a trivial query, so a wrong DATABASE_URL fails at startup rather than on the first request. */
export async function checkDatabase(): Promise<string> {
  const [row] = await db.$queryRaw<{ name: string }[]>`SELECT current_database()::text AS name`
  if (!row) throw new Error('The database returned no result')
  return row.name
}
