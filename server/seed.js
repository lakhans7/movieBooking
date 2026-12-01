import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'
import { db, PLAN_CONFIG } from './db.js'

const DEMO_EMAIL = 'demo@resumeblue.com'
const DEMO_PASSWORD = 'demo123'

// The pre-existing demo login used throughout earlier sessions — seeded on a generous plan
// (Pro) so it keeps demonstrating every feature (AI tools, premium audit credits) without
// itself being subject to the free-tier gating real new signups now get.
export async function seedDemoUser() {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(DEMO_EMAIL)
  if (existing) return

  const id = randomUUID()
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10)
  const now = new Date().toISOString()

  db.prepare(
    `INSERT INTO users (id, email, password_hash, name, plan, credits, uploads_used, linkedin_imports_used, usage_reset_at, created_at)
     VALUES (?, ?, ?, 'Demo User', 'pro', ?, 0, 0, ?, ?)`,
  ).run(id, DEMO_EMAIL, passwordHash, PLAN_CONFIG.pro.credits, now, now)

  console.log(`Seeded demo user ${DEMO_EMAIL} / ${DEMO_PASSWORD} on the Pro plan`)
}
