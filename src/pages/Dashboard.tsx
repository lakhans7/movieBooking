import { useNavigate } from 'react-router-dom'
import { DashboardShell } from '../components/layout/DashboardShell'
import { Button } from '../components/ui/Button'
import { IconBadge } from '../components/ui/Card'
import {
  BriefcaseIcon,
  FileIcon,
  LinkedinIcon,
  PlusIcon,
  SearchIcon,
  ShieldIcon,
  TrashIcon,
  UploadIcon,
  ZapIcon,
} from '../components/ui/Icons'
import { useResumeList } from '../store/resumeStore'

const moveCards = [
  { icon: LinkedinIcon, title: 'Import from LinkedIn', desc: 'Bring in your profile and turn it into a resume' },
  { icon: UploadIcon, title: 'Upload your resume', desc: 'Upload once. Stand out with ATS-ready, recruiter-ready design.' },
  { icon: FileIcon, title: 'Start from scratch', desc: 'Create a blank resume' },
  { icon: BriefcaseIcon, title: 'Role-to-resume', desc: 'Name the role. Get the resume that sells you.' },
  { icon: SearchIcon, title: 'Job matcher resume', desc: 'Paste the job. Get the resume that sells you with maximum impact.' },
  { icon: ShieldIcon, title: 'Premium resume audit', desc: 'The resume audit that sells you at your strongest.' },
]

export function Dashboard() {
  const { records, createResume, deleteResume } = useResumeList()
  const navigate = useNavigate()

  const handleCreate = () => {
    const id = createResume(`Untitled Resume ${records.length + 1}`)
    navigate(`/builder/${id}`)
  }

  return (
    <DashboardShell>
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <h1 className="text-3xl font-black text-black">Welcome back 👋</h1>
            <p className="mt-2 text-neutral-600">Let's build your career-winning resume today.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full border-2 border-black bg-white px-4 py-2 text-xs font-bold uppercase">
              0 premium credits
            </span>
            <span className="rounded-full bg-brand-400 px-4 py-2 text-xs font-bold uppercase text-black">
              Free plan
            </span>
          </div>
        </div>

        <section className="mt-12">
          <p className="text-xs font-bold uppercase tracking-wide text-brand-500">
            What do you want to do today?
          </p>
          <h2 className="mt-1 text-2xl font-black text-black">Choose your next move.</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {moveCards.map((c) => (
              <button
                key={c.title}
                type="button"
                onClick={handleCreate}
                className="flex flex-col items-start gap-3 rounded-2xl border border-neutral-200 bg-white p-6 text-left transition hover:border-brand-400 hover:shadow-md"
              >
                <IconBadge>
                  <c.icon className="h-5 w-5" />
                </IconBadge>
                <h3 className="font-bold text-black">{c.title}</h3>
                <p className="text-xs text-neutral-500">{c.desc}</p>
              </button>
            ))}
          </div>
        </section>

        <section className="mt-14">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black text-black">My Resumes</h2>
            <span className="text-sm font-semibold text-brand-600">View All →</span>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {records.map((r) => (
              <div
                key={r.id}
                className="group relative rounded-2xl border border-neutral-200 bg-white p-4 transition hover:border-brand-400 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    if (window.confirm(`Delete "${r.name}"? This can't be undone.`)) {
                      deleteResume(r.id)
                    }
                  }}
                  className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-1.5 text-neutral-400 opacity-0 shadow-sm transition hover:text-red-500 group-hover:opacity-100"
                  aria-label={`Delete ${r.name}`}
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/builder/${r.id}`)}
                  className="w-full text-left"
                >
                  <div className="aspect-[3/4] rounded-lg bg-brand-50 p-3">
                    <div className="h-2 w-2/3 rounded bg-brand-300" />
                    <div className="mt-2 space-y-1">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="h-1 rounded bg-brand-200" style={{ width: `${85 - i * 6}%` }} />
                      ))}
                    </div>
                  </div>
                  <h3 className="mt-3 truncate font-bold text-black">{r.name}</h3>
                  <p className="text-xs text-neutral-500">
                    Updated {new Date(r.updatedAt).toLocaleDateString()}
                  </p>
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={handleCreate}
              className="flex aspect-[3/4.6] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50 text-brand-600 transition hover:bg-brand-100"
            >
              <PlusIcon className="h-8 w-8" />
              <span className="text-sm font-bold">Create New Resume</span>
            </button>
          </div>
        </section>

        <section className="mt-14 grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border-2 border-black bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wide text-brand-500">Start from a role</p>
            <h3 className="mt-2 font-bold text-black">Create a role-ready first draft.</h3>
            <p className="mt-1 text-sm text-neutral-600">
              Answer a few questions and get a focused resume draft for the job you want.
            </p>
            <Button variant="dark" size="md" className="mt-4" onClick={handleCreate}>
              Generate from job role →
            </Button>
          </div>
          <div className="rounded-2xl border-2 border-black bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wide text-brand-500">When you are ready to apply</p>
            <h3 className="mt-2 font-bold text-black">Get job-ready</h3>
            <p className="mt-1 text-sm text-neutral-600">
              Align your resume with the job and check every weak spot.
            </p>
            <Button variant="dark" size="md" className="mt-4" onClick={handleCreate}>
              Tailor to a specific job →
            </Button>
          </div>
          <div className="rounded-2xl border-2 border-black bg-brand-400 p-6">
            <p className="text-xs font-bold uppercase tracking-wide text-black/70">Recommended next step</p>
            <h3 className="mt-2 font-bold text-black">Check it before you send it.</h3>
            <p className="mt-1 text-sm text-black/70">
              A premium audit finds weak wording, missing details and avoidable mistakes.
            </p>
            <p className="mt-2 flex items-center gap-1 text-xs font-bold text-black/70">
              <ZapIcon className="h-3.5 w-3.5" /> Uses 1 premium credit
            </p>
            <Button variant="dark" size="md" className="mt-4" onClick={handleCreate}>
              Run premium audit →
            </Button>
          </div>
        </section>

        <section className="mt-14 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-black px-8 py-6 text-white">
          <div>
            <p className="font-bold">You're on Free Plan</p>
            <p className="text-sm text-neutral-400">
              Upgrade to unlock all features and land your dream job faster.
            </p>
          </div>
          <Button to="/pricing">Manage plan</Button>
        </section>
      </div>
    </DashboardShell>
  )
}
