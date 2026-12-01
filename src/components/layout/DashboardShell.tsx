import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { clearStoredUser, getStoredUser } from '../../store/authStore'
import { Logo } from './Logo'
import { MenuIcon } from '../ui/Icons'

const navItems = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Resume Templates', to: '/templates' },
  { label: 'My Resumes', to: '/dashboard' },
  { label: 'Resume Builder', to: '/builder' },
  { label: 'Pricing', to: '/pricing' },
]

const themeOptions = [
  { key: 'blue', label: 'Blue' },
  { key: 'green', label: 'Neon green' },
  { key: 'dark', label: 'Dark mode' },
  { key: 'light', label: 'Light mode' },
  { key: 'white', label: 'White' },
  { key: 'black', label: 'Black' },
] as const

type ThemeKey = (typeof themeOptions)[number]['key']

function readStoredTheme(): ThemeKey {
  if (typeof window === 'undefined') return 'blue'
  const stored = window.localStorage.getItem('resume-blue-theme') as ThemeKey | null
  return stored && themeOptions.some((option) => option.key === stored) ? stored : 'blue'
}

function SidebarContent({
  onNavigate,
  theme,
  setTheme,
  onLogout,
}: {
  onNavigate?: () => void
  theme: ThemeKey
  setTheme: (theme: ThemeKey) => void
  onLogout: () => void
}) {
  const location = useLocation()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const user = getStoredUser()

  return (
    <>
      <nav className="mt-8 flex flex-1 flex-col gap-1">
        {navItems.map((item) => {
          const active = location.pathname === item.to
          return (
            <Link
              key={item.label}
              to={item.to}
              onClick={onNavigate}
              className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                active ? 'bg-black text-white' : 'text-black hover:bg-black/10'
              }`}
            >
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="relative mt-4">
        <button
          type="button"
          onClick={() => setSettingsOpen((open) => !open)}
          className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-black hover:bg-black/10"
          aria-label="Settings"
          aria-expanded={settingsOpen}
        >
          Settings
        </button>

        <div
          className={`mt-2 w-full rounded-2xl border-2 border-black bg-white p-3 shadow-[6px_6px_0_0_rgba(0,0,0,0.14)] sm:w-56 ${
            settingsOpen ? 'block' : 'hidden'
          }`}
        >
          <p className="mb-2 text-[10px] font-black uppercase tracking-[0.2em] text-neutral-500">
            Theme
          </p>
          <div className="space-y-1.5">
            {themeOptions.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => {
                  setTheme(option.key)
                  setSettingsOpen(false)
                }}
                data-active={theme === option.key}
                aria-pressed={theme === option.key}
                className={`flex w-full items-center justify-between rounded-lg border px-2 py-1.5 text-sm font-semibold ${
                  theme === option.key
                    ? 'border-black bg-brand-50 text-black'
                    : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300'
                }`}
              >
                <span>{option.label}</span>
                {theme === option.key ? <span aria-hidden="true">✓</span> : null}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 rounded-lg border border-black/10 bg-white/40 p-2 text-xs text-black">
        <div className="font-bold">{user?.name ?? 'Demo User'}</div>
        <div className="text-[11px] text-neutral-600">{user?.email ?? 'demo@resumeblue.com'}</div>
      </div>

      <button
        type="button"
        onClick={onLogout}
        className="mt-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-black hover:bg-black/10"
      >
        Logout
      </button>
    </>
  )
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [theme, setTheme] = useState<ThemeKey>(readStoredTheme)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    window.localStorage.setItem('resume-blue-theme', theme)
  }, [theme])

  function handleLogout() {
    clearStoredUser()
    navigate('/login')
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--app-bg)] text-[var(--app-text)] md:flex-row">
      <div className="flex items-center justify-between border-b-2 border-black bg-brand-400 px-4 py-3 md:hidden">
        <Logo />
        <button
          type="button"
          className="rounded-lg border-2 border-black p-2"
          onClick={() => setMobileMenuOpen((open) => !open)}
          aria-label="Toggle menu"
          aria-expanded={mobileMenuOpen}
        >
          <MenuIcon />
        </button>
      </div>
      {mobileMenuOpen && (
        <div className="flex flex-col border-b-2 border-black bg-brand-400 px-4 py-4 md:hidden">
          <SidebarContent
            onNavigate={() => setMobileMenuOpen(false)}
            theme={theme}
            setTheme={setTheme}
            onLogout={handleLogout}
          />
        </div>
      )}
      <aside className="hidden w-64 flex-col border-r-2 border-black bg-brand-400 px-4 py-6 md:flex">
        <Logo className="px-2" />
        <SidebarContent theme={theme} setTheme={setTheme} onLogout={handleLogout} />
      </aside>
      <div className="flex-1">{children}</div>
    </div>
  )
}
