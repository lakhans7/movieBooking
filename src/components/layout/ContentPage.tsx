import type { ReactNode } from 'react'

export function ContentPage({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-black text-black sm:text-4xl">{title}</h1>
      {subtitle && <p className="mt-3 text-neutral-600">{subtitle}</p>}
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-neutral-700 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-black [&_h2]:text-black [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        {children}
      </div>
    </div>
  )
}
