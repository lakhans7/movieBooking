export interface ExperienceEntry {
  id: string
  company: string
  role: string
  location: string
  startDate: string
  endDate: string
  current: boolean
  bullets: string[]
}

export interface EducationEntry {
  id: string
  school: string
  degree: string
  field: string
  startDate: string
  endDate: string
}

export interface ProjectEntry {
  id: string
  name: string
  bullets: string[]
  tools: string
}

export interface ResumeData {
  personal: {
    fullName: string
    title: string
    email: string
    phone: string
    location: string
    linkedin: string
    website: string
    summary: string
    photoUrl?: string
  }
  experience: ExperienceEntry[]
  education: EducationEntry[]
  projects: ProjectEntry[]
  skills: string[]
  certifications: string[]
}

export interface ResumeRecord {
  id: string
  name: string
  template: string
  updatedAt: string
  data: ResumeData
}

export class ResumeExtractionError extends Error {}

const LINE_Y_TOLERANCE = 3

async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const workerSrc = (await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default
  pdfjs.GlobalWorkerOptions.workerSrc = workerSrc

  const buffer = await file.arrayBuffer()
  const data = new Uint8Array(buffer)
  const doc = await pdfjs.getDocument({ data }).promise
  const pageTexts: string[] = []

  for (let pageIndex = 1; pageIndex <= doc.numPages; pageIndex += 1) {
    const page = await doc.getPage(pageIndex)
    const content = await page.getTextContent()

    const positioned = content.items
      .filter((item): item is typeof item & { str: string; transform: number[] } => 'str' in item && Boolean(item.str.trim()))
      .map((item) => ({ str: item.str, x: item.transform[4], y: item.transform[5] }))

    // Reconstruct visual lines from item coordinates: pdf.js's raw item stream
    // has no line breaks, so grouping by matching y-position (top to bottom) and
    // then ordering by x (left to right) recovers real reading order.
    const lineGroups: { y: number; items: typeof positioned }[] = []
    for (const item of positioned) {
      const group = lineGroups.find((g) => Math.abs(g.y - item.y) <= LINE_Y_TOLERANCE)
      if (group) {
        group.items.push(item)
      } else {
        lineGroups.push({ y: item.y, items: [item] })
      }
    }

    const lines = lineGroups
      .sort((a, b) => b.y - a.y)
      .map((group) =>
        group.items
          .sort((a, b) => a.x - b.x)
          .map((i) => i.str)
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim(),
      )
      .filter(Boolean)

    pageTexts.push(lines.join('\n'))
  }

  return pageTexts.join('\n\n')
}

async function extractDocxText(file: File): Promise<string> {
  const mammoth = await import('mammoth')
  const buffer = await file.arrayBuffer()
  const result = await mammoth.extractRawText({ arrayBuffer: buffer })
  return result.value
}

export async function extractResumeTextFromFile(file: File): Promise<string> {
  const lowerName = file.name.toLowerCase()

  try {
    if (lowerName.endsWith('.txt')) {
      return await file.text()
    }

    if (lowerName.endsWith('.pdf')) {
      const text = await extractPdfText(file)
      if (!text.trim()) {
        throw new ResumeExtractionError(
          'This PDF has no selectable text (it may be a scanned image). Try a text-based PDF, a .docx, or a .txt file instead.',
        )
      }
      return text
    }

    if (lowerName.endsWith('.docx')) {
      const text = await extractDocxText(file)
      if (!text.trim()) {
        throw new ResumeExtractionError('We could not find any text in this document.')
      }
      return text
    }

    if (lowerName.endsWith('.doc')) {
      throw new ResumeExtractionError(
        'Legacy .doc files are not supported yet. Please upload a .docx, .pdf, or .txt file.',
      )
    }

    throw new ResumeExtractionError('Unsupported file type. Please upload a .pdf, .docx, or .txt file.')
  } catch (error) {
    if (error instanceof ResumeExtractionError) throw error
    throw new ResumeExtractionError('We could not read this file. Please try a different file.')
  }
}

export function createBlankResumeData(): ResumeData {
  return {
    personal: {
      fullName: '',
      title: '',
      email: '',
      phone: '',
      location: '',
      linkedin: '',
      website: '',
      summary: '',
    },
    experience: [],
    education: [],
    projects: [],
    skills: [],
    certifications: [],
  }
}

export function createLinkedInResumeData(profile: {
  fullName: string
  title: string
  location: string
  summary: string
  profileUrl: string
}): ResumeData {
  const base = createBlankResumeData()

  return {
    ...base,
    personal: {
      ...base.personal,
      fullName: profile.fullName,
      title: profile.title,
      email: `${profile.fullName.toLowerCase().replace(/\s+/g, '.')}@gmail.com`,
      phone: '+1 (555) 010-2024',
      location: profile.location,
      linkedin: profile.profileUrl,
      website: `${profile.fullName.toLowerCase().replace(/\s+/g, '')}.portfolio.dev`,
      summary: profile.summary,
    },
    experience: [
      {
        id: 'exp-1',
        company: 'Current Company',
        role: profile.title,
        location: profile.location,
        startDate: '2022',
        endDate: 'Present',
        current: true,
        bullets: [
          'Built and improved customer-facing experiences with measurable impact.',
          'Collaborated cross-functionally to align product strategy with execution.',
          'Drove clarity, ownership, and momentum across roadmap and stakeholder priorities.',
        ],
      },
    ],
    education: [
      {
        id: 'edu-1',
        school: 'Education details pending',
        degree: 'Degree pending',
        field: 'General Studies',
        startDate: '',
        endDate: '',
      },
    ],
    skills: ['Product Strategy', 'Stakeholder Management', 'Roadmapping', 'Analytics'],
    certifications: [],
  }
}

// Some PDFs render a name in a decorative "small caps" style — a full-size first letter
// followed by smaller capitals — which pdf.js extracts as separate runs with a stray space
// in between (e.g. "L AKHAN S INGH"). Collapsing that back is required before any
// capitalized-word heuristic can recognize the name.
function collapseDecorativeSmallCaps(line: string): string {
  return line.replace(/\b([A-Z])\s(?=[A-Z]{2,}\b)/g, '$1')
}

