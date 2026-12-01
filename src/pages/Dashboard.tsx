import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DashboardShell } from '../components/layout/DashboardShell'
import { Button } from '../components/ui/Button'
import { IconBadge } from '../components/ui/Card'
import {
  BriefcaseIcon,
  CheckIcon,
  FileIcon,
  LinkedinIcon,
  PlusIcon,
  SearchIcon,
  ShieldIcon,
  TrashIcon,
  UploadIcon,
  ZapIcon,
} from '../components/ui/Icons'
import { resumeTemplates } from '../data/templates'
import { PhotoUpload } from '../components/builder/PhotoUpload'
import { TemplateThumbnail } from '../components/builder/TemplateThumbnail'
import { consumeUsage } from '../lib/billing'
import { fetchLinkedInProfile, normalizeLinkedInProfileUrl } from '../lib/linkedin'
import {
  ATS_BAND_STYLES,
  consumeAuditCredit,
  getAiAtsScore,
  getAiResumeSuggestions,
  projectPotentialScore,
  type AiAtsResult,
} from '../lib/groq'
import {
  auditResume,
  createGeneratedResumeData,
  createJobMatchResumeData,
  createLinkedInResumeData,
  createRoleResumeData,
  extractResumeTextFromFile,
  optimizeResumeWording,
  type AuditFinding,
  type AuditReport,
  type ResumeData,
} from '../types/resume'
import { getStoredUser, refreshUser } from '../store/authStore'
import { useResumeList } from '../store/resumeStore'

type WizardType = 'linkedin' | 'upload' | 'role' | 'matcher'
type WizardStage = 'input' | 'health' | 'optimizing' | 'templates'

const MISSING_LOCATION_PLACEHOLDER = 'Location not listed'
const GENERIC_UPLOAD_SKILLS = ['Product Strategy', 'Roadmapping', 'Analytics', 'Stakeholder Management']

function isMissingLocation(data: ResumeData): boolean {
  return !data.personal.location.trim() || data.personal.location === MISSING_LOCATION_PLACEHOLDER
}

function isMissingPhone(data: ResumeData): boolean {
  return !data.personal.phone.trim()
}

function isMissingLinkedin(data: ResumeData): boolean {
  return !data.personal.linkedin.trim()
}

function isMissingCertifications(data: ResumeData): boolean {
  return data.certifications.length === 0
}

function isMissingEducation(data: ResumeData): boolean {
  const edu = data.education[0]
  return !edu || edu.school === 'School not listed' || edu.degree === 'Degree pending'
}

function isMissingSkills(data: ResumeData): boolean {
  return (
    data.skills.length === 0 ||
    (data.skills.length === GENERIC_UPLOAD_SKILLS.length && data.skills.every((s, i) => s === GENERIC_UPLOAD_SKILLS[i]))
  )
}

const OPTIMIZE_MESSAGES = [
  'Analyzing your experience…',
  'Strengthening your bullet points…',
  'Polishing your summary…',
  'Fine-tuning your skills section…',
  'Finalizing your resume…',
]

function NaToggle({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-neutral-400">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      N/A
    </label>
  )
}

const WIZARD_TITLES: Record<WizardType, string> = {
  linkedin: 'Import from LinkedIn',
  upload: 'Upload your resume',
  role: 'Role-to-resume',
  matcher: 'Job matcher resume',
}

const STATUS_STYLES: Record<AuditFinding['status'], string> = {
  pass: 'border-green-200 bg-green-50 text-green-700',
  warning: 'border-amber-200 bg-amber-50 text-amber-700',
  fail: 'border-red-200 bg-red-50 text-red-700',
}

const STATUS_LABEL: Record<AuditFinding['status'], string> = {
  pass: 'Pass',
  warning: 'Warning',
  fail: 'Fail',
}

function scoreStyle(score: number) {
  if (score >= 80) return 'border-green-300 bg-green-50 text-green-700'
  if (score >= 50) return 'border-amber-300 bg-amber-50 text-amber-700'
  return 'border-red-300 bg-red-50 text-red-700'
}

function minDelay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

// Role-to-resume and Job-matcher have no source document to pull a real name/email from, so
// they used to ship with a blank name (rendered as the placeholder "Your Name" in the preview)
// and a made-up email. Now that there's a real signed-in account, default those two fields to
// the person's actual name/email instead — only when the generator left them blank, so it never
// overwrites something real.
function withRealIdentity(data: ResumeData, user: { name: string; email: string } | null): ResumeData {
  if (!user) return data
  return {
    ...data,
    personal: {
      ...data.personal,
      fullName: data.personal.fullName || user.name,
      email: data.personal.email || user.email,
    },
  }
}

const moveCards = [
  {
    icon: LinkedinIcon,
    title: 'Import from LinkedIn',
    action: 'linkedin',
    desc: 'Bring in your profile and turn it into a resume',
  },
  {
    icon: UploadIcon,
    title: 'Upload your resume',
    action: 'upload',
    desc: 'Upload once. Stand out with ATS-ready, recruiter-ready design.',
  },
  {
    icon: FileIcon,
    title: 'Start from scratch',
    action: 'start',
    desc: 'Create a blank resume',
  },
  {
    icon: BriefcaseIcon,
    title: 'Role-to-resume',
    action: 'role',
    desc: 'Name the role. Get the resume that sells you.',
  },
  {
    icon: SearchIcon,
    title: 'Job matcher resume',
    action: 'matcher',
    desc: 'Paste the job. Get the resume that sells you with maximum impact.',
  },
  {
    icon: ShieldIcon,
    title: 'Premium resume audit',
    action: 'audit',
    desc: 'The resume audit that sells you at your strongest.',
  },
]

