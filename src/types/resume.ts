export interface ExperienceEntry {
  id: string
  company: string
  role: string
  location: string
  startDate: string
  endDate: string
  current: boolean
  bullets: string[]
}

export interface EducationEntry {
  id: string
  school: string
  degree: string
  field: string
  startDate: string
  endDate: string
}

export interface ResumeData {
  personal: {
    fullName: string
    title: string
    email: string
    phone: string
    location: string
    linkedin: string
    website: string
    summary: string
  }
  experience: ExperienceEntry[]
  education: EducationEntry[]
  skills: string[]
  certifications: string[]
}

export interface ResumeRecord {
  id: string
  name: string
  template: string
  updatedAt: string
  data: ResumeData
}

export function createBlankResumeData(): ResumeData {
  return {
    personal: {
      fullName: '',
      title: '',
      email: '',
      phone: '',
      location: '',
      linkedin: '',
      website: '',
      summary: '',
    },
    experience: [],
    education: [],
    skills: [],
    certifications: [],
  }
}
