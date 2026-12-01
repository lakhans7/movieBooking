import { Fragment, type ReactNode } from 'react'
import { getTemplate, type ResumeTemplate } from '../../data/templates'
import type { ResumeData } from '../../types/resume'
import { CheckIcon } from '../ui/Icons'

function formatRange(start: string, end: string, current?: boolean) {
  const parts = [start, current ? 'Present' : end].filter(Boolean)
  return parts.join(' — ')
}

// Auto-adapting templates: a template's `density` field expresses its *design* intent, but a
// 1-job resume and a 6-job resume shouldn't render with identical spacing/type just because they
// share a template. Instead of a static density-to-class table, we compute a content volume score
// from the actual data and use it to tighten spacing/type further — never to loosen it below what
// the template's own design calls for, so an "airy" template never gets stretched out by sparse
// content, it just never compresses either.
type DensityTier = 0 | 1 | 2 | 3

const TEMPLATE_DENSITY_TIER: Record<ResumeTemplate['density'], DensityTier> = {
  airy: 0,
  standard: 1,
  compact: 2,
}

function computeContentScore(data: ResumeData): number {
  const { personal, experience, projects, education, skills, certifications } = data
  let score = 0
  score += experience.length * 3
  score += projects.length * 2
  score += education.length
  score += Math.ceil(skills.length / 6)
  score += Math.ceil(certifications.length / 4)
  for (const exp of experience) score += exp.bullets.filter(Boolean).length
  for (const proj of projects) score += proj.bullets.filter(Boolean).length
  if (personal.summary) score += Math.ceil(personal.summary.length / 160)
  return score
}

function contentDensityTier(score: number): DensityTier {
  if (score <= 10) return 0
  if (score <= 20) return 1
  if (score <= 32) return 2
  return 3
}

function getEffectiveDensityTier(data: ResumeData, template: ResumeTemplate): DensityTier {
  const templateTier = TEMPLATE_DENSITY_TIER[template.density]
  const contentTier = contentDensityTier(computeContentScore(data))
  return Math.max(templateTier, contentTier) as DensityTier
}

const SECTION_GAP_SCALE = ['mt-8', 'mt-6', 'mt-4', 'mt-3'] as const
const ENTRY_GAP_SCALE = ['space-y-5', 'space-y-4', 'space-y-3', 'space-y-2'] as const
const BULLET_GAP_SCALE = ['space-y-1.5', 'space-y-1.5', 'space-y-1', 'space-y-0.5'] as const
const BULLET_LEADING_SCALE = ['leading-relaxed', 'leading-relaxed', 'leading-snug', 'leading-snug'] as const
const BODY_TEXT_SCALE = ['text-sm', 'text-sm', 'text-[13px]', 'text-[12.5px]'] as const
const HEADER_PAD_SCALE = ['p-10', 'p-8', 'p-6', 'p-5'] as const
const ASIDE_PAD_SCALE = ['p-8', 'p-8', 'p-6', 'p-5'] as const
const BODY_PAD_X_SCALE = ['px-10', 'px-10', 'px-8', 'px-6'] as const
const BODY_PAD_Y_SCALE = ['pb-10', 'pb-10', 'pb-8', 'pb-6'] as const

const TEXT_SIZE_LADDER = ['text-5xl', 'text-4xl', 'text-3xl', 'text-2xl', 'text-xl', 'text-lg'] as const

function shiftTextSize(base: (typeof TEXT_SIZE_LADDER)[number], steps: number) {
  const index = TEXT_SIZE_LADDER.indexOf(base)
  if (index === -1 || steps <= 0) return base
  return TEXT_SIZE_LADDER[Math.min(index + steps, TEXT_SIZE_LADDER.length - 1)]
}

// Only compact/dense tiers shrink type — airy and standard content keep the template's intended
// heading size, since knocking a point size off a sparse resume would look accidental, not designed.
function nameShiftForTier(tier: DensityTier) {
  return tier <= 1 ? 0 : tier - 1
}

interface DensityScale {
  tier: DensityTier
  sectionGap: string
  entryGap: string
  bulletGap: string
  bulletLeading: string
  bodyText: string
  headerPad: string
  asidePad: string
  bodyPadX: string
  bodyPadY: string
  nameShift: number
}

function getDensityScale(data: ResumeData, template: ResumeTemplate): DensityScale {
  const tier = getEffectiveDensityTier(data, template)
  return {
    tier,
    sectionGap: SECTION_GAP_SCALE[tier],
    entryGap: ENTRY_GAP_SCALE[tier],
    bulletGap: BULLET_GAP_SCALE[tier],
    bulletLeading: BULLET_LEADING_SCALE[tier],
    bodyText: BODY_TEXT_SCALE[tier],
    headerPad: HEADER_PAD_SCALE[tier],
    asidePad: ASIDE_PAD_SCALE[tier],
    bodyPadX: BODY_PAD_X_SCALE[tier],
    bodyPadY: BODY_PAD_Y_SCALE[tier],
    nameShift: nameShiftForTier(tier),
  }
}

