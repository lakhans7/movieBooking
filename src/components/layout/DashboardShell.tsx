import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Logo } from './Logo'

const navItems = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Resume Templates', to: '/templates' },
  { label: 'My Resumes', to: '/dashboard' },
  { label: 'Resume Builder', to: '/builder' },
  { label: 'Pricing', to: '/pricing' },
]

export function DashboardShell({ children }: { children: ReactNode }) {
  const location = useLocation()

  return (
    <div className="flex min-h-screen bg-neutral-50">
      <aside className="hidden w-64 flex-col border-r-2 border-black bg-brand-400 px-4 py-6 md:flex">
        <Logo className="px-2" />
        <nav className="mt-8 flex flex-1 flex-col gap-1">
          {navItems.map((item) => {
            const active = location.pathname === item.to
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                  active ? 'bg-black text-white' : 'text-black hover:bg-black/10'
                }`}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>
        <Link
          to="/"
          className="rounded-lg px-3 py-2.5 text-sm font-semibold text-black hover:bg-black/10"
        >
          Logout
        </Link>
      </aside>
      <div className="flex-1">{children}</div>
    </div>
  )
}
