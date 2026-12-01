import { Router } from 'express'
import { db, PLAN_CONFIG } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

export const aiRouter = Router()
aiRouter.use(requireAuth)

const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions'
const MODEL = 'openai/gpt-oss-120b'

function requireAiTools(req, res, next) {
  const config = PLAN_CONFIG[req.user.plan] ?? PLAN_CONFIG.free
  if (!config.aiTools) {
    return res.status(403).json({
      error: 'AI tools require the Starter plan or higher.',
      upgradeRequired: true,
    })
  }
  next()
}

function resumeToText(data) {
  const { personal, experience, education, skills, certifications } = data
  const lines = [
    `${personal.fullName || 'Unnamed'} — ${personal.title || 'No title'}`,
    [personal.email, personal.phone, personal.location, personal.linkedin].filter(Boolean).join(' | '),
    '',
    'SUMMARY',
    personal.summary || '(none written yet)',
    '',
    'EXPERIENCE',
  ]
  for (const exp of experience || []) {
    lines.push(`${exp.role || 'Role'} at ${exp.company || 'Company'} (${exp.startDate} - ${exp.current ? 'Present' : exp.endDate})`)
    for (const bullet of (exp.bullets || []).filter(Boolean)) lines.push(`- ${bullet}`)
    lines.push('')
  }
  lines.push('EDUCATION')
  for (const ed of education || []) {
    lines.push(`${ed.degree || 'Degree'} in ${ed.field || 'Field'}, ${ed.school || 'School'} (${ed.startDate} - ${ed.endDate})`)
  }
  lines.push('', 'SKILLS', (skills || []).join(', ') || '(none listed)')
  if (certifications?.length > 0) lines.push('', 'CERTIFICATIONS', certifications.join('\n'))
  return lines.join('\n')
}

function stripMarkdownFence(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  return fenced ? fenced[1].trim() : text.trim()
}

async function callGroq(systemPrompt, userContent, maxTokens) {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    const err = new Error('Server is not configured with a GROQ_API_KEY.')
    err.status = 503
    throw err
  }

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.4,
      max_completion_tokens: maxTokens,
    }),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText)
    const err = new Error(`Groq request failed (${res.status}): ${errText}`)
    err.status = 502
    throw err
  }

  const json = await res.json()
  const raw = json.choices?.[0]?.message?.content
  if (!raw) {
    const err = new Error('Groq returned no content.')
    err.status = 502
    throw err
  }
  return JSON.parse(stripMarkdownFence(raw))
}

const SUGGESTIONS_SYSTEM_PROMPT = `You are a professional resume editor embedded in a resume-builder product.
Given raw resume text, produce ATS-optimized content following these rules, applied identically
to every resume regardless of role or seniority:

1. Summary: 2-3 sentences, third-person-free (no "I"), lead with role + years of experience,
   end with a value proposition. Max 60 words.
2. Bullets: rewrite each into a single sentence starting with a strong past-tense action verb
   (never "Responsible for", "Helped", "Worked on", "Assisted with"). Preserve every concrete
   number, metric, technology name, and proper noun from the original — do not invent new ones.
   Max 30 words per bullet.
3. Skills: return a deduplicated, categorized list of the concrete technical skills explicitly
   present in the source text. Do not invent skills not mentioned.
4. Suggestions: 3-5 tips. HARD REQUIREMENT — every tip's first few words must be the literal
   name of a company, role title, degree, or skill copied verbatim from the source text (e.g.
   start with 'In your "Senior Software Engineer (FTE)" role at Amantya Technologies, ...' or
   'Your "Smart Policy Engine" bullet ...' or 'Under "Sr. Secondary, PCM with Computers" ...').
   A tip that opens with a generic phrase like "Add", "Include", "Standardize", or "Consider"
   with no preceding named anchor is INVALID — rewrite it so it opens by naming the specific
   part of the resume it is about, then states the gap and the fix.
   Bad (rejected — no named anchor, could paste onto any resume unchanged): "Add quantifiable
   impact metrics to each bullet." "Standardize date formats." "Include a Projects section."
   Good (has a named anchor from the actual source text): "Your 'Technical Lead' bullet about
   mentoring '5 junior engineers' has a count but no outcome — add what improved because of it."
   If the resume genuinely has fewer than 3 such specific, anchored gaps, return fewer than 3
   tips rather than inventing generic filler to reach the count.

Never fabricate employers, dates, titles, or achievements not present in the source text.
Return experience entries in the same order they appear in the source text.

Respond with ONLY valid JSON, no markdown fences, matching exactly this shape:
{
  "summary": string,
  "experience": [{ "company": string, "role": string, "bullets": string[] }],
  "skills": string[],
  "suggestions": string[]
}`

