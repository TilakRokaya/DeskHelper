import postgres from '@prisma/orm-postgres/runtime'
import { contractFromJson } from '@prisma/orm-postgres/static'
import type { Contract } from './contract.d.ts'
import contractJson from './contract.json' with { type: 'json' }

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL is not set. Add it to server/.env (see .env.example).')

const contract = contractFromJson<Contract>(contractJson)

/** One client, and so one connection pool, for the whole process. */
export const db = postgres({ contract, url })

/** Runs a trivial query, so a wrong DATABASE_URL fails at startup rather than on the first request. */
export async function checkDatabase(): Promise<string> {
  const query = db.raw.sql`SELECT current_database()::text AS name`
    .returnsRow({ name: 'pg/text@1' })
    .build()
  const [row] = await db.query(query)
  if (!row) throw new Error('The database returned no result')
  return row.name
}