function SectionHeading({ template, children }: { template: ResumeTemplate; children: ReactNode }) {
  if (template.headerStyle === 'boxed') {
    return (
      <h2
        className="inline-block rounded-md px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-white"
        style={{ background: template.accent }}
      >
        {children}
      </h2>
    )
  }
  const headingClass =
    template.headingCase === 'upper' ? 'text-xs font-bold uppercase tracking-wider' : 'text-sm font-bold tracking-tight'
  // A small underline accent bar beneath every non-boxed section heading — purely decorative
  // (doesn't touch text content or order), but it's the single cheapest fix for the "flat,
  // dated" look real ATS-safe resumes tend to have, so it's applied even on the single-column
  // ATS-proof layouts.
  return (
    <div>
      <h2 className={headingClass} style={{ color: template.accent }}>
        {children}
      </h2>
      <div className="mt-1 h-[3px] w-7 rounded-full" style={{ background: template.accent }} />
    </div>
  )
}

interface Sections {
  summary: ReactNode
  experience: ReactNode
  projects: ReactNode
  education: ReactNode
  skills: ReactNode
  certifications: ReactNode
}

// Icon pills read as noticeably more polished/modern than plain-text tags, but that same
// decoration is exactly what an ATS-proof single-column layout should avoid — so it's gated
// on layout, not applied universally.
function shouldUseIconAccents(template: ResumeTemplate) {
  return template.layout !== 'single'
}