export function Dashboard() {
  const { records, createResume, deleteResume } = useResumeList()
  const navigate = useNavigate()
  const [user, setUser] = useState(getStoredUser())

  const syncUser = () => {
    void refreshUser().then((fresh) => {
      if (fresh) setUser(fresh)
    })
  }

  useEffect(syncUser, [])
  const [wizardOpen, setWizardOpen] = useState(false)
  const [wizardType, setWizardType] = useState<WizardType>('linkedin')
  const [wizardUrl, setWizardUrl] = useState('')
  const [wizardFile, setWizardFile] = useState<File | null>(null)
  const [wizardRole, setWizardRole] = useState('')
  const [wizardJobText, setWizardJobText] = useState('')
  const [wizardPhotoUrl, setWizardPhotoUrl] = useState('')
  const [wizardStage, setWizardStage] = useState<WizardStage>('input')
  const [wizardError, setWizardError] = useState('')
  const [generatedData, setGeneratedData] = useState<ResumeData | null>(null)
  const [matchedSkills, setMatchedSkills] = useState<string[]>([])
  const [generationProgress, setGenerationProgress] = useState(0)
  const [generationStage, setGenerationStage] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)

  const [healthLoading, setHealthLoading] = useState(false)
  const [healthError, setHealthError] = useState('')
  const [healthCurrentScore, setHealthCurrentScore] = useState<AiAtsResult | null>(null)
  const [healthPotentialScore, setHealthPotentialScore] = useState<AiAtsResult | null>(null)
  const healthRequestIdRef = useRef(0)
  const [healthLocation, setHealthLocation] = useState('')
  const [healthPhone, setHealthPhone] = useState('')
  const [healthLinkedin, setHealthLinkedin] = useState('')
  const [healthCertifications, setHealthCertifications] = useState('')
  const [healthSkills, setHealthSkills] = useState('')
  const [healthEduSchool, setHealthEduSchool] = useState('')
  const [healthEduDegree, setHealthEduDegree] = useState('')
  const [healthEduField, setHealthEduField] = useState('')
  const [healthEduStart, setHealthEduStart] = useState('')
  const [healthEduEnd, setHealthEduEnd] = useState('')
  const [naLocation, setNaLocation] = useState(false)
  const [naPhone, setNaPhone] = useState(false)
  const [naLinkedin, setNaLinkedin] = useState(false)
  const [naCertifications, setNaCertifications] = useState(false)
  const [naSkills, setNaSkills] = useState(false)
  const [naEducation, setNaEducation] = useState(false)

  const [optimizeDone, setOptimizeDone] = useState(false)
  const [optimizeError, setOptimizeError] = useState('')
  const [optimizeMessageIndex, setOptimizeMessageIndex] = useState(0)

  const [auditOpen, setAuditOpen] = useState(false)
  const [auditStage, setAuditStage] = useState<'select' | 'result'>('select')
  const [auditTargetId, setAuditTargetId] = useState('')
  const [auditReport, setAuditReport] = useState<AuditReport | null>(null)
  const [auditLoadingId, setAuditLoadingId] = useState('')
  const [auditError, setAuditError] = useState('')

  const handleCreate = async (action: string = 'start') => {
    if (action === 'linkedin' || action === 'upload' || action === 'role' || action === 'matcher') {
      setWizardType(action)
      setWizardUrl('')
      setWizardFile(null)
      setWizardRole('')
      setWizardJobText('')
      setWizardPhotoUrl('')
      setWizardError('')
      setGeneratedData(null)
      setMatchedSkills([])
      setGenerationProgress(0)
      setGenerationStage('')
      setWizardStage('input')
      setHealthLoading(false)
      setHealthError('')
      setHealthCurrentScore(null)
      setHealthPotentialScore(null)
      setHealthLocation('')
      setHealthPhone('')
      setHealthLinkedin('')
      setHealthCertifications('')
      setHealthSkills('')
      setHealthEduSchool('')
      setHealthEduDegree('')
      setHealthEduField('')
      setHealthEduStart('')
      setHealthEduEnd('')
      setNaLocation(false)
      setNaPhone(false)
      setNaLinkedin(false)
      setNaCertifications(false)
      setNaSkills(false)
      setNaEducation(false)
      setWizardOpen(true)
      return
    }

    if (action === 'audit') {
      setAuditStage('select')
      setAuditTargetId('')
      setAuditReport(null)
      setAuditError('')
      setAuditOpen(true)
      return
    }

    const id = await createResume(`Untitled Resume ${records.length + 1}`)
    navigate(`/builder/${id}?intent=${encodeURIComponent(action)}`)
  }

  const runAudit = async (id: string) => {
    const target = records.find((r) => r.id === id)
    if (!target) return
    setAuditError('')
    setAuditLoadingId(id)
    try {
      // The audit's scoring logic is deterministic and has no secret to protect, but *whether
      // the user is allowed to run it at all* is a real, server-enforced credit check — a
      // client-only gate here would be trivial to bypass.
      await consumeAuditCredit()
      setAuditTargetId(id)
      setAuditReport(auditResume(target.data))
      setAuditStage('result')
      syncUser()
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : 'Could not run the audit right now.')
    } finally {
      setAuditLoadingId('')
    }
  }

  const TOTAL_GENERATION_STEPS = 5

  const setStage = (index: number, label: string) => {
    setGenerationStage(label)
    setGenerationProgress(Math.round((index / TOTAL_GENERATION_STEPS) * 100))
  }

  const startGeneration = async () => {
    setWizardError('')
    setGeneratedData(null)
    setIsGenerating(true)
    setGenerationProgress(0)
    let uploadedData: ResumeData | null = null

    try {
      if (wizardType === 'linkedin') {
        await consumeUsage('linkedin-import')
        setStage(1, 'Validating profile link')
        await minDelay(200)
        const normalized = normalizeLinkedInProfileUrl(wizardUrl)
        if (!normalized) {
          throw new Error(
            "That doesn't look like a public LinkedIn profile URL. Expected something like linkedin.com/in/your-name.",
          )
        }

        setStage(2, 'Fetching public profile')
        const profile = await fetchLinkedInProfile(normalized)
        if (!profile) {
          throw new Error(
            "We couldn't read this LinkedIn profile right now — it may be private, or LinkedIn is currently blocking automated access. Try uploading your resume instead.",
          )
        }

        setStage(3, 'Structuring ATS layout')
        await minDelay(150)
        let data = createLinkedInResumeData(profile)

        setStage(4, 'Optimizing wording')
        await minDelay(150)
        data = optimizeResumeWording(data)

        setStage(5, 'Preparing templates')
        await minDelay(150)

        if (wizardPhotoUrl) {
          data = { ...data, personal: { ...data.personal, photoUrl: wizardPhotoUrl } }
        }

        setGeneratedData(data)
        setWizardUrl(profile.profileUrl)
      } else if (wizardType === 'upload') {
        if (!wizardFile) {
          throw new Error('Choose a resume file to upload first.')
        }
        await consumeUsage('upload')

        setStage(1, 'Reading document')
        const text = await extractResumeTextFromFile(wizardFile)

        setStage(2, 'Parsing resume data')
        await minDelay(150)
        let data = createGeneratedResumeData('upload', text)

        setStage(3, 'Structuring ATS layout')
        await minDelay(150)

        setStage(4, 'Optimizing wording')
        await minDelay(150)
        data = optimizeResumeWording(data)

        setStage(5, 'Preparing templates')
        await minDelay(150)

        if (wizardPhotoUrl) {
          data = { ...data, personal: { ...data.personal, photoUrl: wizardPhotoUrl } }
        }

        setGeneratedData(data)
        uploadedData = data
      } else if (wizardType === 'role') {
        if (!wizardRole.trim()) {
          throw new Error('Enter a target role to generate a draft for.')
        }

        setStage(1, 'Reading target role')
        await minDelay(150)
        let data = createRoleResumeData(wizardRole)

        setStage(2, 'Structuring ATS layout')
        await minDelay(150)

        setStage(3, 'Building sample experience')
        await minDelay(150)

        setStage(4, 'Optimizing wording')
        await minDelay(150)
        data = withRealIdentity(optimizeResumeWording(data), user)

        setStage(5, 'Preparing templates')
        await minDelay(150)

        setGeneratedData(data)
      } else if (wizardType === 'matcher') {
        if (!wizardJobText.trim()) {
          throw new Error('Paste a job description to match against.')
        }

        setStage(1, 'Reading job description')
        await minDelay(150)
        const { data: matchData, matchedSkills: matched } = createJobMatchResumeData(wizardJobText)
        let data = matchData

        setStage(2, 'Matching skills & keywords')
        await minDelay(150)

        setStage(3, 'Structuring ATS layout')
        await minDelay(150)

        setStage(4, 'Optimizing wording')
        await minDelay(150)
        data = withRealIdentity(optimizeResumeWording(data), user)

        setStage(5, 'Preparing templates')
        await minDelay(150)

        setMatchedSkills(matched)
        setGeneratedData(data)
      }

      setGenerationProgress(100)

      if (uploadedData) {
        setHealthLocation(isMissingLocation(uploadedData) ? '' : uploadedData.personal.location)
        setHealthPhone(isMissingPhone(uploadedData) ? '' : uploadedData.personal.phone)
        setHealthLinkedin(isMissingLinkedin(uploadedData) ? '' : uploadedData.personal.linkedin)
        setHealthCertifications(isMissingCertifications(uploadedData) ? '' : uploadedData.certifications.join('\n'))
        setHealthSkills(isMissingSkills(uploadedData) ? '' : uploadedData.skills.join(', '))
        const edu = uploadedData.education[0]
        setHealthEduSchool(edu && edu.school !== 'School not listed' ? edu.school : '')
        setHealthEduDegree(edu && edu.degree !== 'Degree pending' ? edu.degree : '')
        setHealthEduField(edu?.field ?? '')
        setHealthEduStart(edu?.startDate ?? '')
        setHealthEduEnd(edu?.endDate ?? '')
        setNaLocation(false)
        setNaPhone(false)
        setNaLinkedin(false)
        setNaCertifications(false)
        setNaSkills(false)
        setNaEducation(false)
        setWizardStage('health')
        void runHealthCheck(uploadedData)
      } else {
        setWizardStage('templates')
      }
    } catch (error) {
      setWizardError(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  const runHealthCheck = async (data: ResumeData) => {
    // Guards against a stale response clobbering a newer one — if the user goes Back and
    // re-uploads a different resume before the previous check's request resolves, whichever
    // network response lands last used to win regardless of which resume it was for, which
    // could show one resume's score while looking at a different resume's details.
    const requestId = ++healthRequestIdRef.current
    setHealthLoading(true)
    setHealthError('')
    setHealthCurrentScore(null)
    setHealthPotentialScore(null)
    try {
      const current = await getAiAtsScore(data)
      if (healthRequestIdRef.current !== requestId) return
      setHealthCurrentScore(current)
      // Illustrative only — see projectPotentialScore's own comment for why this is computed
      // locally instead of spending two more AI calls on every single upload.
      setHealthPotentialScore(projectPotentialScore(current.score))
    } catch (err) {
      if (healthRequestIdRef.current !== requestId) return
      setHealthError(err instanceof Error ? err.message : 'Could not check your ATS score right now.')
    } finally {
      if (healthRequestIdRef.current === requestId) setHealthLoading(false)
    }
  }

  const runAutoOptimize = async (data: ResumeData) => {
    setOptimizeDone(false)
    setOptimizeError('')
    setOptimizeMessageIndex(0)
    const messageTimer = window.setInterval(() => {
      setOptimizeMessageIndex((i) => (i + 1) % OPTIMIZE_MESSAGES.length)
    }, 6500)
    // A deliberate ~32s minimum, independent of how fast the API actually responds — this
    // step applies AI improvements fully automatically (no per-section "use this" review), so
    // the pacing itself communicates that real work is happening rather than the resume just
    // flashing to a different state instantly.
    const minWait = minDelay(32000)
    try {
      const suggestions = await getAiResumeSuggestions(data)
      await minWait
      const optimized: ResumeData = {
        ...data,
        personal: { ...data.personal, summary: suggestions.summary || data.personal.summary },
        experience: data.experience.map((exp, idx) => {
          const match = suggestions.experience[idx]
          return match && match.bullets.length > 0 ? { ...exp, bullets: match.bullets } : exp
        }),
        skills: suggestions.skills.length > 0 ? suggestions.skills : data.skills,
      }
      setGeneratedData(optimized)
    } catch (err) {
      await minWait
      setOptimizeError(
        err instanceof Error ? err.message : 'We could not finish optimizing, but your details are saved.',
      )
    } finally {
      window.clearInterval(messageTimer)
      setOptimizeDone(true)
    }
  }

  // For each of these: a real typed value is used as-is; leaving it blank OR marking it "N/A"
  // both mean the same thing — omit it, don't show a fake placeholder on the final resume.
  // ResumePreview already skips empty contact fields, an empty certifications/education array,
  // etc., so clearing to '' / [] here is enough to make the field disappear from the resume.
  const proceedFromHealthCheck = () => {
    if (!generatedData) {
      setWizardStage('templates')
      return
    }

    const current = generatedData
    const resolvedLocation = naLocation ? '' : healthLocation.trim()
    const resolvedPhone = naPhone ? '' : healthPhone.trim()
    const resolvedLinkedin = naLinkedin ? '' : healthLinkedin.trim()
    const resolvedCertifications = naCertifications
      ? []
      : healthCertifications.trim()
        ? healthCertifications.split('\n').map((s) => s.trim()).filter(Boolean)
        : []
    const resolvedSkills = naSkills
      ? []
      : healthSkills.trim()
        ? healthSkills.split(',').map((s) => s.trim()).filter(Boolean)
        : []

    const eduFilled = !naEducation && (healthEduSchool.trim() || healthEduDegree.trim())

    const merged: ResumeData = {
      ...current,
      personal: {
        ...current.personal,
        location: isMissingLocation(current) ? resolvedLocation : current.personal.location,
        phone: isMissingPhone(current) ? resolvedPhone : current.personal.phone,
        linkedin: isMissingLinkedin(current) ? resolvedLinkedin : current.personal.linkedin,
      },
      // A job's location was always just copied from the person's own location at parse
      // time (it was never really "the company's" location) — so once the person's real
      // location is known (or explicitly cleared), carry that same resolution into every
      // job entry that was still showing the placeholder.
      experience: isMissingLocation(current)
        ? current.experience.map((exp) =>
            !exp.location.trim() || exp.location === MISSING_LOCATION_PLACEHOLDER
              ? { ...exp, location: resolvedLocation }
              : exp,
          )
        : current.experience,
      certifications: isMissingCertifications(current) ? resolvedCertifications : current.certifications,
      skills: isMissingSkills(current) ? resolvedSkills : current.skills,
      education: isMissingEducation(current)
        ? eduFilled
          ? [
              {
                id: current.education[0]?.id ?? 'edu-1',
                school: healthEduSchool.trim() || 'School not listed',
                degree: healthEduDegree.trim() || 'Degree pending',
                field: healthEduField.trim(),
                startDate: healthEduStart.trim(),
                endDate: healthEduEnd.trim(),
              },
            ]
          : []
        : current.education,
    }

    setGeneratedData(merged)
    setWizardStage('optimizing')
    void runAutoOptimize(merged)
  }

  const useTemplate = async (templateId: string, templateName: string) => {
    const actionLabels: Record<WizardType, string> = {
      linkedin: 'LinkedIn profile resume',
      upload: 'Resume upload draft',
      role: 'Role-to-resume draft',
      matcher: 'Job matcher draft',
    }

    const name = actionLabels[wizardType] ?? templateName
    const id = await createResume(name, templateId, generatedData ?? undefined)
    setWizardOpen(false)
    // The auto-optimize step (upload -> health check -> AI pass) already applied an AI
    // improvement to this resume before the user ever reaches the Builder page — flag that
    // here so Builder doesn't also make them click "Get AI suggestions" again just to unlock
    // "Check ATS Score".
    const aiFlag = optimizeDone && !optimizeError ? '&aiOptimized=1' : ''
    navigate(`/builder/${id}?intent=${encodeURIComponent(wizardType)}${aiFlag}`)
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
              {user?.credits ?? 0} premium credit{user?.credits === 1 ? '' : 's'}
            </span>
            <span className="rounded-full bg-brand-400 px-4 py-2 text-xs font-bold uppercase text-black">
              {user?.plan ? `${user.plan} plan` : 'Free plan'}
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
                onClick={() => handleCreate(c.action)}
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
                      void deleteResume(r.id)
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
              onClick={() => handleCreate('start')}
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
            <Button variant="dark" size="md" className="mt-4" onClick={() => handleCreate('role')}>
              Generate from job role →
            </Button>
          </div>
          <div className="rounded-2xl border-2 border-black bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wide text-brand-500">When you are ready to apply</p>
            <h3 className="mt-2 font-bold text-black">Get job-ready</h3>
            <p className="mt-1 text-sm text-neutral-600">
              Align your resume with the job and check every weak spot.
            </p>
            <Button variant="dark" size="md" className="mt-4" onClick={() => handleCreate('matcher')}>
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
            <Button variant="dark" size="md" className="mt-4" onClick={() => handleCreate('audit')}>
              Run premium audit →
            </Button>
          </div>
        </section>

        <section className="mt-14 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-black px-8 py-6 text-white">
          <div>
            <p className="font-bold">
              You're on the {user?.plan ? `${user.plan.charAt(0).toUpperCase()}${user.plan.slice(1)}` : 'Free'} Plan
            </p>
            <p className="text-sm text-neutral-400">
              Upgrade to unlock all features and land your dream job faster.
            </p>
          </div>
          <Button to="/pricing">Manage plan</Button>
        </section>
      </div>

      {wizardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-[28px] border-2 border-black bg-white p-6 shadow-[10px_10px_0_0_rgba(0,0,0,0.18)]">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-200 pb-5">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-brand-600">
                  AI resume studio
                </p>
                <h3 className="mt-2 text-2xl font-black text-black">{WIZARD_TITLES[wizardType]}</h3>
              </div>
              <button
                type="button"
                onClick={() => setWizardOpen(false)}
                className="rounded-full border border-neutral-300 px-3 py-1.5 text-xs font-bold uppercase text-neutral-700"
              >
                Close
              </button>
            </div>

            {wizardStage === 'input' ? (
              <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
                <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5">
                  {wizardType === 'linkedin' && (
                    <>
                      <label htmlFor="linkedin-url" className="text-sm font-bold text-black">
                        LinkedIn profile URL
                      </label>
                      <input
                        id="linkedin-url"
                        value={wizardUrl}
                        onChange={(event) => setWizardUrl(event.target.value)}
                        placeholder="https://www.linkedin.com/in/jordan-lee"
                        className="mt-2 w-full rounded-xl border border-neutral-300 bg-white px-3 py-3 text-sm text-black placeholder:text-neutral-400 focus:border-brand-400 focus:outline-none"
                      />
                      <p className="mt-3 text-sm text-neutral-600">
                        Paste a public LinkedIn profile and we’ll turn it into a recruiter-ready draft.
                      </p>
                    </>
                  )}

                  {wizardType === 'upload' && (
                    <>
                      <label htmlFor="resume-upload" className="text-sm font-bold text-black">
                        Upload a resume file
                      </label>
                      <input
                        id="resume-upload"
                        type="file"
                        accept=".pdf,.docx,.txt"
                        onChange={(event) => {
                          const nextFile = event.target.files?.[0] ?? null
                          setWizardFile(nextFile)
                          setWizardError('')
                        }}
                        className="mt-2 block w-full rounded-xl border border-neutral-300 bg-white px-3 py-3 text-sm text-black file:mr-3 file:rounded-full file:border-0 file:bg-brand-100 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-brand-700"
                      />
                      <p className="mt-3 text-sm text-neutral-600">
                        Upload an existing resume and we’ll match it against 5 strong template options.
                      </p>
                      <div className="mt-5 border-t border-neutral-200 pt-5">
                        <p className="text-sm font-bold text-black">Profile photo</p>
                        <div className="mt-2">
                          <PhotoUpload photoUrl={wizardPhotoUrl} onChange={setWizardPhotoUrl} size={56} />
                        </div>
                      </div>
                    </>
                  )}

                  {wizardType === 'role' && (
                    <>
                      <label htmlFor="target-role" className="text-sm font-bold text-black">
                        Target role
                      </label>
                      <input
                        id="target-role"
                        value={wizardRole}
                        onChange={(event) => {
                          setWizardRole(event.target.value)
                          setWizardError('')
                        }}
                        placeholder="Senior Product Designer"
                        className="mt-2 w-full rounded-xl border border-neutral-300 bg-white px-3 py-3 text-sm text-black placeholder:text-neutral-400 focus:border-brand-400 focus:outline-none"
                      />
                      <p className="mt-3 text-sm text-neutral-600">
                        Name the role you're targeting and we'll draft a focused first version with a
                        relevant summary, skills, and sample experience for that role.
                      </p>
                    </>
                  )}

                  {wizardType === 'matcher' && (
                    <>
                      <label htmlFor="job-description" className="text-sm font-bold text-black">
                        Job description
                      </label>
                      <textarea
                        id="job-description"
                        value={wizardJobText}
                        onChange={(event) => {
                          setWizardJobText(event.target.value)
                          setWizardError('')
                        }}
                        rows={8}
                        placeholder="Paste the full job posting here…"
                        className="mt-2 w-full resize-y rounded-xl border border-neutral-300 bg-white px-3 py-3 text-sm text-black placeholder:text-neutral-400 focus:border-brand-400 focus:outline-none"
                      />
                      <p className="mt-3 text-sm text-neutral-600">
                        We'll scan the posting for the skills and title it mentions and tailor your
                        draft to match them.
                      </p>
                    </>
                  )}
                </div>

                <div className="rounded-2xl border-2 border-black bg-brand-50 p-5">
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-brand-700">
                    Included
                  </p>
                  <ul className="mt-4 space-y-3 text-sm text-neutral-700">
                    <li>• ATS-optimized structure</li>
                    <li>• 5 tailored template options</li>
                    <li>• Recruiter-focused wording</li>
                    <li>• One-click import into the builder</li>
                  </ul>
                  {wizardError ? (
                    <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
                      {wizardError}
                    </div>
                  ) : null}

                  {isGenerating ? (
                    <div className="mt-6 rounded-xl border border-black/10 bg-white p-3">
                      <div className="mb-2 flex items-center justify-between text-[11px] font-black uppercase tracking-[0.2em] text-brand-700">
                        <span>{generationStage || 'Generating resume'}</span>
                        <span>{generationProgress}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-neutral-200">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600 transition-all duration-300"
                          style={{ width: `${generationProgress}%` }}
                        />
                      </div>
                    </div>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => void startGeneration()}
                    disabled={
                      isGenerating ||
                      (wizardType === 'upload' && !wizardFile) ||
                      (wizardType === 'role' && !wizardRole.trim()) ||
                      (wizardType === 'matcher' && !wizardJobText.trim())
                    }
                    className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-black px-4 py-3 text-sm font-bold uppercase text-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isGenerating ? 'Generating...' : 'Generate resume drafts'}
                  </button>
                </div>
              </div>
            ) : wizardStage === 'health' ? (
              <div className="mt-6">
                <div className="mb-5">
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-brand-600">
                    Resume health check
                  </p>
                  <h4 className="mt-1 text-xl font-black text-black">
                    Let's boost your ATS score before you continue
                  </h4>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div
                    className={`rounded-2xl border-2 p-5 ${
                      healthCurrentScore ? ATS_BAND_STYLES[healthCurrentScore.band] : 'border-neutral-200 bg-neutral-50 text-neutral-500'
                    }`}
                  >
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-70">
                      Current ATS score
                    </p>
                    {healthCurrentScore ? (
                      <p className="mt-1 text-3xl font-black">{healthCurrentScore.score}</p>
                    ) : (
                      <p className="mt-1 text-sm font-semibold">{healthLoading ? 'Checking…' : '—'}</p>
                    )}
                  </div>
                  <div
                    className={`rounded-2xl border-2 p-5 ${
                      healthPotentialScore ? ATS_BAND_STYLES[healthPotentialScore.band] : 'border-neutral-200 bg-neutral-50 text-neutral-500'
                    }`}
                  >
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-70">
                      Potential score using our AI tools
                    </p>
                    {healthPotentialScore ? (
                      <p className="mt-1 text-3xl font-black">{healthPotentialScore.score}</p>
                    ) : (
                      <p className="mt-1 text-sm font-semibold">{healthLoading ? 'Estimating…' : '—'}</p>
                    )}
                  </div>
                </div>
                {healthError && (
                  <p className="mt-3 rounded-lg border border-red-300 bg-red-50 p-3 text-xs font-semibold text-red-700">
                    {healthError}
                  </p>
                )}

                {generatedData &&
                  (isMissingLocation(generatedData) ||
                    isMissingPhone(generatedData) ||
                    isMissingLinkedin(generatedData) ||
                    isMissingCertifications(generatedData) ||
                    isMissingSkills(generatedData) ||
                    isMissingEducation(generatedData)) && (
                    <div className="mt-5 rounded-2xl border border-neutral-200 bg-white p-5">
                      <p className="text-sm font-bold text-black">
                        A couple of quick things before we polish this up
                      </p>
                      <p className="mt-1 text-xs text-neutral-500">
                        Doesn't apply to you? Just tick N/A and we'll leave it off your resume.
                      </p>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {isMissingLocation(generatedData) && (
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-sm font-semibold text-neutral-700">
                                Please add your current location
                              </label>
                              <NaToggle checked={naLocation} onChange={setNaLocation} />
                            </div>
                            <input
                              value={healthLocation}
                              onChange={(e) => setHealthLocation(e.target.value)}
                              disabled={naLocation}
                              placeholder="Austin, TX"
                              className="mt-1 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-black placeholder:text-neutral-400 focus:border-brand-400 focus:outline-none disabled:bg-neutral-100 disabled:text-neutral-400"
                            />
                          </div>
                        )}
                        {isMissingPhone(generatedData) && (
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-sm font-semibold text-neutral-700">
                                Please add a phone number recruiters can reach you at
                              </label>
                              <NaToggle checked={naPhone} onChange={setNaPhone} />
                            </div>
                            <input
                              value={healthPhone}
                              onChange={(e) => setHealthPhone(e.target.value)}
                              disabled={naPhone}
                              placeholder="+1 555 010 2020"
                              className="mt-1 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-black placeholder:text-neutral-400 focus:border-brand-400 focus:outline-none disabled:bg-neutral-100 disabled:text-neutral-400"
                            />
                          </div>
                        )}
                        {isMissingLinkedin(generatedData) && (
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-sm font-semibold text-neutral-700">
                                Please add your LinkedIn profile link
                              </label>
                              <NaToggle checked={naLinkedin} onChange={setNaLinkedin} />
                            </div>
                            <input
                              value={healthLinkedin}
                              onChange={(e) => setHealthLinkedin(e.target.value)}
                              disabled={naLinkedin}
                              placeholder="linkedin.com/in/jordanlee"
                              className="mt-1 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-black placeholder:text-neutral-400 focus:border-brand-400 focus:outline-none disabled:bg-neutral-100 disabled:text-neutral-400"
                            />
                          </div>
                        )}
                        {isMissingCertifications(generatedData) && (
                          <div className="sm:col-span-2">
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-sm font-semibold text-neutral-700">
                                Please add any certifications you've completed (one per line)
                              </label>
                              <NaToggle checked={naCertifications} onChange={setNaCertifications} />
                            </div>
                            <textarea
                              value={healthCertifications}
                              onChange={(e) => setHealthCertifications(e.target.value)}
                              disabled={naCertifications}
                              rows={2}
                              placeholder="PMP — Project Management Institute"
                              className="mt-1 w-full resize-y rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-black placeholder:text-neutral-400 focus:border-brand-400 focus:outline-none disabled:bg-neutral-100 disabled:text-neutral-400"
                            />
                          </div>
                        )}
                        {isMissingSkills(generatedData) && (
                          <div className="sm:col-span-2">
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-sm font-semibold text-neutral-700">
                                Please list a few of your key skills (comma separated)
                              </label>
                              <NaToggle checked={naSkills} onChange={setNaSkills} />
                            </div>
                            <input
                              value={healthSkills}
                              onChange={(e) => setHealthSkills(e.target.value)}
                              disabled={naSkills}
                              placeholder="SQL, Roadmapping, Figma, A/B Testing"
                              className="mt-1 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-black placeholder:text-neutral-400 focus:border-brand-400 focus:outline-none disabled:bg-neutral-100 disabled:text-neutral-400"
                            />
                          </div>
                        )}
                        {isMissingEducation(generatedData) && (
                          <div className="sm:col-span-2">
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-sm font-semibold text-neutral-700">
                                Please add your education details
                              </label>
                              <NaToggle checked={naEducation} onChange={setNaEducation} />
                            </div>
                            <div className="mt-1 grid gap-3 sm:grid-cols-2">
                              <input
                                value={healthEduSchool}
                                onChange={(e) => setHealthEduSchool(e.target.value)}
                                disabled={naEducation}
                                placeholder="School — State University"
                                className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-black placeholder:text-neutral-400 focus:border-brand-400 focus:outline-none disabled:bg-neutral-100 disabled:text-neutral-400"
                              />
                              <input
                                value={healthEduDegree}
                                onChange={(e) => setHealthEduDegree(e.target.value)}
                                disabled={naEducation}
                                placeholder="Degree — B.Sc. Computer Science"
                                className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-black placeholder:text-neutral-400 focus:border-brand-400 focus:outline-none disabled:bg-neutral-100 disabled:text-neutral-400"
                              />
                              <input
                                value={healthEduField}
                                onChange={(e) => setHealthEduField(e.target.value)}
                                disabled={naEducation}
                                placeholder="Field of study — Computer Science"
                                className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-black placeholder:text-neutral-400 focus:border-brand-400 focus:outline-none disabled:bg-neutral-100 disabled:text-neutral-400"
                              />
                              <div className="grid grid-cols-2 gap-3">
                                <input
                                  value={healthEduStart}
                                  onChange={(e) => setHealthEduStart(e.target.value)}
                                  disabled={naEducation}
                                  placeholder="Start — 2018"
                                  className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-black placeholder:text-neutral-400 focus:border-brand-400 focus:outline-none disabled:bg-neutral-100 disabled:text-neutral-400"
                                />
                                <input
                                  value={healthEduEnd}
                                  onChange={(e) => setHealthEduEnd(e.target.value)}
                                  disabled={naEducation}
                                  placeholder="End — 2022"
                                  className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-black placeholder:text-neutral-400 focus:border-brand-400 focus:outline-none disabled:bg-neutral-100 disabled:text-neutral-400"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                <div className="mt-5 flex flex-wrap justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setWizardStage('templates')}
                    className="rounded-full border border-neutral-300 px-4 py-2.5 text-xs font-bold uppercase text-neutral-700"
                  >
                    Skip for now
                  </button>
                  <Button variant="dark" size="md" onClick={proceedFromHealthCheck}>
                    Continue →
                  </Button>
                </div>
              </div>
            ) : wizardStage === 'optimizing' ? (
              <div className="mt-6 flex flex-col items-center justify-center px-6 py-14 text-center">
                {!optimizeDone ? (
                  <>
                    <div className="h-16 w-16 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
                    <p className="mt-6 text-xs font-black uppercase tracking-[0.2em] text-brand-600">
                      Optimizing with AI
                    </p>
                    <p className="mt-2 text-lg font-black text-black">{OPTIMIZE_MESSAGES[optimizeMessageIndex]}</p>
                    <p className="mt-2 max-w-sm text-sm text-neutral-500">
                      Sit tight — we're rewriting your summary, sharpening your bullet points, and
                      tightening your skills for a stronger ATS match.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
                      <CheckIcon className="h-8 w-8" />
                    </div>
                    <p className="mt-6 text-lg font-black text-black">
                      Thank you! Check your resume and ATS score now.
                    </p>
                    {optimizeError && (
                      <p className="mt-2 text-xs font-semibold text-red-600">{optimizeError}</p>
                    )}
                    <Button variant="dark" size="md" className="mt-6" onClick={() => setWizardStage('templates')}>
                      Continue →
                    </Button>
                  </>
                )}
              </div>
            ) : (
              <div className="mt-6">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.2em] text-brand-600">
                      Choose a direction
                    </p>
                    <h4 className="mt-1 text-xl font-black text-black">Best-fit resume templates</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWizardStage('input')}
                    className="rounded-full border border-neutral-300 px-3 py-1.5 text-xs font-bold uppercase text-neutral-700"
                  >
                    Back
                  </button>
                </div>

                {wizardType === 'matcher' && matchedSkills.length > 0 && (
                  <div className="mb-5 rounded-2xl border border-brand-200 bg-brand-50 p-4">
                    <p className="text-xs font-black uppercase tracking-[0.2em] text-brand-700">
                      {matchedSkills.length} skill{matchedSkills.length === 1 ? '' : 's'} matched from this job description
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {matchedSkills.map((skill) => (
                        <span key={skill} className="rounded-full border border-brand-300 bg-white px-2.5 py-1 text-xs font-semibold text-brand-700">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {resumeTemplates.map((template) => (
                    <div
                      key={template.id}
                      className="overflow-hidden rounded-2xl border-2 border-black bg-white shadow-[5px_5px_0_0_rgba(0,0,0,0.08)]"
                    >
                      <div className="aspect-[3/4] p-4" style={{ background: `${template.accent}18` }}>
                        <TemplateThumbnail template={template} data={generatedData ?? undefined} />
                      </div>
                      <div className="space-y-2 p-4">
                        <div>
                          <h5 className="font-black text-black">{template.name}</h5>
                          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">
                            {template.category}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => useTemplate(template.id, template.name)}
                          className="inline-flex w-full items-center justify-center rounded-full bg-brand-400 px-3 py-2.5 text-xs font-black uppercase text-black"
                        >
                          Use {template.name} Template
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {auditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px] border-2 border-black bg-white p-6 shadow-[10px_10px_0_0_rgba(0,0,0,0.18)]">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-200 pb-5">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-brand-600">
                  Premium resume audit
                </p>
                <h3 className="mt-2 text-2xl font-black text-black">
                  {auditStage === 'select' ? 'Choose a resume to audit' : 'Audit results'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAuditOpen(false)}
                className="rounded-full border border-neutral-300 px-3 py-1.5 text-xs font-bold uppercase text-neutral-700"
              >
                Close
              </button>
            </div>

            {auditStage === 'select' ? (
              <div className="mt-6">
                {auditError && (
                  <p className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm font-semibold text-red-700">
                    {auditError}
                  </p>
                )}
                {records.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 p-6 text-center">
                    <p className="text-sm text-neutral-600">
                      You don't have any resumes yet. Create one first, then come back to audit it.
                    </p>
                    <Button
                      variant="dark"
                      size="md"
                      className="mt-4"
                      onClick={() => {
                        setAuditOpen(false)
                        handleCreate('start')
                      }}
                    >
                      Create a resume
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {records.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => void runAudit(r.id)}
                        disabled={auditLoadingId === r.id}
                        className="flex w-full items-center justify-between rounded-2xl border border-neutral-200 px-4 py-3 text-left transition hover:border-brand-400 hover:shadow-sm disabled:opacity-50"
                      >
                        <div>
                          <p className="font-bold text-black">{r.name}</p>
                          <p className="text-xs text-neutral-500">
                            Updated {new Date(r.updatedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-bold uppercase text-brand-600">
                          {auditLoadingId === r.id ? 'Auditing…' : 'Audit →'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : auditReport ? (
              <div className="mt-6">
                <div className={`flex items-center gap-4 rounded-2xl border-2 p-5 ${scoreStyle(auditReport.score)}`}>
                  <div className="text-4xl font-black">{auditReport.score}</div>
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.2em]">Resume score</p>
                    <p className="text-sm">
                      {auditReport.score >= 80
                        ? 'Strong — just a few polish items below.'
                        : auditReport.score >= 50
                          ? 'Decent, but several things worth fixing.'
                          : 'Needs real work before you send this.'}
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-2">
                  {auditReport.findings.map((f) => (
                    <div key={f.id} className={`rounded-xl border px-4 py-3 ${STATUS_STYLES[f.status]}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wide opacity-70">{f.category}</p>
                          <p className="text-sm font-bold">{f.message}</p>
                        </div>
                        <span className="shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-black uppercase">
                          {STATUS_LABEL[f.status]}
                        </span>
                      </div>
                      {f.tip && <p className="mt-1 text-xs opacity-80">{f.tip}</p>}
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Button
                    variant="dark"
                    size="md"
                    onClick={() => {
                      setAuditOpen(false)
                      navigate(`/builder/${auditTargetId}`)
                    }}
                  >
                    Continue editing →
                  </Button>
                  <Button variant="outline" size="md" onClick={() => setAuditStage('select')}>
                    Audit another resume
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </DashboardShell>
  )
}
