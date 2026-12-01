import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { OAuth2Client } from 'google-auth-library'
import { randomUUID } from 'node:crypto'
import { db } from '../db.js'
import { requireAuth, signToken, publicUser } from '../middleware/auth.js'

export const authRouter = Router()

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID
const googleClient = GOOGLE_CLIENT_ID ? new OAuth2Client(GOOGLE_CLIENT_ID) : null

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

authRouter.post('/signup', async (req, res) => {
  const { email, password, name } = req.body || {}
  const normalizedEmail = String(email || '').trim().toLowerCase()
  const trimmedName = String(name || '').trim()

  if (!isValidEmail(normalizedEmail)) {
    return res.status(400).json({ error: 'Enter a valid email address.' })
  }
  if (!trimmedName) {
    return res.status(400).json({ error: 'Enter your name.' })
  }
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' })
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail)
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' })
  }

  const id = randomUUID()
  const passwordHash = await bcrypt.hash(password, 10)
  const now = new Date().toISOString()

  db.prepare(
    `INSERT INTO users (id, email, password_hash, name, plan, credits, uploads_used, linkedin_imports_used, usage_reset_at, created_at)
     VALUES (?, ?, ?, ?, 'free', 0, 0, 0, ?, ?)`,
  ).run(id, normalizedEmail, passwordHash, trimmedName, now, now)

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id)
  res.status(201).json({ token: signToken(id), user: publicUser(user) })
})

authRouter.post('/login', async (req, res) => {
  const { email, password } = req.body || {}
  const normalizedEmail = String(email || '').trim().toLowerCase()

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail)
  if (!user) {
    return res.status(401).json({ error: 'Incorrect email or password.' })
  }

  if (!user.password_hash) {
    return res.status(401).json({ error: 'This account uses Google Sign-In. Continue with Google instead.' })
  }

  const valid = await bcrypt.compare(String(password || ''), user.password_hash)
  if (!valid) {
    return res.status(401).json({ error: 'Incorrect email or password.' })
  }

  res.json({ token: signToken(user.id), user: publicUser(user) })
})

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) })
})

// "Sign in with Google" — the frontend uses Google Identity Services to get a signed ID token
// directly from Google, then hands it here. We verify it ourselves (never trust a client-
// asserted email) before creating or logging into an account. No Google client *secret* is
// needed for this flow — only the public Client ID, used as the expected audience.
authRouter.post('/google', async (req, res) => {
  if (!googleClient) {
    return res.status(503).json({ error: 'Google Sign-In is not configured on this server yet.' })
  }

  const { credential } = req.body || {}
  if (!credential) {
    return res.status(400).json({ error: 'Missing Google credential.' })
  }

  let payload
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID })
    payload = ticket.getPayload()
  } catch {
    return res.status(401).json({ error: 'Could not verify Google sign-in. Please try again.' })
  }

  if (!payload?.email || !payload.email_verified) {
    return res.status(401).json({ error: 'Your Google account email is not verified.' })
  }

  const normalizedEmail = payload.email.trim().toLowerCase()
  let user = db.prepare('SELECT * FROM users WHERE google_id = ?').get(payload.sub)

  if (!user) {
    // An existing local-password account with the same email gets Google linked to it, so the
    // same person can use either method afterward instead of hitting a duplicate-email error.
    const existingByEmail = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail)
    if (existingByEmail) {
      db.prepare('UPDATE users SET google_id = ? WHERE id = ?').run(payload.sub, existingByEmail.id)
      user = db.prepare('SELECT * FROM users WHERE id = ?').get(existingByEmail.id)
    } else {
      const id = randomUUID()
      const now = new Date().toISOString()
      db.prepare(
        `INSERT INTO users (id, email, password_hash, name, auth_provider, google_id, plan, credits, uploads_used, linkedin_imports_used, usage_reset_at, created_at)
         VALUES (?, ?, NULL, ?, 'google', ?, 'free', 0, 0, 0, ?, ?)`,
      ).run(id, normalizedEmail, payload.name || normalizedEmail, payload.sub, now, now)
      user = db.prepare('SELECT * FROM users WHERE id = ?').get(id)
    }
  }

  res.json({ token: signToken(user.id), user: publicUser(user) })
})