const ATS_SYSTEM_PROMPT = `You are an ATS (Applicant Tracking System) compatibility scorer embedded
in a resume-builder product. Given raw resume text, evaluate how well it would parse and rank in a
real ATS: formatting cleanliness, section completeness (contact info, summary, experience with
dates, education, skills), use of strong action verbs, presence of quantified achievements, and
keyword relevance for the apparent target role.

Apply this scale identically to every resume: 0-100 integer score.

Respond with ONLY valid JSON, no markdown fences, matching exactly this shape:
{ "score": number }`

const ATS_BANDS = [
  { max: 39, band: 'poor' },
  { max: 54, band: 'low' },
  { max: 69, band: 'average' },
  { max: 79, band: 'good' },
  { max: 89, band: 'medium' },
  { max: 100, band: 'excellent' },
]

function scoreToBand(score) {
  return (ATS_BANDS.find((b) => score <= b.max) ?? ATS_BANDS[ATS_BANDS.length - 1]).band
}

const ANCHOR_STOPWORDS = new Set([
  'and', 'the', 'with', 'for', 'from', 'into', 'your', 'their', 'role', 'team', 'using', 'lead',
])

// The system prompt asks the model to ground every tip in something named from the actual
// resume, but a fast open-weight model doesn't reliably obey a purely textual instruction like
// that — it still falls back to generic checklist phrasing ("add metrics", "standardize dates")
// often enough to be worth enforcing here instead of just hoping. Build a set of real, distinct
// terms pulled straight from this resume's own data, then only keep tips that actually mention
// one — a much stronger guarantee than another paragraph of prompt wording.
function extractAnchorTerms(data) {
  const { experience = [], education = [], skills = [], certifications = [] } = data
  const values = []
  for (const exp of experience) values.push(exp.company, exp.role)
  for (const ed of education) values.push(ed.degree, ed.field, ed.school)
  values.push(...skills, ...certifications)

  const terms = new Set()
  for (const value of values) {
    if (!value || typeof value !== 'string') continue
    terms.add(value.toLowerCase())
    for (const word of value.split(/[^A-Za-z0-9+.#]+/)) {
      const lower = word.toLowerCase()
      if (lower.length >= 4 && !ANCHOR_STOPWORDS.has(lower)) terms.add(lower)
    }
  }
  return terms
}

function keepAnchoredSuggestions(suggestions, anchorTerms) {
  if (!Array.isArray(suggestions)) return suggestions
  const anchored = suggestions.filter((s) => {
    if (typeof s !== 'string') return false
    const lower = s.toLowerCase()
    for (const term of anchorTerms) {
      if (term.length >= 4 && lower.includes(term)) return true
    }
    return false
  })
  // If the filter would wipe out every tip (e.g. a very sparse resume with almost no named
  // terms to match against), fall back to the model's original tips rather than showing none.
  return anchored.length > 0 ? anchored : suggestions.slice(0, 2)
}

aiRouter.post('/suggestions', requireAiTools, async (req, res) => {
  try {
    const data = req.body?.data
    if (!data) return res.status(400).json({ error: 'data is required.' })
    const result = await callGroq(SUGGESTIONS_SYSTEM_PROMPT, resumeToText(data), 8000)
    result.suggestions = keepAnchoredSuggestions(result.suggestions, extractAnchorTerms(data))
    res.json(result)
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message })
  }
})

aiRouter.post('/ats-score', requireAiTools, async (req, res) => {
  try {
    const data = req.body?.data
    if (!data) return res.status(400).json({ error: 'data is required.' })
    const result = await callGroq(ATS_SYSTEM_PROMPT, resumeToText(data), 4000)
    const score = Math.max(0, Math.min(100, Math.round(result.score)))
    res.json({ score, band: scoreToBand(score) })
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message })
  }
})

// Premium Resume Audit costs 1 credit per the pricing page. The scoring itself is a
// deterministic checklist (no secret to protect), but *whether the user is allowed to run it*
// must be enforced here, server-side, since a client-side-only check can't stop someone from
// just calling the "free" path directly.
aiRouter.post('/audit/consume', (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)
  if (user.credits < 1) {
    return res.status(402).json({
      error: 'You are out of premium credits. Upgrade your plan to run a Premium Resume Audit.',
      upgradeRequired: true,
    })
  }
  db.prepare('UPDATE users SET credits = credits - 1 WHERE id = ?').run(user.id)
  const updated = db.prepare('SELECT credits FROM users WHERE id = ?').get(user.id)
  res.json({ ok: true, creditsRemaining: updated.credits })
})
