import { Router } from 'express'
import { db, PLAN_CONFIG, isValidPlan } from '../db.js'
import { requireAuth, publicUser } from '../middleware/auth.js'

export const billingRouter = Router()
billingRouter.use(requireAuth)

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000

function resetUsageIfDue(user) {
  const resetAt = new Date(user.usage_reset_at).getTime()
  if (Date.now() - resetAt < THIRTY_DAYS_MS) return user
  const now = new Date().toISOString()
  db.prepare('UPDATE users SET uploads_used = 0, linkedin_imports_used = 0, usage_reset_at = ? WHERE id = ?').run(
    now,
    user.id,
  )
  return db.prepare('SELECT * FROM users WHERE id = ?').get(user.id)
}

billingRouter.get('/plans', (_req, res) => {
  res.json({ plans: PLAN_CONFIG })
})

// NOT a real payment flow — there is no Stripe/payment-processor integration wired up (that
// requires the product owner's own Stripe account/API keys, which weren't available to set
// up). This endpoint exists so plan-based feature gating is real and demoable end-to-end;
// swap this implementation for a real checkout webhook handler once payment keys exist.
billingRouter.post('/upgrade', (req, res) => {
  const { plan } = req.body || {}
  if (!isValidPlan(plan)) {
    return res.status(400).json({ error: 'Unknown plan.' })
  }

  const credits = PLAN_CONFIG[plan].credits
  db.prepare('UPDATE users SET plan = ?, credits = ? WHERE id = ?').run(plan, credits, req.user.id)
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)
  res.json({ user: publicUser(updated), sandbox: true })
})

billingRouter.post('/usage/upload', (req, res) => {
  const user = resetUsageIfDue(req.user)
  const limit = (PLAN_CONFIG[user.plan] ?? PLAN_CONFIG.free).uploadsPerMonth
  if (user.uploads_used >= limit) {
    return res.status(402).json({
      error: `You've used all ${limit} resume uploads included in your plan this month.`,
      upgradeRequired: true,
    })
  }
  db.prepare('UPDATE users SET uploads_used = uploads_used + 1 WHERE id = ?').run(user.id)
  res.json({ ok: true, uploadsUsed: user.uploads_used + 1, limit })
})

billingRouter.post('/usage/linkedin-import', (req, res) => {
  const user = resetUsageIfDue(req.user)
  const limit = (PLAN_CONFIG[user.plan] ?? PLAN_CONFIG.free).linkedinPerMonth
  if (user.linkedin_imports_used >= limit) {
    return res.status(402).json({
      error: `You've used all ${limit} LinkedIn imports included in your plan this month.`,
      upgradeRequired: true,
    })
  }
  db.prepare('UPDATE users SET linkedin_imports_used = linkedin_imports_used + 1 WHERE id = ?').run(user.id)
  res.json({ ok: true, linkedinImportsUsed: user.linkedin_imports_used + 1, limit })
})
