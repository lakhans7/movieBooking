import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { authRouter } from './routes/auth.js'
import { resumesRouter } from './routes/resumes.js'
import { aiRouter } from './routes/ai.js'
import { billingRouter } from './routes/billing.js'
import { seedDemoUser } from './seed.js'

const app = express()
app.use(cors())
app.use(express.json({ limit: '2mb' }))

app.use('/api/auth', authRouter)
app.use('/api/resumes', resumesRouter)
app.use('/api/ai', aiRouter)
app.use('/api/billing', billingRouter)

app.get('/api/health', (_req, res) => res.json({ ok: true }))

const PORT = process.env.PORT || 4000

seedDemoUser()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`ResumeBlue API listening on http://localhost:${PORT}`)
    })
  })
  .catch((err) => {
    console.error('Failed to seed demo user:', err)
    process.exit(1)
  })
