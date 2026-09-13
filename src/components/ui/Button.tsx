import type { MouseEventHandler, ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Variant = 'primary' | 'dark' | 'outline' | 'ghost'
type Size = 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-bold uppercase tracking-wide transition-transform active:translate-y-0.5 active:shadow-none disabled:opacity-50 disabled:pointer-events-none'

const sizes: Record<Size, string> = {
  md: 'px-5 py-2.5 text-xs',
  lg: 'px-8 py-4 text-sm',
}

const variants: Record<Variant, string> = {
  primary:
    'bg-brand-400 text-black border-2 border-black shadow-[4px_4px_0_0_#000] hover:bg-brand-300',
  dark: 'bg-black text-white border-2 border-black shadow-[4px_4px_0_0_#38B6FF] hover:bg-neutral-800',
  outline:
    'bg-white text-black border-2 border-black shadow-[4px_4px_0_0_#000] hover:bg-neutral-50',
  ghost: 'bg-transparent text-black border-2 border-transparent hover:border-black/10',
}

interface ButtonProps {
  variant?: Variant
  size?: Size
  children: ReactNode
  className?: string
  to?: string
  href?: string
  onClick?: MouseEventHandler
  type?: 'button' | 'submit'
  disabled?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  children,
  className = '',
  to,
  href,
  onClick,
  type = 'button',
  disabled,
}: ButtonProps) {
  const cls = `${base} ${sizes[size]} ${variants[variant]} ${className}`

  if (to) {
    return (
      <Link to={to} className={cls} onClick={onClick}>
        {children}
      </Link>
    )
  }
  if (href) {
    return (
      <a href={href} className={cls} onClick={onClick}>
        {children}
      </a>
    )
  }
  return (
    <button type={type} className={cls} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  )
}
