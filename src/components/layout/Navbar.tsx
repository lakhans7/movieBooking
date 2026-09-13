import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../ui/Button'
import { MenuIcon } from '../ui/Icons'
import { Logo } from './Logo'

const links = [
  { label: 'Resume Templates', to: '/templates' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'Dashboard', to: '/dashboard' },
]

export function Navbar() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Logo />
        <nav className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="text-sm font-semibold text-neutral-700 hover:text-brand-600"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <Button variant="ghost" size="md" to="/dashboard">
            Log in
          </Button>
          <Button variant="primary" size="md" to="/builder">
            Build my resume
          </Button>
        </div>
        <button
          type="button"
          className="rounded-lg border-2 border-black p-2 md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          <MenuIcon />
        </button>
      </div>
      {open && (
        <div className="border-t border-neutral-200 px-6 py-4 md:hidden">
          <div className="flex flex-col gap-4">
            {links.map((l) => (
              <Link key={l.to} to={l.to} className="text-sm font-semibold" onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            ))}
            <Button variant="primary" size="md" to="/builder" className="w-full">
              Build my resume
            </Button>
          </div>
        </div>
      )}
    </header>
  )
}
