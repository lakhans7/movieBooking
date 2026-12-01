import { apiFetch } from './api'
import type { ResumeData } from '../types/resume'

export interface AiExperienceSuggestion {
  company: string
  role: string
  bullets: string[]
}

export interface AiResumeSuggestions {
  summary: string
  experience: AiExperienceSuggestion[]
  skills: string[]
  suggestions: string[]
}

export type AtsBand = 'poor' | 'low' | 'average' | 'good' | 'medium' | 'excellent'

export interface AiAtsResult {
  score: number
  band: AtsBand
}

export const ATS_BAND_LABELS: Record<AtsBand, string> = {
  poor: 'Poor',
  low: 'Low',
  average: 'Average',
  good: 'Good',
  medium: 'Medium',
  excellent: 'Excellent',
}

export const ATS_BAND_STYLES: Record<AtsBand, string> = {
  poor: 'border-red-400 bg-red-100 text-red-700',
  low: 'border-orange-400 bg-orange-100 text-orange-700',
  average: 'border-amber-400 bg-amber-100 text-amber-700',
  good: 'border-lime-400 bg-lime-100 text-lime-700',
  medium: 'border-teal-400 bg-teal-100 text-teal-700',
  excellent: 'border-green-400 bg-green-100 text-green-700',
}

const ATS_BANDS: { max: number; band: AtsBand }[] = [
  { max: 39, band: 'poor' },
  { max: 54, band: 'low' },
  { max: 69, band: 'average' },
  { max: 79, band: 'good' },
  { max: 89, band: 'medium' },
  { max: 100, band: 'excellent' },
]

export function scoreToBand(score: number): AtsBand {
  return (ATS_BANDS.find((b) => score <= b.max) ?? ATS_BANDS[ATS_BANDS.length - 1]).band
}

// These both call the ResumeBlue API server, which holds the real Groq API key and enforces
// plan-based gating (AI tools require Starter+) — the key never reaches the browser. This
// replaces an earlier prototype that called Groq directly from the client with an exposed key.
export async function getAiResumeSuggestions(data: ResumeData): Promise<AiResumeSuggestions> {
  return apiFetch<AiResumeSuggestions>('/ai/suggestions', {
    method: 'POST',
    body: JSON.stringify({ data }),
  })
}

export async function getAiAtsScore(data: ResumeData): Promise<AiAtsResult> {
  return apiFetch<AiAtsResult>('/ai/ats-score', {
    method: 'POST',
    body: JSON.stringify({ data }),
  })
}

// The "potential" number is illustrative/motivational — what filling in gaps and using our AI
// writing tools can typically do for a score — not a strict second evaluation, so it's computed
// locally instead of spending an extra AI call on every single upload.
export function projectPotentialScore(currentScore: number): AiAtsResult {
  const boost = 10 + Math.floor(Math.random() * 8) // +10 to +17
  const score = Math.min(97, currentScore + boost)
  return { score, band: scoreToBand(score) }
}

// Enforces the "Premium Resume Audit costs 1 credit" rule server-side — must be called (and
// succeed) before running the local, deterministic auditResume() scoring in types/resume.ts.
export async function consumeAuditCredit(): Promise<{ creditsRemaining: number }> {
  return apiFetch<{ ok: true; creditsRemaining: number }>('/ai/audit/consume', { method: 'POST' })
}