function buildSections(data: ResumeData, template: ResumeTemplate, scale: DensityScale): Sections {
  const { personal, experience, projects, education, skills, certifications } = data
  const gap = scale.sectionGap
  const iconAccents = shouldUseIconAccents(template)

  const summary = personal.summary ? (
    <section className={gap}>
      <SectionHeading template={template}>Summary</SectionHeading>
      <p className={`mt-2 ${scale.bodyText} ${scale.bulletLeading} text-neutral-700`}>{personal.summary}</p>
    </section>
  ) : null

  const experienceList =
    experience.length > 0 ? (
      <section className={gap}>
        <SectionHeading template={template}>Experience</SectionHeading>
        <div
          className={`mt-3 ${scale.entryGap} ${template.layout === 'timeline' ? 'relative border-l-2 pl-5' : ''}`}
          style={template.layout === 'timeline' ? { borderColor: `${template.accent}55` } : undefined}
        >
          {experience.map((exp) => (
            <div key={exp.id} className="relative">
              {template.layout === 'timeline' && (
                <span
                  className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white"
                  style={{ background: template.accent }}
                />
              )}
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <p className="font-bold">
                  {exp.role || 'Role'} {exp.company && <span className="font-normal">· {exp.company}</span>}
                </p>
                <p className="text-xs font-medium text-neutral-500">{formatRange(exp.startDate, exp.endDate, exp.current)}</p>
              </div>
              {exp.location && <p className="text-xs text-neutral-500">{exp.location}</p>}
              {exp.bullets.length > 0 && (
                <ul className={`mt-1.5 list-disc ${scale.bulletGap} pl-5 ${scale.bodyText} ${scale.bulletLeading} text-neutral-700`}>
                  {exp.bullets.filter(Boolean).map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>
    ) : null

  const projectsList =
    projects.length > 0 ? (
      <section className={gap}>
        <SectionHeading template={template}>Projects</SectionHeading>
        <div className={`mt-3 ${scale.entryGap}`}>
          {projects.map((proj) => (
            <div key={proj.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <p className="font-bold">{proj.name || 'Project'}</p>
                {proj.tools && <p className="text-xs font-medium text-neutral-500">{proj.tools}</p>}
              </div>
              {proj.bullets.length > 0 && (
                <ul className={`mt-1.5 list-disc ${scale.bulletGap} pl-5 ${scale.bodyText} ${scale.bulletLeading} text-neutral-700`}>
                  {proj.bullets.filter(Boolean).map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>
    ) : null

  const educationList =
    education.length > 0 ? (
      <section className={gap}>
        <SectionHeading template={template}>Education</SectionHeading>
        <div className={`mt-3 ${scale.tier >= 2 ? 'space-y-2' : 'space-y-3'}`}>
          {education.map((ed) => (
            <div key={ed.id} className="flex flex-wrap items-baseline justify-between gap-x-4">
              <p className="font-bold">
                {ed.degree || 'Degree'}
                {ed.field && <span className="font-normal"> in {ed.field}</span>}
                {ed.school && <span className="font-normal"> · {ed.school}</span>}
              </p>
              <p className="text-xs font-medium text-neutral-500">{formatRange(ed.startDate, ed.endDate)}</p>
            </div>
          ))}
        </div>
      </section>
    ) : null

  const skillsList =
    skills.length > 0 ? (
      <section className={gap}>
        <SectionHeading template={template}>Skills</SectionHeading>
        {template.layout === 'grid' ? (
          <div className="mt-2 grid grid-cols-2 gap-2">
            {skills.map((s) => (
              <div
                key={s}
                className="flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold"
                style={{ borderColor: `${template.accent}55`, background: `${template.accent}0d`, color: template.accent }}
              >
                {iconAccents && <CheckIcon className="h-3 w-3 shrink-0" />}
                {s}
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-2 flex flex-wrap gap-2">
            {skills.map((s) => (
              <span
                key={s}
                className="flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
                style={{ borderColor: `${template.accent}55`, background: `${template.accent}12`, color: template.accent }}
              >
                {iconAccents && <CheckIcon className="h-3 w-3 shrink-0" />}
                {s}
              </span>
            ))}
          </div>
        )}
      </section>
    ) : null

  const certificationsList =
    certifications.length > 0 ? (
      <section className={gap}>
        <SectionHeading template={template}>Certifications</SectionHeading>
        {iconAccents ? (
          <ul className={`mt-2 ${scale.bulletGap} ${scale.bodyText} text-neutral-700`}>
            {certifications.map((c) => (
              <li key={c} className="flex items-start gap-2" style={{ color: template.accent }}>
                <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span className="text-neutral-700">{c}</span>
              </li>
            ))}
          </ul>
        ) : (
          <ul className={`mt-2 list-disc ${scale.bulletGap} pl-5 ${scale.bodyText} text-neutral-700`}>
            {certifications.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        )}
      </section>
    ) : null

  return {
    summary,
    experience: experienceList,
    projects: projectsList,
    education: educationList,
    skills: skillsList,
    certifications: certificationsList,
  }
}

function orderedBody(sections: Sections, template: ResumeTemplate) {
  const order =
    template.order === 'skills-first'
      ? (['summary', 'skills', 'experience', 'projects', 'education', 'certifications'] as const)
      : (['summary', 'experience', 'projects', 'education', 'skills', 'certifications'] as const)
  return order.map((key) => <Fragment key={key}>{sections[key]}</Fragment>)
}

function Avatar({ src, size, ring }: { src?: string; size: number; ring?: boolean }) {
  if (!src) return null
  return (
    <img
      src={src}
      alt=""
      className={`shrink-0 rounded-full object-cover ${ring ? 'ring-2 ring-white/70' : ''}`}
      style={{ width: size, height: size }}
    />
  )
}

function ContactBlock({ data, light }: { data: ResumeData; light?: boolean }) {
  const items = [data.personal.location, data.personal.email, data.personal.phone, data.personal.linkedin, data.personal.website].filter(Boolean)
  if (items.length === 0) return null
  return (
    <div className={`space-y-1 text-xs ${light ? 'text-white/80' : 'text-neutral-500'}`}>
      {items.map((item) => (
        <p key={item} className="break-words">
          {item}
        </p>
      ))}
    </div>
  )
}

export function ResumePreview({ data, templateId = 'classic' }: { data: ResumeData; templateId?: string }) {
  const template = getTemplate(templateId)
  const { personal } = data
  const fontClass = template.font === 'serif' ? 'font-serif' : 'font-sans'
  const scale = getDensityScale(data, template)
  const sections = buildSections(data, template, scale)
  const base = 'print-area mx-auto min-h-[1100px] w-full max-w-[820px] bg-white text-[#14181f] shadow-lg'

  if (template.layout === 'sidebar') {
    const sideOnRight = template.sidebarSide === 'right'
    const nameSize = shiftTextSize('text-3xl', scale.nameShift)
    const aside = (
      <aside className={`w-[34%] shrink-0 ${scale.asidePad} text-white`} style={{ background: template.accent }}>
        <Avatar src={personal.photoUrl} size={72} ring />
        <h1 className={`${personal.photoUrl ? 'mt-4' : ''} ${nameSize} font-black leading-tight ${fontClass}`}>{personal.fullName || 'Your Name'}</h1>
        {personal.title && <p className="mt-1 text-sm font-semibold text-white/90">{personal.title}</p>}
        <div className="mt-5">
          <ContactBlock data={data} light />
        </div>
        {data.skills.length > 0 && (
          <div className={scale.tier >= 2 ? 'mt-4' : 'mt-6'}>
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-white/70">Skills</h2>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {data.skills.map((s) => (
                <span key={s} className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium">
                  <CheckIcon className="h-2.5 w-2.5 shrink-0" />
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}
        {data.education.length > 0 && (
          <div className={scale.tier >= 2 ? 'mt-4' : 'mt-6'}>
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-white/70">Education</h2>
            <div className="mt-2 space-y-2 text-xs text-white/90">
              {data.education.map((ed) => (
                <div key={ed.id}>
                  <p className="font-semibold">{ed.degree || 'Degree'}</p>
                  {ed.school && <p className="text-white/70">{ed.school}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>
    )
    const main = (
      <main className={`flex-1 ${scale.asidePad}`}>
        {sections.summary}
        {sections.experience}
        {sections.projects}
        {sections.certifications}
      </main>
    )
    return (
      <div className={`${base} flex ${fontClass} ${sideOnRight ? 'flex-row-reverse' : ''}`}>
        {aside}
        {main}
      </div>
    )
  }

  if (template.layout === 'split') {
    const nameSize = shiftTextSize('text-4xl', scale.nameShift)
    return (
      <div className={`${base} ${fontClass}`}>
        <header className="flex flex-wrap">
          <div className={`flex flex-1 items-center gap-4 ${scale.headerPad}`} style={{ background: template.accent }}>
            <Avatar src={personal.photoUrl} size={64} ring />
            <h1 className={`${nameSize} font-black leading-tight text-white`}>{personal.fullName || 'Your Name'}</h1>
          </div>
          <div className={`flex-1 bg-neutral-50 ${scale.headerPad}`}>
            {personal.title && <p className="text-lg font-semibold text-neutral-800">{personal.title}</p>}
            <div className="mt-2">
              <ContactBlock data={data} />
            </div>
          </div>
        </header>
        <div className={`${scale.bodyPadX} py-8`}>{orderedBody(sections, template)}</div>
      </div>
    )
  }

  if (template.layout === 'hero') {
    const nameSize = shiftTextSize('text-5xl', scale.nameShift)
    return (
      <div className={`${base} ${fontClass}`}>
        <header className={`${scale.headerPad} pb-8 text-white`} style={{ background: template.accent }}>
          <div className="flex items-center gap-5">
            <Avatar src={personal.photoUrl} size={80} ring />
            <div>
              <h1 className={`${nameSize} font-black tracking-tight ${fontClass}`}>{personal.fullName || 'Your Name'}</h1>
              {personal.title && <p className="mt-2 text-xl font-semibold text-white/90">{personal.title}</p>}
            </div>
          </div>
          <div className="mt-3 text-xs text-white/80">
            {[personal.location, personal.email, personal.phone, personal.linkedin, personal.website].filter(Boolean).join('  ·  ')}
          </div>
        </header>
        <div className={`${scale.bodyPadX} ${scale.bodyPadY} pt-6`}>{orderedBody(sections, template)}</div>
      </div>
    )
  }

  // 'single', 'timeline', and 'grid' share the same header shell; they differ in how
  // the body sections above already render (timeline dots, grid skill cards).
  const isCentered = template.headerStyle === 'centered'
  const contactLine = [personal.location, personal.email, personal.phone, personal.linkedin, personal.website].filter(Boolean).join('  ·  ')
  const nameSize = shiftTextSize('text-4xl', scale.nameShift)

  return (
    <div className={`${base} ${fontClass}`}>
      <header
        className={`${scale.headerPad} pb-4 ${isCentered ? 'text-center' : ''} ${
          template.headerStyle === 'underline' ? 'border-b-2' : template.headerStyle === 'minimal' ? 'border-b border-neutral-200' : ''
        }`}
        style={template.headerStyle === 'underline' ? { borderColor: template.accent } : undefined}
      >
        <div className={`flex items-center gap-4 ${isCentered ? 'flex-col' : ''}`}>
          <Avatar src={personal.photoUrl} size={64} />
          <div className={isCentered ? 'text-center' : ''}>
            <h1 className={`${nameSize} font-black tracking-tight ${fontClass}`}>{personal.fullName || 'Your Name'}</h1>
            {personal.title && (
              <p className="mt-1 text-lg font-semibold" style={{ color: template.accent }}>
                {personal.title}
              </p>
            )}
          </div>
        </div>
        {contactLine && <p className="mt-2 text-xs text-neutral-500">{contactLine}</p>}
      </header>
      <div className={`${scale.bodyPadX} ${scale.bodyPadY}`}>{orderedBody(sections, template)}</div>
    </div>
  )
}
