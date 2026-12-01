import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import App from './App'
import { fetchLinkedInProfile, normalizeLinkedInProfileUrl } from './lib/linkedin'
import { createGeneratedResumeData } from './types/resume'

// The app now talks to a real backend (auth, resumes, billing usage) in addition to the
// LinkedIn-scraping fetch these tests were originally written around. This stub answers both:
// real API calls get a minimal in-memory fake, and the LinkedIn scrape URL gets the test's own
// canned page text.
function stubApiAndLinkedInFetch(linkedinText: string) {
  const resumesById = new Map<string, { id: string; name: string; template: string; data: unknown; updatedAt: string }>()
  let nextId = 1

  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)

      if (url.includes('r.jina.ai')) {
        return { ok: true, text: async () => linkedinText } as Response
      }
      if (url.includes('/api/auth/me')) {
        return {
          ok: true,
          json: async () => ({
            user: { id: 'test-user', email: 'demo@resumeblue.com', name: 'Demo User', plan: 'pro', credits: 5, uploadsUsed: 0, linkedinImportsUsed: 0 },
          }),
        } as Response
      }
      if (url.includes('/api/billing/usage/')) {
        return { ok: true, json: async () => ({ ok: true }) } as Response
      }
      if (/\/api\/resumes\/[^/]+$/.test(url)) {
        const id = url.split('/').pop() as string
        return { ok: true, json: async () => ({ resume: resumesById.get(id) }) } as Response
      }
      if (url.endsWith('/api/resumes') && (!init?.method || init.method === 'GET')) {
        return { ok: true, json: async () => ({ resumes: [...resumesById.values()] }) } as Response
      }
      if (url.endsWith('/api/resumes')) {
        const body = JSON.parse(String(init?.body ?? '{}'))
        const id = `test-resume-${nextId++}`
        const resume = { id, name: body.name, template: body.template ?? 'classic', data: body.data, updatedAt: new Date().toISOString() }
        resumesById.set(id, resume)
        return { ok: true, json: async () => ({ resume }) } as Response
      }
      return { ok: true, json: async () => ({}) } as Response
    }),
  )
}

describe('app behavior', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('opens a LinkedIn generation wizard and lets the user choose a template', async () => {
    window.localStorage.setItem(
      'resume-blue-user',
      JSON.stringify({ email: 'demo@resumeblue.com', name: 'Demo User' }),
    )

    stubApiAndLinkedInFetch('## Jordan Lee\nProduct Manager\n')

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <App />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: /import from linkedin/i }))

    fireEvent.change(screen.getByLabelText(/linkedin profile url/i), {
      target: { value: 'https://www.linkedin.com/in/jordan-lee' },
    })
    fireEvent.click(screen.getByRole('button', { name: /generate resume drafts/i }))

    await waitFor(
      () => {
        expect(screen.getAllByText(/classic/i).length).toBeGreaterThan(0)
        expect(screen.getAllByText(/sidebar pro/i).length).toBeGreaterThan(0)
        expect(screen.getAllByText(/modern split/i).length).toBeGreaterThan(0)
      },
      { timeout: 3000 },
    )

    fireEvent.click(screen.getByRole('button', { name: /use classic template/i }))
    await waitFor(() => {
      expect(screen.getAllByDisplayValue(/jordan lee/i).length).toBeGreaterThan(0)
      expect(screen.getAllByDisplayValue(/product manager/i).length).toBeGreaterThan(0)
    })
  })

  it('shows an invalid profile error when the LinkedIn URL does not resolve', async () => {
    window.localStorage.setItem(
      'resume-blue-user',
      JSON.stringify({ email: 'demo@resumeblue.com', name: 'Demo User' }),
    )

    stubApiAndLinkedInFetch('Sign in to view this profile')

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <App />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: /import from linkedin/i }))
    fireEvent.change(screen.getByLabelText(/linkedin profile url/i), {
      target: { value: 'https://www.linkedin.com/in/ghost-profile-xyz' },
    })
    fireEvent.click(screen.getByRole('button', { name: /generate resume drafts/i }))

    await waitFor(
      () => {
        expect(screen.getByText(/couldn't read this linkedin profile/i)).toBeInTheDocument()
      },
      { timeout: 3000 },
    )
  })

  it('normalizes a valid LinkedIn URL and rejects invalid ones', () => {
    expect(normalizeLinkedInProfileUrl('https://www.linkedin.com/in/jordan-lee/')).toBe(
      'https://www.linkedin.com/in/jordan-lee/',
    )
    expect(normalizeLinkedInProfileUrl('https://example.com/not-linkedin')).toBeNull()
  })

  it('reads a public profile from the LinkedIn fetch payload', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, text: async () => '## Jane Doe\nVP of Product\nAustin, TX' }),
    )

    const profile = await fetchLinkedInProfile('https://www.linkedin.com/in/jane-doe/')

    expect(profile).not.toBeNull()
    expect(profile?.fullName).toBe('Jane Doe')
    expect(profile?.title).toBe('VP of Product')
  })

  it('accepts a real public LinkedIn profile even when the page includes sign-in copy', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        text: async () =>
          '# Lakhan Singh Rajput\n## Sign in to view Lakhan Singh’s full profile\nNorth Delhi, Delhi, India\nProduct Manager',
      }),
    )

    const profile = await fetchLinkedInProfile('https://www.linkedin.com/in/lakhansinghd/')

    expect(profile).not.toBeNull()
    expect(profile?.fullName).toBe('Lakhan Singh Rajput')
    expect(profile?.title).toBe('Product Manager')
  })

  it('parses uploaded resume text instead of replacing it with generic placeholders', () => {
    const profile = createGeneratedResumeData(
      'upload',
      'Lakhan Singh Rajput\nSenior Product Manager\nEmail: lakhan@example.com\nSkills: Product Strategy, Analytics, Leadership\nSummary: Product manager with 6 years of experience shipping growth and platform products.',
    )

    expect(profile.personal.fullName).toBe('Lakhan Singh Rajput')
    expect(profile.personal.title).toBe('Senior Product Manager')
    expect(profile.personal.email).toBe('lakhan@example.com')
    expect(profile.skills.length).toBeGreaterThan(0)
  })

  it('renders a settings panel with theme options and updates selected theme', () => {
    window.localStorage.setItem(
      'resume-blue-user',
      JSON.stringify({ email: 'demo@resumeblue.com', name: 'Demo User' }),
    )

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <App />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: /settings/i }))

    expect(screen.getByRole('button', { name: /dark mode/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /light mode/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /neon green/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /white/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /black/i })).toBeInTheDocument()

    const darkModeButton = screen.getByRole('button', { name: /dark mode/i })
    fireEvent.click(darkModeButton)

    expect(screen.getByRole('button', { name: /dark mode/i })).toHaveAttribute('data-active', 'true')
  })

  it('allows a user to sign in locally from the login page', () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'demo@resumeblue.com' } })
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'demo123' } })
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }))

    expect(screen.getByText(/welcome back/i)).toBeInTheDocument()
  })
})
