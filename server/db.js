import Database from 'better-sqlite3'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const dbPath = join(__dirname, 'data', 'resumeblue.db')

export const db = new Database(dbPath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT,
    name TEXT NOT NULL,
    auth_provider TEXT NOT NULL DEFAULT 'local',
    google_id TEXT UNIQUE,
    plan TEXT NOT NULL DEFAULT 'free',
    credits INTEGER NOT NULL DEFAULT 0,
    uploads_used INTEGER NOT NULL DEFAULT 0,
    linkedin_imports_used INTEGER NOT NULL DEFAULT 0,
    usage_reset_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS resumes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    template TEXT NOT NULL DEFAULT 'classic',
    data TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_resumes_user_id ON resumes(user_id);
`)

// Lightweight migration for databases created before Google sign-in was added — SQLite can't
// drop a NOT NULL constraint via ALTER TABLE, but adding the two new nullable columns is
// enough for existing local-password accounts to keep working unchanged.
const existingColumns = db.prepare("PRAGMA table_info(users)").all().map((c) => c.name)
if (!existingColumns.includes('auth_provider')) {
  db.exec("ALTER TABLE users ADD COLUMN auth_provider TEXT NOT NULL DEFAULT 'local'")
}
if (!existingColumns.includes('google_id')) {
  // SQLite doesn't support an inline UNIQUE constraint in ALTER TABLE ADD COLUMN — a separate
  // unique index achieves the same guarantee.
  db.exec('ALTER TABLE users ADD COLUMN google_id TEXT')
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id)')
}

// Plan tiers actually enforced server-side — mirrors src/data/pricing.ts. 'free' is the true
// $0 default for a new signup (not shown on the pricing page, which only lists paid tiers);
// everything else matches the advertised plans so upgrading has a real, visible effect.
export const PLAN_CONFIG = {
  free: { label: 'Free', credits: 0, uploadsPerMonth: 1, linkedinPerMonth: 0, aiTools: false },
  basic: { label: 'Basic', credits: 0, uploadsPerMonth: 2, linkedinPerMonth: 2, aiTools: false },
  starter: { label: 'Starter', credits: 2, uploadsPerMonth: 5, linkedinPerMonth: 5, aiTools: true },
  pro: { label: 'Pro', credits: 5, uploadsPerMonth: 5, linkedinPerMonth: 5, aiTools: true },
  premium: { label: 'Premium', credits: 10, uploadsPerMonth: 10, linkedinPerMonth: 10, aiTools: true },
  ultimate: { label: 'Ultimate', credits: 15, uploadsPerMonth: 15, linkedinPerMonth: 15, aiTools: true },
}

export function isValidPlan(plan) {
  return Object.prototype.hasOwnProperty.call(PLAN_CONFIG, plan)
}
