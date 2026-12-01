import { useCallback, useEffect, useRef, useState } from 'react'
import type { ResumeData, ResumeRecord } from '../types/resume'
import { createBlankResumeData } from '../types/resume'
import { apiFetch } from '../lib/api'

function makeId() {
  return Math.random().toString(36).slice(2, 10)
}

export function makeEntryId() {
  return makeId()
}

export function useResumeList() {
  const [records, setRecords] = useState<ResumeRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await apiFetch<{ resumes: ResumeRecord[] }>('/resumes')
      setRecords(result.resumes)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your resumes.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const createResume = useCallback(async (name: string, template = 'classic', initialData?: ResumeData) => {
    const result = await apiFetch<{ resume: ResumeRecord }>('/resumes', {
      method: 'POST',
      body: JSON.stringify({ name, template, data: initialData ?? createBlankResumeData() }),
    })
    setRecords((prev) => [result.resume, ...prev])
    return result.resume.id
  }, [])

  const deleteResume = useCallback(async (id: string) => {
    await apiFetch(`/resumes/${id}`, { method: 'DELETE' })
    setRecords((prev) => prev.filter((r) => r.id !== id))
  }, [])

  return { records, loading, error, refresh, createResume, deleteResume }
}

const SAVE_DEBOUNCE_MS = 600

export function useResume(id: string | undefined) {
  const [record, setRecord] = useState<ResumeRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const saveTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (!id) {
      setRecord(null)
      setLoading(false)
      return
    }
    setLoading(true)
    apiFetch<{ resume: ResumeRecord }>(`/resumes/${id}`)
      .then((result) => setRecord(result.resume))
      .catch(() => setRecord(null))
      .finally(() => setLoading(false))
  }, [id])

  const persist = useCallback((next: ResumeRecord) => {
    window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => {
      void apiFetch(`/resumes/${next.id}`, {
        method: 'PUT',
        body: JSON.stringify({ name: next.name, template: next.template, data: next.data }),
      })
    }, SAVE_DEBOUNCE_MS)
  }, [])

  const update = useCallback(
    (updater: (data: ResumeData) => ResumeData) => {
      setRecord((prev) => {
        if (!prev) return prev
        const next: ResumeRecord = { ...prev, data: updater(prev.data), updatedAt: new Date().toISOString() }
        persist(next)
        return next
      })
    },
    [persist],
  )

  const rename = useCallback(
    (name: string) => {
      setRecord((prev) => {
        if (!prev) return prev
        const next = { ...prev, name }
        persist(next)
        return next
      })
    },
    [persist],
  )

  return { record, loading, update, rename }
}
