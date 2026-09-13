import type { ReactNode } from 'react'

type Tone = 'brand' | 'dark' | 'light'

const tones: Record<Tone, string> = {
  brand: 'bg-brand-400 text-black border-black',
  dark: 'bg-black text-white border-black',
  light: 'bg-white text-black border-black',
}

export function Pill({
  children,
  tone = 'brand',
  className = '',
}: {
  children: ReactNode
  tone?: Tone
  className?: string
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-xs font-bold uppercase tracking-wide ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  )
}
