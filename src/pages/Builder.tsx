import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Field, TextArea, TextInput } from '../components/builder/fields'
import { ResumePreview } from '../components/builder/ResumePreview'
import { Button } from '../components/ui/Button'
import { DownloadIcon, PlusIcon, TrashIcon } from '../components/ui/Icons'
import { makeEntryId, useResume, useResumeList } from '../store/resumeStore'
import type { EducationEntry, ExperienceEntry } from '../types/resume'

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

export function Builder() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { createResume } = useResumeList()
  const { record, update, rename } = useResume(id)

  useEffect(() => {
    if (!id) {
      const newId = createResume('Untitled Resume')
      navigate(`/builder/${newId}`, { replace: true })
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
      <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-neutral-200 bg-white px-6 py-3">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="md" to="/dashboard">
            ← Dashboard
          </Button>
          <input
            className="rounded-lg border border-transparent px-2 py-1 text-sm font-bold text-black hover:border-neutral-200 focus:border-brand-400 focus:outline-none"
            value={record.name}
            onChange={(e) => rename(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden items-center gap-2 sm:flex">
            <div className="h-2 w-28 overflow-hidden rounded-full bg-neutral-200">
              <div className="h-full bg-brand-500" style={{ width: `${completeness}%` }} />
            </div>
            <span className="text-xs font-bold text-neutral-500">{completeness}% complete</span>
          </div>
          <Button size="md" onClick={() => window.print()}>
            <DownloadIcon className="h-4 w-4" /> Download PDF
          </Button>
        </div>
      </header>

      <div className="no-print grid flex-1 gap-6 px-6 py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-neutral-200 bg-white p-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-brand-600">
              Personal details
            </h2>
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
            <ResumePreview data={data} />
          </div>
        </div>
      </div>

      <div className="hidden print:block">
        <ResumePreview data={data} />
      </div>
    </div>
  )
}
