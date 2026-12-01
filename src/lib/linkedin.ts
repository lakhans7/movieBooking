export interface LinkedInProfile {
  fullName: string
  title: string
  location: string
  summary: string
  profileUrl: string
}

export function normalizeLinkedInProfileUrl(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  let candidate = trimmed
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`
  }

  try {
    const url = new URL(candidate)
    const hostname = url.hostname.replace(/^www\./i, '')
    if (!hostname.endsWith('linkedin.com')) return null

    const match = url.pathname.match(/^\/in\/([^/?#]+)/i)
    if (!match) return null

    const slug = match[1].replace(/\/+$/, '')
    return `https://www.linkedin.com/in/${slug}/`
  } catch {
    return null
  }
}

function invalidProfileText(raw: string): boolean {
  const text = raw.replace(/\s+/g, ' ').trim()
  return /this profile is not available|profile not found|page not found|unable to load profile|this page isn’t available|we couldn’t find that profile|the profile you requested is not available|warning:\s*target url returned error|blocked until|abuse.?alleviation/i.test(
    text,
  )
}

const NOISE_LINE_PATTERN =
  /^!\[|^\[.*\]\(.*\)$|\bfollowers?\b|view profile\]\(|browsemap|connect-button|\btrk=|people also viewed|sign in|join now|top content|continue with google|^(?:title|url source|warning|markdown content)\s*:/i

function stripNoiseLines(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !NOISE_LINE_PATTERN.test(line))
}

function looksLikeLocationLine(line: string): boolean {
  return /\b(Remote|Hybrid|On-site|Onsite)\b/i.test(line) || /[A-Za-z]+,\s*[A-Z]{2}\b|[A-Za-z]+,\s*[A-Za-z]+,\s*[A-Za-z]+/.test(line)
}

function parseName(lines: string[]): string | null {
  for (const line of lines) {
    const cleaned = line.replace(/^#+\s*/, '').replace(/\| LinkedIn.*$/i, '').trim()
    const match = cleaned.match(/^([A-Z][A-Za-z'’.-]+(?:\s+[A-Z][A-Za-z'’.-]+){1,6})$/)
    if (match && !/linkedin|learning|jobs|games/i.test(cleaned)) {
      return match[1]
    }
  }

  return null
}

function parseTitle(lines: string[], name: string): string {
  const nameIndex = lines.findIndex((line) => line.includes(name))
  const searchStart = nameIndex >= 0 ? nameIndex + 1 : 0

  for (let index = searchStart; index < Math.min(lines.length, searchStart + 8); index += 1) {
    const line = lines[index].replace(/^#+\s*/, '').trim()
    if (!line || /^(?:about|experience|education|skills|licenses|projects|volunteer|contact|location)$/i.test(line)) {
      continue
    }
    if (/[A-Za-z]/.test(line) && !looksLikeLocationLine(line) && line.length < 120) {
      return line
    }
  }

  return 'Professional'
}

function parseLocation(lines: string[], name: string): string {
  const nameIndex = lines.findIndex((line) => line.includes(name))
  const windowLines = nameIndex >= 0 ? lines.slice(nameIndex, nameIndex + 10) : lines

  for (const line of windowLines) {
    if (looksLikeLocationLine(line)) return line
  }

  return 'Location not listed'
}

function parseSummary(raw: string, lines: string[]): string {
  const match = raw.match(/(?:^|\n)\s*about\s*\n+([^\n]{60,400})/i)
  if (match) return match[1].replace(/\s+/g, ' ').trim()

  for (const line of lines) {
    if (line.length > 80 && line.length < 500) return line
  }

  return 'Experienced professional with a strong track record of delivering measurable results and building effective teams.'
}

export async function fetchLinkedInProfile(input: string): Promise<LinkedInProfile | null> {
  const normalizedUrl = normalizeLinkedInProfileUrl(input)
  if (!normalizedUrl) return null

  try {
    const target = normalizedUrl.replace(/^https?:\/\//i, '')
    const response = await fetch(`https://r.jina.ai/http://${target}`)
    const text = await response.text()
    if (!text || invalidProfileText(text) || (!response.ok && !text.trim())) return null

    const lines = stripNoiseLines(text)
    const fullName = parseName(lines)
    if (!fullName) return null

    const title = parseTitle(lines, fullName)
    const location = parseLocation(lines, fullName)
    const summary = parseSummary(text, lines)

    return {
      fullName,
      title,
      location,
      summary,
      profileUrl: normalizedUrl,
    }
  } catch {
    return null
  }
}
