import type { ResumeData } from '../../types/resume'

function formatRange(start: string, end: string, current?: boolean) {
  const parts = [start, current ? 'Present' : end].filter(Boolean)
  return parts.join(' — ')
}

export function ResumePreview({ data }: { data: ResumeData }) {
  const { personal, experience, education, skills, certifications } = data
  const contactLine = [personal.location, personal.email, personal.phone, personal.linkedin, personal.website]
    .filter(Boolean)
    .join('  ·  ')

  return (
    <div className="print-area mx-auto min-h-[1100px] w-full max-w-[820px] bg-white p-10 text-[#14181f] shadow-lg">
      <header className="border-b-2 border-brand-500 pb-4">
        <h1 className="text-3xl font-black tracking-tight">
          {personal.fullName || 'Your Name'}
        </h1>
        {personal.title && <p className="mt-1 text-lg font-semibold text-brand-600">{personal.title}</p>}
        {contactLine && <p className="mt-2 text-xs text-neutral-500">{contactLine}</p>}
      </header>

      {personal.summary && (
        <section className="mt-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-600">Summary</h2>
          <p className="mt-2 text-sm leading-relaxed text-neutral-700">{personal.summary}</p>
        </section>
      )}

      {experience.length > 0 && (
        <section className="mt-6">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-600">Experience</h2>
          <div className="mt-3 space-y-4">
            {experience.map((exp) => (
              <div key={exp.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <p className="font-bold">
                    {exp.role || 'Role'} {exp.company && <span className="font-normal">· {exp.company}</span>}
                  </p>
                  <p className="text-xs font-medium text-neutral-500">
                    {formatRange(exp.startDate, exp.endDate, exp.current)}
                  </p>
                </div>
                {exp.location && <p className="text-xs text-neutral-500">{exp.location}</p>}
                {exp.bullets.length > 0 && (
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-neutral-700">
                    {exp.bullets.filter(Boolean).map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {education.length > 0 && (
        <section className="mt-6">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-600">Education</h2>
          <div className="mt-3 space-y-3">
            {education.map((ed) => (
              <div key={ed.id} className="flex flex-wrap items-baseline justify-between gap-x-4">
                <p className="font-bold">
                  {ed.degree || 'Degree'}
                  {ed.field && <span className="font-normal"> in {ed.field}</span>}
                  {ed.school && <span className="font-normal"> · {ed.school}</span>}
                </p>
                <p className="text-xs font-medium text-neutral-500">
                  {formatRange(ed.startDate, ed.endDate)}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {skills.length > 0 && (
        <section className="mt-6">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-600">Skills</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {skills.map((s) => (
              <span
                key={s}
                className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700"
              >
                {s}
              </span>
            ))}
          </div>
        </section>
      )}

      {certifications.length > 0 && (
        <section className="mt-6">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-600">
            Certifications
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-neutral-700">
            {certifications.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
