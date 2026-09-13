import { Link } from 'react-router-dom'

export function Logo({ className = '' }: { className?: string }) {
  return (
    <Link to="/" className={`flex items-center gap-2 ${className}`}>
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-400 border-2 border-black">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="black">
          <path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" opacity="0.15" />
          <path d="M14 2v5a1 1 0 0 0 1 1h5" />
          <rect x="7" y="12" width="10" height="1.6" rx="0.8" />
          <rect x="7" y="15.4" width="10" height="1.6" rx="0.8" />
          <rect x="7" y="18.8" width="6" height="1.6" rx="0.8" />
        </svg>
      </span>
      <span className="text-lg font-black tracking-tight text-black">
        resume<span className="text-brand-500">blue</span>.io
      </span>
    </Link>
  )
}