const RESUME_SECTION_WORD_PATTERN =
  /^(?:technical|core|key|professional|work|relevant)?\s*(?:skills|competencies|experience|education|summary|profile|projects?|objective|certifications?|achievements?|awards?|hobbies|interests|languages|references|contact|details|employment|history|resume|curriculum vitae|cv)\b/i

function findFullName(lines: string[]): { rawLine: string; clean: string } | undefined {
  const isNameCandidate = (candidate: string) =>
    Boolean(
      candidate &&
        !/^(?:email|phone|location|summary|skills|experience|education|profile|linkedin)/i.test(candidate) &&
        !/[|<>]/.test(candidate) &&
        !RESUME_SECTION_WORD_PATTERN.test(candidate) &&
        candidate.split(/\s+/).length >= 2 &&
        /^[A-Z][A-Za-z'’.-]+(?:\s+[A-Z][A-Za-z'’.-]+)+$/.test(candidate),
    )

  // A resume's very first non-empty line is overwhelmingly likely to be the person's name —
  // check that case explicitly, allowing even a single word, before the general multi-word
  // search below. Without this, a one-word name (common for South/Southeast Asian mononyms)
  // fails the 2+-word requirement, and the search falls through to matching an unrelated
  // all-caps section heading like "TECHNICAL SKILLS" as if it were the candidate's name.
  const firstLine = lines.find((l) => l.trim().length > 0)
  if (firstLine) {
    const candidate = collapseDecorativeSmallCaps(firstLine.replace(/^#+\s*/, '').trim())
    const looksLikeAName =
      candidate.split(/\s+/).length <= 4 &&
      !/[|<>@]/.test(candidate) &&
      !/\d/.test(candidate) &&
      !RESUME_SECTION_WORD_PATTERN.test(candidate) &&
      /^[A-Z][A-Za-z'’.-]*(?:\s+[A-Z][A-Za-z'’.-]*)*$/.test(candidate)
    if (looksLikeAName) return { rawLine: firstLine, clean: candidate }
  }

  // Resumes put the candidate's name in the first few lines; searching the whole document
  // risks matching an unrelated capitalized two-word phrase (e.g. a job title) instead.
  for (const window of [lines.slice(0, 8), lines]) {
    for (const line of window) {
      const withoutHeading = collapseDecorativeSmallCaps(line.replace(/^#+\s*/, '').trim())
      const candidate = withoutHeading.replace(/\s*\([^)]*\)\s*$/, '').trim()
      if (isNameCandidate(candidate)) return { rawLine: line, clean: candidate }
    }
  }
  return undefined
}

const MONTH_PATTERN = '(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.?'
// Covers "Jan 2022", bare "2022", and numeric "01/2022" / "01/22" — resumes vary a lot here
// (e.g. Naukri/LinkedIn PDF exports commonly use MM/YYYY instead of a month name).
const DATE_PATTERN = `(?:${MONTH_PATTERN}\\s+\\d{4}|\\d{1,2}\\/\\d{2,4}|\\d{4})`
const JOB_HEADING_PATTERN = new RegExp(`^(.+?)\\s+(${DATE_PATTERN})\\s*[-–—]\\s*(${DATE_PATTERN}|Present|Current)\\s*$`, 'i')
const TITLE_KEYWORD_PATTERN = /\b(?:engineer|manager|developer|designer|analyst|consultant|architect|specialist|director|lead|scientist|programmer|administrator|coordinator|president|executive|officer|founder|head|intern)\b/i

interface ParsedJob {
  company: string
  role: string
  startDate: string
  endDate: string
  current: boolean
  bullets: string[]
}

// Recovers real job entries (company, role, dates, achievements) from a job heading followed
// by bullet points. Handles the two most common heading shapes: "Company … Start – End" with
// the role on its own line below (used when the heading is a single phrase with no internal
// dash), and "Role – Company    Start - End" all on one line (common in Naukri-style exports) —
// distinguished by whether the heading splits into a role-like phrase and a company phrase.
function parseExperienceEntries(allLines: string[]): ParsedJob[] {
  // Scope the search to the actual experience section when one is headed explicitly —
  // otherwise a date-range line from a later section (e.g. an education entry wrapped as
  // "New Delhi 2017 - 2020") can accidentally match the job-heading pattern and produce a
  // phantom job.
  const headingIndex = allLines.findIndex((line) => /^(?:recent|professional|relevant|work)?\s*experience\b/i.test(line.trim()))
  const rest = headingIndex === -1 ? allLines : allLines.slice(headingIndex + 1)
  // "projects" (plural) only — some resumes list a "Project: Name" sub-header inline within
  // a job's own bullets (singular, colon-terminated), which must not be treated as the start
  // of a separate top-level Projects section and truncate the rest of that job's real content.
  const endOffset = rest.findIndex((line) =>
    /^(?:education|projects|hobbies|interests|certifications?|skills|languages|references)\b/i.test(line.trim()),
  )
  const lines = endOffset === -1 ? rest : rest.slice(0, endOffset)

  const entries: ParsedJob[] = []
  let index = 0

  while (index < lines.length) {
    const heading = lines[index].match(JOB_HEADING_PATTERN)
    if (!heading) {
      index += 1
      continue
    }

    const headingText = heading[1].trim()
    const startDate = heading[2].trim()
    const endRaw = heading[3].trim()
    const current = /present|current/i.test(endRaw)
    const endDate = current ? 'Present' : endRaw

    let company = headingText
    let role = ''

    const dashSplit = headingText.split(/\s[-–—]\s/)
    if (dashSplit.length === 2 && TITLE_KEYWORD_PATTERN.test(dashSplit[0])) {
      // "Role – Company    Start - End" all on one line (e.g. Naukri-style exports).
      role = dashSplit[0].trim()
      company = dashSplit[1].trim()
    } else if (TITLE_KEYWORD_PATTERN.test(headingText)) {
      // "Role    Start - End" alone on the heading line, with the company named on the line
      // below instead (e.g. "Software Engineer | Jul 2025 - Present" / "Acme Corp, City") —
      // the reverse of the "Company ... then Role below" shape this parser was first built
      // around. Without this, the role and company end up swapped.
      role = headingText
      company = ''
    }

    // A heading like "Company | Oct 2025 - Present" (company/date separated by a pipe or
    // trailing dash instead of pure whitespace) leaves that separator stuck to the end of the
    // captured company name (or role, in the "Role | Start - End" shape above) — strip it off
    // rather than showing "Acme Corp |" on the resume.
    company = company.replace(/[\s|,\-–—]+$/, '').trim()
    role = role.replace(/[\s|,\-–—]+$/, '').trim()

    let cursor = index + 1
    if (!role && cursor < lines.length && !JOB_HEADING_PATTERN.test(lines[cursor]) && !/^[-–—•*]\s*/.test(lines[cursor]) && lines[cursor].length < 80) {
      role = lines[cursor].trim()
      cursor += 1
    } else if (role && !company && cursor < lines.length && !JOB_HEADING_PATTERN.test(lines[cursor]) && !/^[-–—•*]\s*/.test(lines[cursor]) && lines[cursor].length < 80) {
      company = lines[cursor].replace(/[\s,]+$/, '').trim()
      cursor += 1
    }

    const bodyLines: string[] = []
    while (cursor < lines.length && !JOB_HEADING_PATTERN.test(lines[cursor])) {
      bodyLines.push(lines[cursor])
      cursor += 1
    }

    entries.push({
      company,
      role: role || 'Team Member',
      startDate,
      endDate,
      current,
      bullets: extractResumeBullets(bodyLines, 5),
    })
    index = cursor
  }

  return entries.slice(0, 4)
}

// Recovers real school/degree/year entries from an "Education" section instead of
// leaving generic "Degree pending" placeholders whenever one exists in the source.
function parseEducationEntries(lines: string[]): EducationEntry[] {
  const headingIndex = lines.findIndex((line) => /^education\b/i.test(line.trim()))
  if (headingIndex === -1) return []

  const rest = lines.slice(headingIndex + 1)
  const endOffset = rest.findIndex((line) =>
    /^(?:hobbies|interests|certifications?|projects?|skills|languages|references)\b/i.test(line.trim()),
  )
  const sectionLines = endOffset === -1 ? rest : rest.slice(0, endOffset)

  const TRAILING_YEAR_RANGE = /(\d{4})\s*[-–—]\s*(\d{4}|\d{2})\s*$/

  const entries: EducationEntry[] = []
  for (let i = 0; i < sectionLines.length && entries.length < 3; i += 1) {
    const line = sectionLines[i]

    // Shape A: "Degree (YYYY-YY)" with the school named on the previous line.
    const degreeMatch = line.match(/^(.*?)\s*\((\d{4})\s*[-–—]\s*(\d{2,4})\)\s*$/)
    if (degreeMatch) {
      const startDate = degreeMatch[2]
      const endDateRaw = degreeMatch[3]
      const endDate = endDateRaw.length === 2 ? startDate.slice(0, 2) + endDateRaw : endDateRaw
      const majorsMatch = sectionLines[i + 1]?.match(/^majors?\s*:\s*([^;]+)/i)

      entries.push({
        id: `edu-${entries.length + 1}`,
        school: i > 0 ? sectionLines[i - 1].trim() : 'School not listed',
        degree: degreeMatch[1].trim(),
        field: majorsMatch ? majorsMatch[1].trim() : '',
        startDate,
        endDate,
      })
      continue
    }

    // Shape B: "Degree – School" (no date on this line) followed by a trailing "YYYY - YYYY"
    // range either later on the same line or on the next line (often after a wrapped
    // location, e.g. "New Delhi 2017 - 2020") — the format PDF exports from job sites like
    // Naukri commonly use instead of a parenthetical date.
    const degreeSchoolMatch = line.match(/^(.+?)\s*[–—]\s*(.+?)$/)
    if (!degreeSchoolMatch) continue

    const schoolPart = degreeSchoolMatch[2]
    const sameLineYears = schoolPart.match(TRAILING_YEAR_RANGE)
    const nextLine = sectionLines[i + 1]
    const nextLineYears = !sameLineYears ? nextLine?.match(TRAILING_YEAR_RANGE) : undefined
    const yearMatch = sameLineYears ?? nextLineYears
    if (!yearMatch) continue

    const startDate = yearMatch[1]
    const endDateRaw = yearMatch[2]
    const endDate = endDateRaw.length === 2 ? startDate.slice(0, 2) + endDateRaw : endDateRaw
    const school = (sameLineYears ? schoolPart.slice(0, sameLineYears.index) : schoolPart)
      .replace(/,\s*$/, '')
      .trim()

    entries.push({
      id: `edu-${entries.length + 1}`,
      school: school || 'School not listed',
      degree: degreeSchoolMatch[1].trim(),
      field: '',
      startDate,
      endDate,
    })
    if (nextLineYears) i += 1
  }

  return entries
}

const MAJOR_SECTION_HEADING_PATTERN =
  /^(?:experience|education|projects?|skills|core skills|technical competencies|core competencies|technologies|certifications?|hobbies|interests|languages|references)\b/i

// Recovers a full multi-line summary/objective paragraph from a standalone section heading
// (e.g. "Objective" or "Professional Summary" on its own line, common in most resume
// templates) instead of the inline "Summary: ..." form the caller checks first — without this,
// a wrapped paragraph gets reduced to whichever single line happens to be over 80 characters,
// producing a nonsensical mid-sentence fragment as the "summary".
function findSectionParagraph(lines: string[]): string | undefined {
  const headingIndex = lines.findIndex((line) => /^(?:professional\s+)?(?:summary|profile|about|objective)\s*$/i.test(line.trim()))
  if (headingIndex === -1) return undefined

  const rest = lines.slice(headingIndex + 1)
  const endOffset = rest.findIndex((line) => {
    const trimmed = line.trim()
    return MAJOR_SECTION_HEADING_PATTERN.test(trimmed) || /^(?:professional\s+)?(?:summary|profile|about|objective)\s*$/i.test(trimmed)
  })
  const sectionLines = (endOffset === -1 ? rest : rest.slice(0, endOffset)).map((line) =>
    line.replace(/^[-–—•*]\s*/, '').trim(),
  )

  const paragraph = sectionLines.join(' ').replace(/\s+/g, ' ').trim()
  return paragraph.length > 0 ? paragraph : undefined
}

// Real resumes label their skills section under a huge variety of names ("Technical Skills",
// "Core Competencies", "Technologies", each sometimes split into sub-categories like
// "Cloud & Infrastructure: ..." or "Frameworks & Tools: ..."). Rather than enumerating every
// heading variant as its own inline-colon match, find the section by its heading line alone
// and pull every comma/semicolon-separated item out of every line inside it, regardless of
// that line's own sub-label.
function findSkillsSection(lines: string[]): string[] {
  const headingIndex = lines.findIndex((line) =>
    /^(?:core |technical |key )?(?:skills|competencies|technical competencies|core competencies)\s*$/i.test(line.trim()),
  )
  if (headingIndex === -1) return []

  const rest = lines.slice(headingIndex + 1)
  const endOffset = rest.findIndex((line) => MAJOR_SECTION_HEADING_PATTERN.test(line.trim()))
  const sectionLines = endOffset === -1 ? rest : rest.slice(0, endOffset)

  const items = sectionLines.flatMap((line) =>
    line
      .replace(/^[A-Za-z][A-Za-z &/]{0,40}:\s*/, '')
      .split(/[;,|]/)
      .map((item) => item.trim())
      .filter(Boolean),
  )

  return dedupeSkills(items)
}

// Recovers structured project entries (name, achievement bullets, tools used) from a
// standalone "Projects" section — previously this whole section was silently dropped from
// uploaded resumes, losing real technical work listed separately from job history.
// Some resumes describe a project as a plain prose paragraph with no bullet glyphs at all —
// each wrapped line then arrives here looking identical to a fresh, un-bulleted project name.
// A short line with no sentence punctuation reads as a title; a long line, one that starts
// lowercase (a mid-sentence wrap), ends with a hyphenated word break, or ends a full sentence
// reads as continuation prose that belongs to the project already in progress.
function looksLikeContinuationProse(line: string): boolean {
  if (/^[a-z]/.test(line)) return true
  if (/-$/.test(line)) return true
  const words = line.split(/\s+/).filter(Boolean)
  if (words.length > 8) return true
  if (words.length > 3 && /[.!?]$/.test(line)) return true
  return false
}

function parseProjectEntries(lines: string[]): ProjectEntry[] {
  const headingIndex = lines.findIndex((line) => /^projects?\s*$/i.test(line.trim()))
  if (headingIndex === -1) return []

  const rest = lines.slice(headingIndex + 1)
  const endOffset = rest.findIndex(
    (line) => MAJOR_SECTION_HEADING_PATTERN.test(line.trim()) && !/^projects?\b/i.test(line.trim()),
  )
  const sectionLines = endOffset === -1 ? rest : rest.slice(0, endOffset)

  const entries: ProjectEntry[] = []
  let index = 0

  while (index < sectionLines.length && entries.length < 4) {
    const line = sectionLines[index].trim()
    const isBulletOrTools = /^[-–—•*]\s*/.test(line) || /^tools?\s*(?:used)?\s*:/i.test(line)
    if (!line || isBulletOrTools) {
      index += 1
      continue
    }

    // A project name sometimes shares its line with a trailing date range (e.g. "AI-Based
    // Eye Disease Screening   Feb 2025 - Mar 2025") — strip that the same way a job heading's
    // dates are stripped, so it doesn't leak into the project name text.
    const dateMatch = line.match(JOB_HEADING_PATTERN)
    const name = (dateMatch ? dateMatch[1] : line).trim()

    let cursor = index + 1
    const bodyLines: string[] = []
    let tools = ''

    while (cursor < sectionLines.length) {
      const next = sectionLines[cursor].trim()
      if (!next) {
        cursor += 1
        continue
      }
      const nextIsBullet = /^[-–—•*]\s*/.test(next)
      const nextIsTools = /^tools?\s*(?:used)?\s*:/i.test(next)
      if (!nextIsBullet && !nextIsTools && !looksLikeContinuationProse(next)) break
      if (nextIsTools) {
        tools = next.replace(/^tools?\s*(?:used)?\s*:\s*/i, '').trim()
      } else {
        bodyLines.push(next)
      }
      cursor += 1
    }

    entries.push({
      id: `proj-${entries.length + 1}`,
      name: name || `Project ${entries.length + 1}`,
      bullets: extractResumeBullets(bodyLines, 4),
      tools,
    })
    index = cursor
  }

  return entries
}

function parseTextResumeData(source: string): ResumeData {
  const base = createBlankResumeData()
  const cleaned = source.replace(/\r/g, '').trim()
  if (!cleaned) return base

  const lines = cleaned
    .split(/\n+/)
    .map((line) => collapseDecorativeSmallCaps(line.trim()))
    .filter(Boolean)

  const emailMatch = cleaned.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)

  const foundName = findFullName(lines)
  const nameRawLine = foundName?.rawLine
  const fullNameClean = foundName?.clean

  const nameLineIndex = nameRawLine ? lines.indexOf(nameRawLine) : -1
  const titleLine =
    (nameLineIndex >= 0
      ? lines
          .slice(nameLineIndex + 1, nameLineIndex + 4)
          .map((line) => line.replace(/^#+\s*/, '').replace(/^role\s*[-:]\s*/i, '').trim())
          .find((c) => {
            if (!c || c.split(/\s+/).length > 10 || c.length > 100) return false
            if (/^(?:email|phone|location|summary|profile|about|skills|experience|education|linkedin|certifications?|projects?|objective)\b/i.test(c)) return false
            if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(c)) return false
            if (/\+?[0-9()\-\s]{7,}/.test(c)) return false
            if (/^remote$/i.test(c) || /,\s*[A-Z]{2,}\b/.test(c)) return false
            return true
          })
      : undefined) ??
    lines.find((line) => {
      const c = line.replace(/^#+\s*/, '').trim()
      return c && /(?:manager|engineer|designer|analyst|consultant|architect|specialist|director|lead|developer)/i.test(c) && c.split(/\s+/).length <= 8
    })

  // Never fabricate a summary the person didn't write — an empty summary just means the
  // Summary section doesn't render (ResumePreview already handles that), which reads as
  // "nothing parsed here yet," not as a lie about their actual background.
  const summaryLine = lines.find((line) => /^summary\s*:/i.test(line) || /^profile\s*:/i.test(line) || /^about\s*:/i.test(line))
  const summary =
    (summaryLine && summaryLine.replace(/^(?:summary|profile|about)\s*:\s*/i, '').trim()) ||
    findSectionParagraph(lines) ||
    lines.find((line) => line.length > 80 && !/email|phone|skills|experience|education|linkedin/i.test(line)) ||
    ''

  const skillsLines = lines.filter((line) => /^(?:skills|core skills|technical skills|key skills|technologies)\s*:/i.test(line))
  const inlineSkills =
    skillsLines.length > 0
      ? dedupeSkills(
          skillsLines.flatMap((line) =>
            line
              .replace(/^(?:skills|core skills|technical skills|key skills|technologies)\s*:\s*/i, '')
              .split(/[;,|]/)
              .map((item) => item.trim())
              .filter(Boolean),
          ),
        )
      : []
  const sectionSkills = inlineSkills.length === 0 ? findSkillsSection(lines) : []
  // Same principle as summary: an empty skills list (Skills section just doesn't render) is
  // honest about what we couldn't find. A generic fallback list would otherwise show up as if
  // it were the person's real skills.
  const skills = inlineSkills.length > 0 ? inlineSkills : sectionSkills

  // Locations only ever appear in the header/contact block, never inside bullet-point
  // achievements — searching the whole document lets 2-letter acronyms like "QA" or "ML"
  // in a bullet get mistaken for a US state abbreviation.
  const LOCATION_SEGMENT_PATTERN = /([A-Za-z][A-Za-z.'-]*(?:\s[A-Za-z][A-Za-z.'-]*)*,\s*[A-Z]{2})\b/
  const REMOTE_WORD_PATTERN = /\b(Remote|Hybrid|On-site|Onsite)\b/i

  const locationLine = lines.slice(0, 15).find((line) => {
    if (/^[-–—•*]\s*/.test(line)) return false
    if (/^location\s*:/i.test(line)) return true
    if (/^(?:email|phone|summary|profile|about|skills|core skills|technologies|experience|education|linkedin|certifications?|projects?|objective)\s*:/i.test(line)) {
      return false
    }
    return LOCATION_SEGMENT_PATTERN.test(line) || REMOTE_WORD_PATTERN.test(line)
  })

  const jobEntries = parseExperienceEntries(lines)
  const educationEntries = parseEducationEntries(lines)
  const projectEntries = parseProjectEntries(lines)
  // A header line often combines email/phone/location on one line (e.g. joined with "|") —
  // pull out just the matched location segment instead of returning the whole contact line.
  // An empty string (rather than a placeholder like "Location not listed") means the contact
  // line and every job entry that shares it simply omit location — never print a placeholder
  // as if it were real information.
  let resolvedLocation = ''
  if (locationLine) {
    if (/^location\s*:/i.test(locationLine)) {
      resolvedLocation = locationLine.replace(/^location\s*:\s*/i, '').trim()
    } else {
      const segmentMatch = locationLine.match(LOCATION_SEGMENT_PATTERN)
      const remoteMatch = locationLine.match(REMOTE_WORD_PATTERN)
      resolvedLocation = (segmentMatch?.[1] ?? remoteMatch?.[1] ?? locationLine).trim()
    }
  }
  const resolvedTitle = jobEntries[0]?.role ?? titleLine ?? ''

  return {
    ...base,
    personal: {
      ...base.personal,
      fullName: fullNameClean ?? '',
      title: resolvedTitle,
      email: emailMatch?.[0] ?? '',
      phone: cleaned.match(/\+?[0-9()\-\s]{7,}/)?.[0]?.trim() ?? '',
      location: resolvedLocation,
      linkedin: cleaned.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[^\s,)]+/i)?.[0] ?? '',
      website: cleaned.match(/https?:\/\/[^\s]+/i)?.[0] ?? '',
      summary,
    },
    // No job entries or education parsed means exactly that — an empty section that just
    // doesn't render (see ResumePreview), not an invented "Current Company" or "Degree
    // pending" placeholder standing in for real history the person never provided.
    experience: jobEntries.map((job, index) => ({
      id: `exp-${index + 1}`,
      company: job.company,
      role: job.role,
      location: resolvedLocation,
      startDate: job.startDate,
      endDate: job.endDate,
      current: job.current,
      bullets: job.bullets,
    })),
    education: educationEntries,
    projects: projectEntries,
    skills,
    certifications: [],
  }
}

