import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { db } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

export const resumesRouter = Router()
resumesRouter.use(requireAuth)

function toClient(row) {
  return {
    id: row.id,
    name: row.name,
    template: row.template,
    data: JSON.parse(row.data),
    updatedAt: row.updated_at,
  }
}

resumesRouter.get('/', (req, res) => {
  const rows = db
    .prepare('SELECT * FROM resumes WHERE user_id = ? ORDER BY updated_at DESC')
    .all(req.user.id)
  res.json({ resumes: rows.map(toClient) })
})

resumesRouter.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM resumes WHERE id = ?').get(req.params.id)
  if (!row || row.user_id !== req.user.id) {
    return res.status(404).json({ error: 'Resume not found.' })
  }
  res.json({ resume: toClient(row) })
})

resumesRouter.post('/', (req, res) => {
  const { name, template, data } = req.body || {}
  if (!name || !data) {
    return res.status(400).json({ error: 'name and data are required.' })
  }

  const id = randomUUID()
  const now = new Date().toISOString()
  db.prepare(
    `INSERT INTO resumes (id, user_id, name, template, data, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, req.user.id, name, template || 'classic', JSON.stringify(data), now, now)

  const row = db.prepare('SELECT * FROM resumes WHERE id = ?').get(id)
  res.status(201).json({ resume: toClient(row) })
})

resumesRouter.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM resumes WHERE id = ?').get(req.params.id)
  if (!existing || existing.user_id !== req.user.id) {
    return res.status(404).json({ error: 'Resume not found.' })
  }

  const { name, template, data } = req.body || {}
  const now = new Date().toISOString()
  db.prepare(
    `UPDATE resumes SET name = ?, template = ?, data = ?, updated_at = ? WHERE id = ?`,
  ).run(
    name ?? existing.name,
    template ?? existing.template,
    data ? JSON.stringify(data) : existing.data,
    now,
    req.params.id,
  )

  const row = db.prepare('SELECT * FROM resumes WHERE id = ?').get(req.params.id)
  res.json({ resume: toClient(row) })
})

resumesRouter.delete('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM resumes WHERE id = ?').get(req.params.id)
  if (!existing || existing.user_id !== req.user.id) {
    return res.status(404).json({ error: 'Resume not found.' })
  }
  db.prepare('DELETE FROM resumes WHERE id = ?').run(req.params.id)
  res.status(204).end()
})
