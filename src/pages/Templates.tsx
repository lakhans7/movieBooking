import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { resumeTemplates, templateCategories } from '../data/templates'
import { useResumeList } from '../store/resumeStore'

export function Templates() {
  const [active, setActive] = useState<(typeof templateCategories)[number]>('All')
  const { createResume } = useResumeList()
  const navigate = useNavigate()

  const filtered =
    active === 'All' ? resumeTemplates : resumeTemplates.filter((t) => t.category === active)

  const handleUse = (templateId: string, templateName: string) => {
    const id = createResume(templateName, templateId)
    navigate(`/builder/${id}`)
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <div className="text-center">
        <h1 className="text-3xl font-black uppercase text-black sm:text-5xl">
          Templates for every kind of impact
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-neutral-600">
          ATS-proof, recruiter-proof and personal-branding templates — pick one and start
          filling it in right away.
        </p>
      </div>

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        {templateCategories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setActive(c)}
            className={`rounded-full border-2 border-black px-4 py-2 text-xs font-bold uppercase transition ${
              active === c ? 'bg-brand-400 text-black' : 'bg-white text-black hover:bg-brand-50'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((t) => (
          <div
            key={t.id}
            className="overflow-hidden rounded-2xl border-2 border-black bg-white shadow-[5px_5px_0_0_#000]"
          >
            <div className="aspect-[3/4] p-4" style={{ background: `${t.accent}14` }}>
              <div className="h-full w-full rounded-lg bg-white p-4 shadow-sm">
                <div className="h-3 w-2/3 rounded" style={{ background: t.accent }} />
                <div className="mt-3 space-y-1.5">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-1.5 rounded bg-neutral-200"
                      style={{ width: `${92 - i * 5}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between p-4">
              <div>
                <h3 className="font-bold text-black">{t.name}</h3>
                <p className="text-xs uppercase tracking-wide text-neutral-500">{t.category}</p>
              </div>
              <Button size="md" onClick={() => handleUse(t.id, t.name)}>
                Use
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
