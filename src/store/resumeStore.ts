import { useCallback, useEffect, useState } from 'react'
import type { ResumeData, ResumeRecord } from '../types/resume'
import { createBlankResumeData } from '../types/resume'

const STORAGE_KEY = 'resumeblue:resumes'

function loadAll(): ResumeRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw) as ResumeRecord[]
  } catch {
    return []
  }
}

function saveAll(records: ResumeRecord[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
}

function makeId() {
  return Math.random().toString(36).slice(2, 10)
}

export function useResumeList() {
  const [records, setRecords] = useState<ResumeRecord[]>(() => loadAll())

  const refresh = useCallback(() => setRecords(loadAll()), [])

  const createResume = useCallback((name: string, template = 'classic') => {
    const record: ResumeRecord = {
      id: makeId(),
      name,
      template,
      updatedAt: new Date().toISOString(),
      data: createBlankResumeData(),
    }
    const next = [record, ...loadAll()]
    saveAll(next)
    setRecords(next)
    return record.id
  }, [])

  const deleteResume = useCallback((id: string) => {
    const next = loadAll().filter((r) => r.id !== id)
    saveAll(next)
    setRecords(next)
  }, [])

  return { records, refresh, createResume, deleteResume }
}

export function useResume(id: string | undefined) {
  const [record, setRecord] = useState<ResumeRecord | null>(() => {
    if (!id) return null
    return loadAll().find((r) => r.id === id) ?? null
  })

  useEffect(() => {
    if (!id) return
    setRecord(loadAll().find((r) => r.id === id) ?? null)
  }, [id])

  const update = useCallback(
    (updater: (data: ResumeData) => ResumeData) => {
      setRecord((prev) => {
        if (!prev) return prev
        const nextRecord: ResumeRecord = {
          ...prev,
          data: updater(prev.data),
          updatedAt: new Date().toISOString(),
        }
        const all = loadAll()
        const idx = all.findIndex((r) => r.id === nextRecord.id)
        if (idx >= 0) all[idx] = nextRecord
        else all.unshift(nextRecord)
        saveAll(all)
        return nextRecord
      })
    },
    [],
  )

  const rename = useCallback((name: string) => {
    setRecord((prev) => {
      if (!prev) return prev
      const nextRecord = { ...prev, name }
      const all = loadAll()
      const idx = all.findIndex((r) => r.id === nextRecord.id)
      if (idx >= 0) all[idx] = nextRecord
      saveAll(all)
      return nextRecord
    })
  }, [])

  return { record, update, rename }
}

export function makeEntryId() {
  return makeId()
}
