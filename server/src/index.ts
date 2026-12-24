import cors from 'cors'
import express from 'express'
import { checkDatabase, db } from './prisma/db.ts'

const app = express()
const port = process.env.PORT ?? 3000

app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173' }))

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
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
