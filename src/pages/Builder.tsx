import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Field, TextArea, TextInput } from '../components/builder/fields'
import { PhotoUpload } from '../components/builder/PhotoUpload'
import { ResumePreview } from '../components/builder/ResumePreview'
import { Button } from '../components/ui/Button'
import { DownloadIcon, PlusIcon, TrashIcon, WandIcon, ZapIcon } from '../components/ui/Icons'
import { ATS_BAND_STYLES, getAiAtsScore, getAiResumeSuggestions, type AiAtsResult, type AiResumeSuggestions } from '../lib/groq'
import { makeEntryId, useResume, useResumeList } from '../store/resumeStore'
import type { EducationEntry, ExperienceEntry, ProjectEntry } from '../types/resume'

function blankExperience(): ExperienceEntry {
  return {
    id: makeEntryId(),
    company: '',
    role: '',
    location: '',
    startDate: '',
    endDate: '',
    current: false,
    bullets: [''],
  }
}

function blankEducation(): EducationEntry {
  return {
    id: makeEntryId(),
    school: '',
    degree: '',
    field: '',
    startDate: '',
    endDate: '',
  }
}

function blankProject(): ProjectEntry {
  return {
    id: makeEntryId(),
    name: '',
    bullets: [''],
    tools: '',
  }
}