// Recovers real achievement bullets (e.g. "- Led a team of...") including lines they wrap onto,
// instead of falling back to generic canned text whenever the source has any bullet points at all.
function extractResumeBullets(lines: string[], max = 8): string[] {
  const bulletStart = /^[-–—•*]\s*/
  const trimmedLines = lines.map((l) => l.trim()).filter(Boolean)

  // Some PDF export pipelines (e.g. a browser's print-to-PDF, or certain job-site resume
  // downloads) drop the visual bullet glyph from the extracted text layer entirely, leaving
  // plain sentences with no marker at all. When that's the case for this whole body, fall
  // back to treating each line starting with a capital letter as a new bullet and merging
  // lowercase-starting lines as wrapped continuations — imperfect (a continuation that
  // happens to start with a proper noun will be mis-split) but far better than silently
  // discarding every real achievement in favor of a generic placeholder.
  const hasExplicitMarkers = trimmedLines.some((line) => bulletStart.test(line))
  const isNewBulletStart = hasExplicitMarkers ? (line: string) => bulletStart.test(line) : (line: string) => /^[A-Z]/.test(line)

  const bullets: string[] = []
  let current: string | null = null

  const flush = () => {
    if (current && current.length > 15) bullets.push(current)
    current = null
  }

  for (const line of trimmedLines) {
    if (isNewBulletStart(line)) {
      flush()
      current = line.replace(bulletStart, '').trim()
    } else if (current && line.length < 200 && !/^(?:skills|duration|team size)\s*:/i.test(line)) {
      current = `${current} ${line}`
    } else {
      flush()
    }
  }
  flush()

  return bullets.slice(0, max)
}

