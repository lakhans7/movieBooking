import { useState } from 'react'
import { ChevronDownIcon } from './Icons'

export function Accordion({ items }: { items: { q: string; a: string }[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <div className="divide-y divide-neutral-200 border-y border-neutral-200">
      {items.map((item, i) => {
        const open = openIndex === i
        return (
          <div key={item.q}>
            <button
              type="button"
              className="flex w-full items-center justify-between gap-4 py-5 text-left"
              onClick={() => setOpenIndex(open ? null : i)}
              aria-expanded={open}
            >
              <span className="flex items-baseline gap-3">
                <span className="text-xs font-bold text-brand-500">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="font-semibold text-black">{item.q}</span>
              </span>
              <ChevronDownIcon
                className={`h-5 w-5 flex-none text-neutral-500 transition-transform ${open ? 'rotate-180' : ''}`}
              />
            </button>
            {open && <p className="pb-5 pl-8 text-sm text-neutral-600">{item.a}</p>}
          </div>
        )
      })}
    </div>
  )
}