export function Builder() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { createResume } = useResumeList()
  const { record, update, rename } = useResume(id)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [aiResult, setAiResult] = useState<AiResumeSuggestions | null>(null)
  const [atsLoading, setAtsLoading] = useState(false)
  const [atsError, setAtsError] = useState<string | null>(null)
  const [atsResult, setAtsResult] = useState<AiAtsResult | null>(null)
  // If the Dashboard's upload -> health check -> AI auto-optimize flow already ran (see
  // Dashboard.tsx's `useTemplate`), this resume arrives here pre-optimized — don't also make
  // the user click "Get AI suggestions" again just to unlock "Check ATS Score".
  const [hasAppliedAiChange, setHasAppliedAiChange] = useState(
    () => new URLSearchParams(location.search).get('aiOptimized') === '1',
  )
  const intent = new URLSearchParams(location.search).get('intent') ?? 'start'
  const intentLabel: Record<string, string> = {
    linkedin: 'LinkedIn import',
    upload: 'Resume upload',
    start: 'Blank resume',
    role: 'Role-to-resume',
    matcher: 'Job matcher',
    audit: 'Premium audit',
  }

  useEffect(() => {
    if (!id) {
      void createResume('Untitled Resume').then((newId) => {
        navigate(`/builder/${newId}`, { replace: true })
      })
    }
  }, [id, createResume, navigate])

  if (!record) {
    return (
      <div className="flex min-h-screen items-center justify-center text-neutral-500">
        Loading your resume…
      </div>
    )
  }

  const { data } = record

  async function runAiSuggestions() {
    setAiLoading(true)
    setAiError(null)
    try {
      const result = await getAiResumeSuggestions(data)
      setAiResult(result)
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI request failed.')
    } finally {
      setAiLoading(false)
    }
  }

  async function runAtsCheck() {
    setAtsLoading(true)
    setAtsError(null)
    try {
      const result = await getAiAtsScore(data)
      setAtsResult(result)
      // Re-lock immediately: the score is cached and stays on screen, but checking again
      // burns a real API call, so require another applied suggestion before it's allowed
      // again — otherwise the button invites free-spamming the LLM.
      setHasAppliedAiChange(false)
    } catch (err) {
      setAtsError(err instanceof Error ? err.message : 'ATS check failed.')
    } finally {
      setAtsLoading(false)
    }
  }

  const sectionsFilled = [
    Boolean(data.personal.fullName && data.personal.title),
    Boolean(data.personal.summary),
    data.experience.length > 0,
    data.education.length > 0,
    data.skills.length > 0,
  ]
  const completeness = Math.round(
    (sectionsFilled.filter(Boolean).length / sectionsFilled.length) * 100,
  )

  return (
    <div className="flex min-h-screen flex-col bg-neutral-50">
      <header className="no-print sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-white px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <Button variant="ghost" size="md" to="/dashboard">
            ← Dashboard
          </Button>
          <input
            className="w-28 min-w-0 rounded-lg border border-transparent px-2 py-1 text-sm font-bold text-black hover:border-neutral-200 focus:border-brand-400 focus:outline-none sm:w-auto"
            value={record.name}
            onChange={(e) => rename(e.target.value)}
          />
          <span className="hidden rounded-full border border-brand-300 bg-brand-50 px-2 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-brand-700 sm:inline-block">
            {intentLabel[intent] ?? 'Resume'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
          <div className="hidden items-center gap-2 lg:flex">
            <div className="h-2 w-28 overflow-hidden rounded-full bg-neutral-200">
              <div className="h-full bg-brand-500" style={{ width: `${completeness}%` }} />
            </div>
            <span className="text-xs font-bold text-neutral-500">{completeness}% complete</span>
          </div>
          <div className="flex items-center gap-2">
            <span title={!hasAppliedAiChange ? 'Please make the changes as per the suggestions' : undefined}>
              <Button size="md" variant="outline" onClick={runAtsCheck} disabled={atsLoading || !hasAppliedAiChange}>
                <ZapIcon className="h-4 w-4" /> {atsLoading ? 'Checking…' : 'Check ATS Score'}
              </Button>
            </span>
            {atsResult && (
              <span
                className={`rounded-full border-2 px-3 py-1.5 text-xs font-black ${ATS_BAND_STYLES[atsResult.band]}`}
              >
                {atsResult.score}
              </span>
            )}
          </div>
          <Button size="md" onClick={() => window.print()}>
            <DownloadIcon className="h-4 w-4" /> Download PDF
          </Button>
        </div>
      </header>
      {atsError && (
        <p className="no-print mx-6 mt-3 rounded-lg border border-red-300 bg-red-50 p-3 text-xs font-semibold text-red-700">
          {atsError}
        </p>
      )}

      <div className="no-print grid flex-1 gap-6 px-6 py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="rounded-2xl border-2 border-black bg-brand-50 p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-brand-700">
                  <WandIcon className="h-4 w-4" /> AI resume assistant
                </h2>
                <p className="mt-1 text-xs text-neutral-500">
                  Powered by AI — available on the Starter plan and above.
                </p>
              </div>
              <Button size="md" onClick={runAiSuggestions} disabled={aiLoading}>
                <WandIcon className="h-4 w-4" /> {aiLoading ? 'Analyzing…' : 'Get AI suggestions'}
              </Button>
            </div>

            {aiError && (
              <p className="mt-4 rounded-lg border border-red-300 bg-red-50 p-3 text-xs font-semibold text-red-700">
                {aiError}
              </p>
            )}

            {aiResult && (
              <div className="mt-4 space-y-4">
                <div className="rounded-xl border border-neutral-200 bg-white p-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-bold uppercase text-neutral-400">
                      Suggested summary
                    </span>
                    <Button
                      size="md"
                      variant="outline"
                      onClick={() => {
                        update((d) => ({
                          ...d,
                          personal: { ...d.personal, summary: aiResult.summary },
                        }))
                        setHasAppliedAiChange(true)
                      }}
                    >
                      Use this
                    </Button>
                  </div>
                  <p className="mt-2 text-sm text-neutral-700">{aiResult.summary}</p>
                </div>

                {aiResult.experience.map((exp, idx) => {
                  const target = data.experience[idx]
                  if (!target) return null
                  return (
                    <div key={target.id} className="rounded-xl border border-neutral-200 bg-white p-4">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-xs font-bold uppercase text-neutral-400">
                          Suggested bullets — {exp.role || target.role} @ {exp.company || target.company}
                        </span>
                        <Button
                          size="md"
                          variant="outline"
                          onClick={() => {
                            update((d) => ({
                              ...d,
                              experience: d.experience.map((e, i) =>
                                i === idx ? { ...e, bullets: exp.bullets } : e,
                              ),
                            }))
                            setHasAppliedAiChange(true)
                          }}
                        >
                          Use these
                        </Button>
                      </div>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-neutral-700">
                        {exp.bullets.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  )
                })}

                <div className="rounded-xl border border-neutral-200 bg-white p-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-bold uppercase text-neutral-400">
                      Suggested skills
                    </span>
                    <Button
                      size="md"
                      variant="outline"
                      onClick={() => {
                        update((d) => ({ ...d, skills: aiResult.skills }))
                        setHasAppliedAiChange(true)
                      }}
                    >
                      Use these
                    </Button>
                  </div>
                  <p className="mt-2 text-sm text-neutral-700">{aiResult.skills.join(', ')}</p>
                </div>

                <div className="rounded-xl border border-neutral-200 bg-white p-4">
                  <span className="text-xs font-bold uppercase text-neutral-400">Tips</span>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-neutral-700">
                    {aiResult.suggestions.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-brand-600">
              Personal details
            </h2>
            <div className="mt-4">
              <PhotoUpload
                photoUrl={data.personal.photoUrl}
                onChange={(dataUrl) =>
                  update((d) => ({ ...d, personal: { ...d.personal, photoUrl: dataUrl } }))
                }
              />
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Full name">
                <TextInput
                  value={data.personal.fullName}
                  onChange={(v) => update((d) => ({ ...d, personal: { ...d.personal, fullName: v } }))}
                  placeholder="Jordan Lee"
                />
              </Field>
              <Field label="Target title">
                <TextInput
                  value={data.personal.title}
                  onChange={(v) => update((d) => ({ ...d, personal: { ...d.personal, title: v } }))}
                  placeholder="Product Manager"
                />
              </Field>
              <Field label="Email">
                <TextInput
                  type="email"
                  value={data.personal.email}
                  onChange={(v) => update((d) => ({ ...d, personal: { ...d.personal, email: v } }))}
                  placeholder="jordan@email.com"
                />
              </Field>
              <Field label="Phone">
                <TextInput
                  value={data.personal.phone}
                  onChange={(v) => update((d) => ({ ...d, personal: { ...d.personal, phone: v } }))}
                  placeholder="+1 555 010 2020"
                />
              </Field>
              <Field label="Location">
                <TextInput
                  value={data.personal.location}
                  onChange={(v) => update((d) => ({ ...d, personal: { ...d.personal, location: v } }))}
                  placeholder="Austin, TX"
                />
              </Field>
              <Field label="LinkedIn">
                <TextInput
                  value={data.personal.linkedin}
                  onChange={(v) => update((d) => ({ ...d, personal: { ...d.personal, linkedin: v } }))}
                  placeholder="linkedin.com/in/jordanlee"
                />
              </Field>
            </div>
            <Field label="Summary" className="mt-4">
              <TextArea
                value={data.personal.summary}
                onChange={(v) => update((d) => ({ ...d, personal: { ...d.personal, summary: v } }))}
                placeholder="Results-driven product manager with 6+ years shipping consumer apps used by millions."
                rows={4}
              />
            </Field>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wide text-brand-600">
                Experience
              </h2>
              <Button
                size="md"
                variant="outline"
                onClick={() =>
                  update((d) => ({ ...d, experience: [...d.experience, blankExperience()] }))
                }
              >
                <PlusIcon className="h-4 w-4" /> Add role
              </Button>
            </div>
            <div className="mt-4 space-y-6">
              {data.experience.map((exp, idx) => (
                <div key={exp.id} className="rounded-xl border border-neutral-200 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-neutral-400">
                      Role {idx + 1}
                    </span>
                    <button
                      type="button"
                      className="text-neutral-400 hover:text-red-500"
                      onClick={() =>
                        update((d) => ({
                          ...d,
                          experience: d.experience.filter((e) => e.id !== exp.id),
                        }))
                      }
                      aria-label="Remove role"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Field label="Job title">
                      <TextInput
                        value={exp.role}
                        onChange={(v) =>
                          update((d) => ({
                            ...d,
                            experience: d.experience.map((e) => (e.id === exp.id ? { ...e, role: v } : e)),
                          }))
                        }
                      />
                    </Field>
                    <Field label="Company">
                      <TextInput
                        value={exp.company}
                        onChange={(v) =>
                          update((d) => ({
                            ...d,
                            experience: d.experience.map((e) => (e.id === exp.id ? { ...e, company: v } : e)),
                          }))
                        }
                      />
                    </Field>
                    <Field label="Location">
                      <TextInput
                        value={exp.location}
                        onChange={(v) =>
                          update((d) => ({
                            ...d,
                            experience: d.experience.map((e) => (e.id === exp.id ? { ...e, location: v } : e)),
                          }))
                        }
                      />
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Start">
                        <TextInput
                          value={exp.startDate}
                          onChange={(v) =>
                            update((d) => ({
                              ...d,
                              experience: d.experience.map((e) =>
                                e.id === exp.id ? { ...e, startDate: v } : e,
                              ),
                            }))
                          }
                          placeholder="Jan 2022"
                        />
                      </Field>
                      <Field label="End">
                        <TextInput
                          value={exp.current ? '' : exp.endDate}
                          onChange={(v) =>
                            update((d) => ({
                              ...d,
                              experience: d.experience.map((e) =>
                                e.id === exp.id ? { ...e, endDate: v } : e,
                              ),
                            }))
                          }
                          placeholder={exp.current ? 'Present' : 'Mar 2024'}
                        />
                      </Field>
                    </div>
                  </div>
                  <label className="mt-3 flex items-center gap-2 text-xs font-semibold text-neutral-600">
                    <input
                      type="checkbox"
                      checked={exp.current}
                      onChange={(e) =>
                        update((d) => ({
                          ...d,
                          experience: d.experience.map((ex) =>
                            ex.id === exp.id ? { ...ex, current: e.target.checked } : ex,
                          ),
                        }))
                      }
                    />
                    I currently work here
                  </label>
                  <Field label="Highlights (one per line)" className="mt-3">
                    <TextArea
                      rows={4}
                      value={exp.bullets.join('\n')}
                      onChange={(v) =>
                        update((d) => ({
                          ...d,
                          experience: d.experience.map((e) =>
                            e.id === exp.id ? { ...e, bullets: v.split('\n') } : e,
                          ),
                        }))
                      }
                      placeholder="Led a team of 5 engineers to launch a feature that grew retention by 12%"
                    />
                  </Field>
                </div>
              ))}
              {data.experience.length === 0 && (
                <p className="text-sm text-neutral-400">No roles added yet.</p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wide text-brand-600">
                Education
              </h2>
              <Button
                size="md"
                variant="outline"
                onClick={() =>
                  update((d) => ({ ...d, education: [...d.education, blankEducation()] }))
                }
              >
                <PlusIcon className="h-4 w-4" /> Add school
              </Button>
            </div>
            <div className="mt-4 space-y-6">
              {data.education.map((ed, idx) => (
                <div key={ed.id} className="rounded-xl border border-neutral-200 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-neutral-400">
                      School {idx + 1}
                    </span>
                    <button
                      type="button"
                      className="text-neutral-400 hover:text-red-500"
                      onClick={() =>
                        update((d) => ({
                          ...d,
                          education: d.education.filter((e) => e.id !== ed.id),
                        }))
                      }
                      aria-label="Remove school"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Field label="School">
                      <TextInput
                        value={ed.school}
                        onChange={(v) =>
                          update((d) => ({
                            ...d,
                            education: d.education.map((e) => (e.id === ed.id ? { ...e, school: v } : e)),
                          }))
                        }
                      />
                    </Field>
                    <Field label="Degree">
                      <TextInput
                        value={ed.degree}
                        onChange={(v) =>
                          update((d) => ({
                            ...d,
                            education: d.education.map((e) => (e.id === ed.id ? { ...e, degree: v } : e)),
                          }))
                        }
                        placeholder="B.Sc."
                      />
                    </Field>
                    <Field label="Field of study">
                      <TextInput
                        value={ed.field}
                        onChange={(v) =>
                          update((d) => ({
                            ...d,
                            education: d.education.map((e) => (e.id === ed.id ? { ...e, field: v } : e)),
                          }))
                        }
                      />
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Start">
                        <TextInput
                          value={ed.startDate}
                          onChange={(v) =>
                            update((d) => ({
                              ...d,
                              education: d.education.map((e) =>
                                e.id === ed.id ? { ...e, startDate: v } : e,
                              ),
                            }))
                          }
                          placeholder="2018"
                        />
                      </Field>
                      <Field label="End">
                        <TextInput
                          value={ed.endDate}
                          onChange={(v) =>
                            update((d) => ({
                              ...d,
                              education: d.education.map((e) =>
                                e.id === ed.id ? { ...e, endDate: v } : e,
                              ),
                            }))
                          }
                          placeholder="2022"
                        />
                      </Field>
                    </div>
                  </div>
                </div>
              ))}
              {data.education.length === 0 && (
                <p className="text-sm text-neutral-400">No schools added yet.</p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wide text-brand-600">
                Projects
              </h2>
              <Button
                size="md"
                variant="outline"
                onClick={() =>
                  update((d) => ({ ...d, projects: [...d.projects, blankProject()] }))
                }
              >
                <PlusIcon className="h-4 w-4" /> Add project
              </Button>
            </div>
            <div className="mt-4 space-y-6">
              {data.projects.map((proj, idx) => (
                <div key={proj.id} className="rounded-xl border border-neutral-200 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-neutral-400">
                      Project {idx + 1}
                    </span>
                    <button
                      type="button"
                      className="text-neutral-400 hover:text-red-500"
                      onClick={() =>
                        update((d) => ({
                          ...d,
                          projects: d.projects.filter((p) => p.id !== proj.id),
                        }))
                      }
                      aria-label="Remove project"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Field label="Project name">
                      <TextInput
                        value={proj.name}
                        onChange={(v) =>
                          update((d) => ({
                            ...d,
                            projects: d.projects.map((p) => (p.id === proj.id ? { ...p, name: v } : p)),
                          }))
                        }
                        placeholder="Design System Overhaul"
                      />
                    </Field>
                    <Field label="Tools / tech used">
                      <TextInput
                        value={proj.tools}
                        onChange={(v) =>
                          update((d) => ({
                            ...d,
                            projects: d.projects.map((p) => (p.id === proj.id ? { ...p, tools: v } : p)),
                          }))
                        }
                        placeholder="Figma, React, Storybook"
                      />
                    </Field>
                  </div>
                  <Field label="Highlights (one per line)" className="mt-3">
                    <TextArea
                      rows={3}
                      value={proj.bullets.join('\n')}
                      onChange={(v) =>
                        update((d) => ({
                          ...d,
                          projects: d.projects.map((p) =>
                            p.id === proj.id ? { ...p, bullets: v.split('\n') } : p,
                          ),
                        }))
                      }
                      placeholder="Unified 200+ components into a single token-based library adopted company-wide"
                    />
                  </Field>
                </div>
              ))}
              {data.projects.length === 0 && (
                <p className="text-sm text-neutral-400">No projects added yet.</p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-brand-600">
              Skills &amp; certifications
            </h2>
            <Field label="Skills (comma separated)" className="mt-4">
              <TextInput
                value={data.skills.join(', ')}
                onChange={(v) =>
                  update((d) => ({
                    ...d,
                    skills: v
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  }))
                }
                placeholder="SQL, Roadmapping, Figma, A/B Testing"
              />
            </Field>
            <Field label="Certifications (one per line)" className="mt-4">
              <TextArea
                rows={3}
                value={data.certifications.join('\n')}
                onChange={(v) =>
                  update((d) => ({
                    ...d,
                    certifications: v.split('\n').filter(Boolean),
                  }))
                }
                placeholder="PMP — Project Management Institute"
              />
            </Field>
          </section>
        </div>

        <div className="lg:sticky lg:top-20 lg:h-fit">
          <div className="rounded-2xl bg-neutral-100 p-4">
            <ResumePreview data={data} templateId={record.template} />
          </div>
        </div>
      </div>

      <div className="hidden print:block">
        <ResumePreview data={data} templateId={record.template} />
      </div>
    </div>
  )
}
