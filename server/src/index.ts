import { toNodeHandler } from 'better-auth/node'
import cors from 'cors'
import express, { type Response } from 'express'
import type { MeResponse } from 'shared'
import { auth } from './auth.ts'
import { setClientIp } from './middleware/client-ip.ts'
import { requireAuth, type AuthLocals } from './middleware/require-auth.ts'
import { checkDatabase, db } from './prisma/db.ts'

const app = express()
const port = process.env.PORT ?? 3000

app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173', credentials: true }))

// Must stay above everything that uses Better Auth, which reads the address this sets
app.use(setClientIp)

// Must stay above any body parser such as express.json(), which would consume the request first
app.all('/api/auth/{*any}', toNodeHandler(auth))

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

// Every /api route below this line needs a signed-in user. Public routes go above it
app.use('/api', requireAuth)

app.get('/api/me', (_req, res: Response<MeResponse, AuthLocals>) => {
  const { id, name, email, role } = res.locals.user
  res.json({ user: { id, name, email, role } })
})

console.log(`Connected to database "${await checkDatabase()}"`)

const server = app.listen(port, (error) => {
  if (error) throw error
  console.log(`Server listening on http://localhost:${port}`)
})

function shutdown() {
  server.close(async () => {
    await db.$disconnect()
  })
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
