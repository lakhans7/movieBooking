import { Button } from '../components/ui/Button'
import { Pill } from '../components/ui/Pill'
import { IconBadge } from '../components/ui/Card'
import {
  BriefcaseIcon,
  ChartIcon,
  CheckIcon,
  LinkedinIcon,
  SearchIcon,
  ShieldIcon,
  StarIcon,
  TargetIcon,
  UploadIcon,
  WandIcon,
  ZapIcon,
  FileIcon,
} from '../components/ui/Icons'
import { resumeTemplates } from '../data/templates'

const statBar = [
  { icon: ChartIcon, label: 'Up to 5x more interviews' },
  { icon: TargetIcon, label: 'Up to 5x faster through ATS' },
  { icon: ZapIcon, label: 'Up to 5x faster to hired' },
  { icon: SearchIcon, label: 'Up to 5x more visibility' },
  { icon: BriefcaseIcon, label: 'Up to 5x more interview invites' },
  { icon: StarIcon, label: 'Up to 5x more offers' },
]

const featurePills = [
  'Role to resume',
  'Job matcher resume',
  'Premium resume audit',
  'Recruiter-proof',
  'Beat ATS',
  '360° review',
]

const featureCards = [
  {
    icon: ShieldIcon,
    title: 'Recruiter-proof audit',
    desc: 'Recruiter-level feedback, audit and complete resume rewrite.',
  },
  {
    icon: TargetIcon,
    title: 'ATS-proof role-to-resume',
    desc: "A resume you couldn't make yourself — not even with ChatGPT.",
  },
  {
    icon: FileIcon,
    title: 'One-job tailoring',
    desc: 'Your resume rebuilt for one exact vacancy.',
  },
  {
    icon: StarIcon,
    title: 'Make recruiters notice you',
    desc: 'Sharp headlines, proof-led bullets, and positioning that gets your resume opened, not skipped.',
  },
  {
    icon: ZapIcon,
    title: 'From application to interview, faster',
    desc: 'Role-matched keywords and ATS-ready structure that move you from apply to callback in days, not weeks.',
  },
]

const waysIn = [
  { icon: LinkedinIcon, title: 'Import from LinkedIn', desc: 'Bring in your profile and turn it into a resume' },
  { icon: UploadIcon, title: 'Upload your resume', desc: 'Upload once. Stand out with ATS-ready, recruiter-ready design.' },
  { icon: FileIcon, title: 'Start from scratch', desc: 'Create a blank resume' },
  { icon: BriefcaseIcon, title: 'Role-to-resume', desc: 'Name the role. Get the resume that sells you.' },
  { icon: SearchIcon, title: 'Job matcher resume', desc: 'Paste the job. Get the resume that sells you with maximum impact.' },
  { icon: ShieldIcon, title: 'Premium resume audit', desc: 'The resume audit that sells you at your strongest.' },
]

const goalSteps = [
  { n: 1, title: 'Recruiter-reviewed', desc: 'Upload, import, or begin with a few focused questions.' },
  { n: 2, title: 'Make recruiters notice you', desc: 'Tell ResumeBlue the role and industry you are targeting.' },
  { n: 3, title: 'Designed to beat the first rejection', desc: 'Review, edit, and export a resume built for that application.' },
]

const platformChecklist = ['Guided', 'Role-specific', 'Fully editable', 'Built for speed']

