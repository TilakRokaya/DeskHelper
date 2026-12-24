import cors from 'cors'
import express from 'express'

const app = express()
const port = process.env.PORT ?? 3000

app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173' }))

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.listen(port, (error) => {
  if (error) throw error
  console.log(`Server listening on http://localhost:${port}`)
})
