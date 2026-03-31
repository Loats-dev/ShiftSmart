import express from 'express'
import cors from 'cors'
import routes from './routes'

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true,
}))

app.use(express.json())

app.use('/api', routes)

app.get('/health', (_, res) => res.json({ ok: true, service: 'ShiftSmart API' }))

app.listen(PORT, () => {
  console.log(`🚀 ShiftSmart API running on http://localhost:${PORT}`)
})