export function Landing() {
  return (
    <>
      <div className="bg-black py-3 text-center text-xs font-bold uppercase tracking-wide text-white">
        The resume audit that sells you 5x stronger.{' '}
        <a href="/builder" className="text-brand-300 underline underline-offset-2">
          Build your resume →
        </a>
      </div>

      {/* Hero */}
      <section className="mx-auto max-w-5xl px-6 pb-16 pt-16 text-center">
        <div className="flex justify-center">
          <Pill tone="light" className="mb-6">
            <ShieldIcon className="h-4 w-4" /> Trusted by 500,000+ job seekers
          </Pill>
        </div>
        <div className="flex justify-center">
          <Pill tone="brand" className="mb-8">
            <StarIcon className="h-4 w-4" /> Get hired up to 5x faster
          </Pill>
        </div>
        <h1 className="text-4xl font-black uppercase leading-tight tracking-tight text-black sm:text-6xl">
          Get past ATS.
          <br />
          Get the interview.
          <br />
          <span className="text-brand-500">Get hired.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-neutral-600">
          ResumeBlue turns your experience into a recruiter-proof, ATS-proof resume built
          for the exact job — in minutes.
        </p>
        <div className="mt-8 flex justify-center">
          <Button size="lg" to="/builder">
            Build the resume that gets me hired →
          </Button>
        </div>
        <p className="mt-4 flex items-center justify-center gap-2 text-sm font-semibold text-neutral-600">
          <ZapIcon className="h-4 w-4 text-brand-500" /> Start from $2.95
        </p>
      </section>

      {/* Stat bar */}
      <section className="mx-auto max-w-5xl px-6 pb-16">
        <div className="grid gap-3 sm:grid-cols-2">
          {statBar.map((s) => (
            <div
              key={s.label}
              className="flex items-center gap-3 rounded-2xl border-2 border-black bg-black px-5 py-4 text-white"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-400 text-black">
                <s.icon className="h-4 w-4" />
              </span>
              <span className="text-sm font-bold uppercase tracking-wide">
                {s.label.split(/(5x)/i).map((part, i) =>
                  /5x/i.test(part) ? (
                    <span key={i} className="text-brand-300">
                      {part}
                    </span>
                  ) : (
                    part
                  ),
                )}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Feature pills */}
      <section className="mx-auto max-w-5xl px-6 pb-8">
        <div className="flex flex-wrap justify-center gap-3">
          {featurePills.map((f) => (
            <Pill key={f} tone="brand">
              {f}
            </Pill>
          ))}
        </div>
      </section>

      {/* Feature cards */}
      <section className="mx-auto max-w-4xl px-6 pb-20">
        <div className="space-y-4">
          {featureCards.map((f) => (
            <div
              key={f.title}
              className="flex items-start gap-4 rounded-2xl border border-neutral-200 p-6"
            >
              <IconBadge>
                <f.icon className="h-5 w-5" />
              </IconBadge>
              <div>
                <h3 className="font-bold text-black">{f.title}</h3>
                <p className="mt-1 text-sm text-neutral-600">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Social proof */}
      <section className="mx-auto max-w-4xl px-6 pb-16">
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-black bg-white px-8 py-6 shadow-[6px_6px_0_0_#000] sm:flex-row">
          <div className="flex -space-x-3">
            {['#0e97fb', '#7cd2ff', '#052a4a', '#38b6ff', '#0079d6'].map((c, i) => (
              <span
                key={i}
                className="h-10 w-10 rounded-full border-2 border-white"
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <p className="text-lg font-black">
            <span className="text-brand-500">500K</span> users already using ResumeBlue
          </p>
        </div>
      </section>

      {/* Dark CTA banner */}
      <section className="bg-black py-16 text-white">
        <div className="mx-auto max-w-4xl px-6">
          <h2 className="text-3xl font-black uppercase leading-tight sm:text-5xl">
            Get past ATS.
            <br />
            Get the interview.
            <br />
            <span className="text-brand-400">Get hired.</span>
          </h2>
          <p className="mt-6 max-w-xl text-neutral-300">
            A recruiter-proof resume, rebuilt for the exact role.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-10">
            <span className="text-6xl font-black text-brand-400">5x</span>
            <ul className="space-y-3 text-sm font-bold uppercase tracking-wide">
              <li className="flex items-center gap-2">
                <ChartIcon className="h-4 w-4 text-brand-400" /> More interviews
              </li>
              <li className="flex items-center gap-2">
                <TargetIcon className="h-4 w-4 text-brand-400" /> Faster through ATS
              </li>
              <li className="flex items-center gap-2">
                <ZapIcon className="h-4 w-4 text-brand-400" /> Faster to hired
              </li>
            </ul>
          </div>
          <div className="mt-10">
            <Button size="lg" to="/builder">
              Yes, I want more interviews →
            </Button>
          </div>
          <p className="mt-4 text-sm text-neutral-400">Start from $2.95</p>
        </div>
      </section>

      {/* Six ways in */}
      <section className="bg-brand-400 py-20">
        <div className="mx-auto max-w-5xl px-6">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-black/70">
            <span className="h-0.5 w-8 bg-black" /> Choose your way in
          </p>
          <h2 className="mt-4 max-w-2xl text-3xl font-black uppercase leading-tight text-black sm:text-5xl">
            Six ways to go from &ldquo;maybe&rdquo; to interview.
          </h2>
          <p className="mt-4 max-w-xl text-black/70">
            Whether you have a polished CV, a LinkedIn profile, or only a job in mind,
            ResumeBlue gives you the right starting point.
          </p>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {waysIn.map((w) => (
              <div
                key={w.title}
                className="rounded-2xl border-2 border-black bg-white p-6 shadow-[5px_5px_0_0_#000]"
              >
                <IconBadge>
                  <w.icon className="h-5 w-5" />
                </IconBadge>
                <h3 className="mt-4 font-bold text-black">{w.title}</h3>
                <p className="mt-1 text-sm text-neutral-600">{w.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Built around your goal */}
      <section className="bg-black py-20 text-white">
        <div className="mx-auto max-w-3xl px-6">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-brand-300">
            <span className="h-0.5 w-8 bg-brand-300" /> Built around your goal
          </p>
          <h2 className="mt-4 text-3xl font-black uppercase leading-tight sm:text-5xl">
            Not just a prettier resume. Get past ATS. Get seen.{' '}
            <span className="text-brand-400">Get hired.</span>
          </h2>
          <div className="mt-12 divide-y divide-white/10">
            {goalSteps.map((s) => (
              <div key={s.n} className="flex items-start gap-6 py-6">
                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full border-2 border-brand-400 text-sm font-bold text-brand-400">
                  {s.n}
                </span>
                <div>
                  <h3 className="font-bold uppercase">{s.title}</h3>
                  <p className="mt-1 text-sm text-neutral-400">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-10">
            <Button size="lg" to="/builder">
              Get me more interviews →
            </Button>
          </div>
        </div>
      </section>

      {/* Templates */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-2xl font-black uppercase text-black sm:text-3xl">
            Templates for every kind of impact
          </h2>
          <Button variant="outline" to="/templates">
            View all templates →
          </Button>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {resumeTemplates.slice(0, 3).map((t) => (
            <div
              key={t.id}
              className="overflow-hidden rounded-2xl border-2 border-black bg-white shadow-[5px_5px_0_0_#000]"
            >
              <div className="aspect-[3/4] p-4" style={{ background: `${t.accent}14` }}>
                <div className="h-full w-full rounded-lg bg-white p-4 shadow-sm">
                  <div className="h-3 w-2/3 rounded" style={{ background: t.accent }} />
                  <div className="mt-3 space-y-1.5">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-1.5 rounded bg-neutral-200"
                        style={{ width: `${90 - i * 4}%` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-bold text-black">{t.name}</h3>
                <p className="text-xs uppercase tracking-wide text-neutral-500">{t.category}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* One platform banner */}
      <section className="bg-brand-400 py-16 text-center">
        <h2 className="text-2xl font-black uppercase text-black sm:text-4xl">
          One platform. Every way to build a better resume.
        </h2>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          {platformChecklist.map((c) => (
            <span key={c} className="flex items-center gap-2 font-bold uppercase text-black">
              <CheckIcon className="h-5 w-5" /> {c}
            </span>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-3xl px-6 py-20 text-center">
        <WandIcon className="mx-auto h-10 w-10 text-brand-500" />
        <h2 className="mt-4 text-3xl font-black uppercase text-black sm:text-4xl">
          Before you build your next move.
        </h2>
        <p className="mt-4 text-neutral-600">
          Join 500,000+ job seekers using ResumeBlue to get past ATS and into the interview.
        </p>
        <div className="mt-8 flex justify-center">
          <Button size="lg" to="/builder">
            Build the resume that gets me hired →
          </Button>
        </div>
      </section>
    </>
  )
}