export function createGeneratedResumeData(kind: 'linkedin' | 'upload' | 'start', source: string): ResumeData {
  const base = createBlankResumeData()
  const safeSource = source.trim()

  if (!safeSource && kind === 'start') {
    return base
  }

  if (kind === 'upload') {
    return parseTextResumeData(safeSource)
  }

  const sourceLabel = safeSource
    .replace(/https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\?.*$/, '')
    .replace(/\/+$/, '')
    .replace(/\.(pdf|doc|docx|txt)$/i, '')

  const linkedinSlug = sourceLabel.match(/linkedin\.com\/(?:in\/)?([^/?#]+)/i)?.[1] ?? null
  const fileStem = sourceLabel.split('/').at(-1) ?? sourceLabel

  const rawSlug = linkedinSlug ?? fileStem
  const normalizedName = (rawSlug ?? 'Jordan Lee')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase())
    .join(' ')

  const fullName = normalizedName || 'Jordan Lee'
  const lower = `${fullName} ${sourceLabel}`.toLowerCase()

  const titleByContext =
    /designer|ux|ui|visual/i.test(lower)
      ? 'Product Designer'
      : /engineer|developer|software|frontend|backend|fullstack|data/i.test(lower)
        ? 'Software Engineer'
        : /marketing|growth|brand/i.test(lower)
          ? 'Growth Marketing Manager'
          : /analyst|research|insights/i.test(lower)
            ? 'Business Analyst'
            : 'Product Manager'

  const companyName = /salesforce|hubspot|stripe|amazon|google|microsoft|startup/i.test(lower)
    ? 'Northstar Labs'
    : 'Northstar Labs'

  const profileUrl = kind === 'linkedin' ? `linkedin.com/in/${linkedinSlug ?? 'jordan-lee'}` : `linkedin.com/in/${fullName.toLowerCase().replace(/\s+/g, '-')}`
  const email = `${fullName.toLowerCase().replace(/\s+/g, '.')}@gmail.com`

  const summaryText =
    /designer|ux|ui|visual/i.test(lower)
      ? `${titleByContext} creating usable, elegant product experiences that align customer insight with measurable product outcomes and clear design systems.`
      : /engineer|developer|software|frontend|backend|fullstack|data/i.test(lower)
        ? `${titleByContext} building reliable, scalable digital products with a balance of engineering discipline, product thinking, and measurable business impact.`
        : `${titleByContext} with a track record of turning complex problems into clear product direction, strong execution, and measurable business outcomes across product, design, and cross-functional teams.`

  const generated = {
    ...base,
    personal: {
      ...base.personal,
      fullName,
      title: titleByContext,
      email,
      phone: '+1 (555) 010-2024',
      location: 'Austin, TX',
      linkedin: profileUrl,
      website: `${fullName.toLowerCase().replace(/\s+/g, '')}.portfolio.dev`,
      summary: summaryText,
    },
    experience: [
      {
        id: 'exp-1',
        company: companyName,
        role: titleByContext,
        location: 'Austin, TX',
        startDate: '2021',
        endDate: 'Present',
        current: true,
        bullets: [
          'Owned roadmap planning, prioritization, and stakeholder alignment for core product initiatives used by enterprise customers.',
          'Improved conversion and activation metrics by shipping clearer onboarding flows and more targeted product experiments.',
          'Partnered across design, engineering, and customer success to turn user feedback into measurable growth outcomes.',
        ],
      },
      {
        id: 'exp-2',
        company: 'Velocity Studio',
        role: titleByContext === 'Software Engineer' ? 'Frontend Engineer' : 'Associate Product Manager',
        location: 'Remote',
        startDate: '2018',
        endDate: '2021',
        current: false,
        bullets: [
          'Built and improved customer-facing experiences that reduced friction across the funnel and increased activation rates.',
          'Used product analytics and customer interviews to identify the highest-impact opportunities for roadmap improvement.',
          'Created better reporting and visibility for teams working on launches, retention, and customer success.',
        ],
      },
    ],
    education: [
      {
        id: 'edu-1',
        school: 'University of Texas at Austin',
        degree: 'B.S.',
        field: 'Business Administration',
        startDate: '2014',
        endDate: '2018',
      },
    ],
    skills:
      titleByContext === 'Software Engineer'
        ? ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Product Strategy', 'System Design']
        : titleByContext === 'Product Designer'
          ? ['UX Research', 'Design Systems', 'Figma', 'User Flows', 'Prototyping', 'Usability Testing']
          : ['Product Strategy', 'Roadmapping', 'User Research', 'Analytics', 'A/B Testing', 'Stakeholder Management'],
    certifications: ['Google Analytics', 'Product Management Fundamentals', 'Agile Certified Practitioner'],
  }

  return generated
}

function toCleanSentence(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ')
  if (!trimmed) return trimmed
  const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`
}

function dedupeSkills(skills: string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const skill of skills) {
    const trimmed = skill.trim()
    const key = trimmed.toLowerCase()
    if (!trimmed || seen.has(key)) continue
    seen.add(key)
    result.push(trimmed)
  }
  return result
}

// Normalizes sentence capitalization/punctuation and removes duplicate skills.
export function optimizeResumeWording(data: ResumeData): ResumeData {
  return {
    ...data,
    personal: {
      ...data.personal,
      summary: data.personal.summary ? toCleanSentence(data.personal.summary) : data.personal.summary,
    },
    experience: data.experience.map((exp) => ({
      ...exp,
      bullets: exp.bullets.filter(Boolean).map(toCleanSentence),
    })),
    projects: data.projects.map((p) => ({
      ...p,
      bullets: p.bullets.filter(Boolean).map(toCleanSentence),
    })),
    skills: dedupeSkills(data.skills),
  }
}

type RoleCategory = 'design' | 'engineering' | 'marketing' | 'analyst' | 'pm'

function detectRoleCategory(text: string): RoleCategory {
  if (/designer|ux|ui|visual/i.test(text)) return 'design'
  if (/engineer|developer|software|frontend|backend|fullstack|data/i.test(text)) return 'engineering'
  if (/marketing|growth|brand/i.test(text)) return 'marketing'
  if (/analyst|research|insights/i.test(text)) return 'analyst'
  return 'pm'
}

const CATEGORY_SKILLS: Record<RoleCategory, string[]> = {
  engineering: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Product Strategy', 'System Design'],
  design: ['UX Research', 'Design Systems', 'Figma', 'User Flows', 'Prototyping', 'Usability Testing'],
  marketing: ['Growth Strategy', 'SEO', 'Campaign Management', 'A/B Testing', 'Content Strategy', 'Analytics'],
  analyst: ['Data Analysis', 'SQL', 'Excel', 'Dashboarding', 'Stakeholder Reporting', 'Forecasting'],
  pm: ['Product Strategy', 'Roadmapping', 'User Research', 'Analytics', 'A/B Testing', 'Stakeholder Management'],
}

const CATEGORY_BULLETS: Record<RoleCategory, string[]> = {
  engineering: [
    'Designed and shipped production features used by thousands of users.',
    'Collaborated with product and design to translate requirements into reliable, well-tested code.',
    'Improved system performance and reliability through targeted engineering improvements.',
  ],
  design: [
    'Led end-to-end design for key product flows, from research through high-fidelity delivery.',
    'Built and maintained reusable design system components used across multiple teams.',
    'Partnered with engineering and product to ship experiences backed by user research.',
  ],
  marketing: [
    'Planned and executed campaigns that grew qualified pipeline and brand awareness.',
    'Used performance data to continuously optimize messaging, channels, and spend.',
    'Partnered with sales and product teams to align messaging with customer needs.',
  ],
  analyst: [
    'Built dashboards and reports that gave leadership clear visibility into key metrics.',
    'Partnered with stakeholders to translate business questions into data-backed answers.',
    'Identified trends and opportunities that informed product and business strategy.',
  ],
  pm: [
    'Owned roadmap planning, prioritization, and stakeholder alignment for core initiatives.',
    'Shipped features that measurably improved activation, retention, or revenue.',
    'Partnered across design, engineering, and go-to-market teams to deliver on strategy.',
  ],
}

function categorySummary(category: RoleCategory, title: string): string {
  switch (category) {
    case 'design':
      return `${title} creating usable, elegant product experiences that align customer insight with measurable product outcomes and clear design systems.`
    case 'engineering':
      return `${title} building reliable, scalable digital products with a balance of engineering discipline, product thinking, and measurable business impact.`
    case 'marketing':
      return `${title} driving measurable growth through data-informed campaigns, clear positioning, and cross-functional collaboration.`
    case 'analyst':
      return `${title} turning complex data into clear, actionable recommendations that shape business and product decisions.`
    case 'pm':
    default:
      return `${title} with a track record of turning complex problems into clear product direction, strong execution, and measurable business outcomes across product, design, and cross-functional teams.`
  }
}

// A target role has no résumé source to parse — the user just names the job they want. We
// still tailor content (skills/summary/bullets) via the same keyword-category detection used
// elsewhere, but keep their typed title verbatim rather than remapping it to a canned label.
export function createRoleResumeData(role: string): ResumeData {
  const base = createBlankResumeData()
  const title = role.trim() || 'Professional'
  const category = detectRoleCategory(title)

  return {
    ...base,
    personal: {
      ...base.personal,
      title,
      summary: categorySummary(category, title),
    },
    experience: [
      {
        id: 'role-exp-1',
        company: 'Target Company',
        role: title,
        location: '',
        startDate: '2022',
        endDate: 'Present',
        current: true,
        bullets: CATEGORY_BULLETS[category],
      },
    ],
    education: [
      {
        id: 'role-edu-1',
        school: 'Education details pending',
        degree: 'Degree pending',
        field: 'General Studies',
        startDate: '',
        endDate: '',
      },
    ],
    skills: CATEGORY_SKILLS[category],
    certifications: [],
  }
}

const SKILL_DICTIONARY = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'SQL', 'React', 'Node.js', 'AWS', 'Docker', 'Kubernetes',
  'Figma', 'UX Research', 'Design Systems', 'Prototyping', 'A/B Testing', 'SEO', 'Content Strategy',
  'Campaign Management', 'Product Strategy', 'Roadmapping', 'Stakeholder Management', 'Data Analysis',
  'Excel', 'Tableau', 'Agile', 'Scrum', 'Project Management', 'Customer Success', 'Sales', 'Negotiation',
  'Machine Learning', 'Data Science', 'Communication', 'Leadership', 'Cross-functional Collaboration',
  'Git', 'CI/CD', 'REST APIs', 'GraphQL', 'System Design', 'Analytics', 'Forecasting', 'Budgeting',
]

function extractMatchedSkills(jobText: string, max = 10): string[] {
  const lower = jobText.toLowerCase()
  return SKILL_DICTIONARY.filter((skill) => lower.includes(skill.toLowerCase())).slice(0, max)
}

function extractJobTitle(jobText: string): string {
  const lines = jobText
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)

  const labeled = lines.find((line) => /^(?:job title|position|role)\s*[:\-]/i.test(line))
  if (labeled) return labeled.replace(/^(?:job title|position|role)\s*[:\-]\s*/i, '').trim()

  const firstShortLine = lines.find(
    (line) => line.length > 0 && line.length <= 60 && line.split(/\s+/).length <= 8 && !/[.:]$/.test(line),
  )
  return firstShortLine ?? 'Professional'
}

// Keyword-matches the pasted job description against a fixed skill dictionary — this is
// deterministic text matching, not real AI screening, but it produces a genuinely tailored
// skills list and summary instead of a generic canned draft.
export function createJobMatchResumeData(jobDescription: string): { data: ResumeData; matchedSkills: string[] } {
  const base = createBlankResumeData()
  const cleaned = jobDescription.trim()
  const title = extractJobTitle(cleaned)
  const matchedSkills = extractMatchedSkills(cleaned)
  const category = detectRoleCategory(`${title} ${cleaned}`)
  const skills = matchedSkills.length > 0 ? matchedSkills : CATEGORY_SKILLS[category]

  const summary =
    matchedSkills.length > 0
      ? `${title} whose background lines up with this role's core requirements, including ${matchedSkills.slice(0, 3).join(', ')}.`
      : categorySummary(category, title)

  const bullets =
    matchedSkills.length > 0
      ? matchedSkills.slice(0, 3).map((skill) => `Applied ${skill} to deliver measurable results aligned with this role's requirements.`)
      : CATEGORY_BULLETS[category]

  const data: ResumeData = {
    ...base,
    personal: {
      ...base.personal,
      title,
      summary,
    },
    experience: [
      {
        id: 'match-exp-1',
        company: 'Target Company',
        role: title,
        location: '',
        startDate: '2022',
        endDate: 'Present',
        current: true,
        bullets,
      },
    ],
    education: [
      {
        id: 'match-edu-1',
        school: 'Education details pending',
        degree: 'Degree pending',
        field: 'General Studies',
        startDate: '',
        endDate: '',
      },
    ],
    skills,
    certifications: [],
  }

  return { data, matchedSkills }
}

export interface AuditFinding {
  id: string
  category: 'Contact' | 'Structure' | 'Content' | 'Impact'
  status: 'pass' | 'warning' | 'fail'
  message: string
  tip?: string
}

export interface AuditReport {
  score: number
  findings: AuditFinding[]
}

const WEAK_BULLET_START = /^(?:responsible for|helped|worked on|assisted with|assisted|duties included|tasked with|in charge of)\b/i
const HAS_METRIC = /\d/

// Deterministic checklist-style audit (no real AI here, same as the rest of this app) —
// scores completeness/wording/impact against fixed rules so results are explainable.
export function auditResume(data: ResumeData): AuditReport {
  const { personal, experience, education, skills, certifications } = data
  const findings: AuditFinding[] = []

  findings.push(
    personal.fullName
      ? { id: 'name', category: 'Contact', status: 'pass', message: 'Full name is set.' }
      : { id: 'name', category: 'Contact', status: 'fail', message: 'Missing full name.', tip: 'Add your name so recruiters know whose resume this is.' },
  )

  findings.push(
    personal.email
      ? { id: 'email', category: 'Contact', status: 'pass', message: 'Email is set.' }
      : { id: 'email', category: 'Contact', status: 'fail', message: 'Missing email address.', tip: 'Add an email so recruiters can reach you.' },
  )

  findings.push(
    personal.phone
      ? { id: 'phone', category: 'Contact', status: 'pass', message: 'Phone number is set.' }
      : { id: 'phone', category: 'Contact', status: 'warning', message: 'No phone number listed.', tip: 'Add a phone number as a backup contact method.' },
  )

  findings.push(
    personal.linkedin
      ? { id: 'linkedin', category: 'Contact', status: 'pass', message: 'LinkedIn is linked.' }
      : { id: 'linkedin', category: 'Contact', status: 'warning', message: 'No LinkedIn profile linked.', tip: 'Add your LinkedIn URL — most recruiters check it.' },
  )

  const summaryLen = personal.summary.trim().length
  findings.push(
    summaryLen === 0
      ? { id: 'summary', category: 'Structure', status: 'fail', message: 'No summary written.', tip: 'Add a 2-3 sentence summary that frames your experience and target role.' }
      : summaryLen < 40
        ? { id: 'summary', category: 'Structure', status: 'warning', message: 'Summary is very short.', tip: 'Expand your summary to 2-3 sentences covering your experience and strengths.' }
        : summaryLen > 500
          ? { id: 'summary', category: 'Structure', status: 'warning', message: 'Summary is quite long.', tip: 'Tighten your summary to 2-3 focused sentences.' }
          : { id: 'summary', category: 'Structure', status: 'pass', message: 'Summary length looks good.' },
  )

  findings.push(
    experience.length === 0
      ? { id: 'experience-count', category: 'Structure', status: 'fail', message: 'No work experience added.', tip: 'Add at least one role, even if it is an internship or project.' }
      : { id: 'experience-count', category: 'Structure', status: 'pass', message: `${experience.length} experience ${experience.length === 1 ? 'entry' : 'entries'} added.` },
  )

  experience.forEach((exp, index) => {
    const label = exp.role || exp.company || `Role ${index + 1}`
    const bullets = exp.bullets.filter(Boolean)

    if (bullets.length === 0) {
      findings.push({
        id: `exp-${exp.id}-bullets`,
        category: 'Content',
        status: 'fail',
        message: `${label} has no highlights.`,
        tip: 'Add 2-4 bullet points describing what you did and the impact.',
      })
      return
    }

    if (bullets.length > 6) {
      findings.push({
        id: `exp-${exp.id}-bullets-long`,
        category: 'Content',
        status: 'warning',
        message: `${label} has ${bullets.length} bullets — consider trimming.`,
        tip: 'Keep the most impactful 3-5 bullets per role.',
      })
    }

    const weakBullets = bullets.filter((b) => WEAK_BULLET_START.test(b.trim()))
    if (weakBullets.length > 0) {
      findings.push({
        id: `exp-${exp.id}-weak`,
        category: 'Impact',
        status: 'warning',
        message: `${label} has ${weakBullets.length} bullet(s) starting with weak phrasing.`,
        tip: 'Start bullets with strong action verbs (Led, Built, Drove, Reduced) instead of "Responsible for" or "Helped".',
      })
    }

    if (!bullets.some((b) => HAS_METRIC.test(b))) {
      findings.push({
        id: `exp-${exp.id}-metric`,
        category: 'Impact',
        status: 'warning',
        message: `${label} has no measurable results.`,
        tip: 'Add numbers where possible — %, $, team size, time saved.',
      })
    }
  })

  findings.push(
    education.length === 0
      ? { id: 'education', category: 'Structure', status: 'warning', message: 'No education listed.', tip: 'Add your highest level of education, even if in progress.' }
      : { id: 'education', category: 'Structure', status: 'pass', message: 'Education is listed.' },
  )

  findings.push(
    skills.length === 0
      ? { id: 'skills', category: 'Content', status: 'fail', message: 'No skills listed.', tip: 'Add 5-10 relevant skills for the roles you are targeting.' }
      : skills.length < 3
        ? { id: 'skills', category: 'Content', status: 'warning', message: 'Very few skills listed.', tip: 'List at least 5 relevant skills to pass keyword screening.' }
        : skills.length > 15
          ? { id: 'skills', category: 'Content', status: 'warning', message: 'Skills list is very long.', tip: 'Trim to the 8-12 skills most relevant to your target role.' }
          : { id: 'skills', category: 'Content', status: 'pass', message: 'Skills list length looks good.' },
  )

  findings.push(
    certifications.length === 0
      ? { id: 'certifications', category: 'Content', status: 'warning', message: 'No certifications listed.', tip: 'Optional, but relevant certifications can strengthen your resume.' }
      : { id: 'certifications', category: 'Content', status: 'pass', message: 'Certifications are listed.' },
  )

  const weight: Record<AuditFinding['status'], number> = { pass: 1, warning: 0.5, fail: 0 }
  const score = Math.round((findings.reduce((sum, f) => sum + weight[f.status], 0) / findings.length) * 100)
  const severity: Record<AuditFinding['status'], number> = { fail: 0, warning: 1, pass: 2 }

  return { score, findings: [...findings].sort((a, b) => severity[a.status] - severity[b.status]) }
}
