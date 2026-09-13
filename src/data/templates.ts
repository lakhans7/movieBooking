export interface ResumeTemplate {
  id: string
  name: string
  category: 'ATS-proof' | 'Recruiter-proof' | 'Personal branding' | 'Bold branding' | 'Unique designs'
  accent: string
}

export const templateCategories = [
  'All',
  'ATS-proof',
  'Recruiter-proof',
  'Personal branding',
  'Bold branding',
  'Unique designs',
] as const

export const resumeTemplates: ResumeTemplate[] = [
  { id: 'classic', name: 'Classic', category: 'ATS-proof', accent: '#0e97fb' },
  { id: 'sidebar', name: 'Sidebar Pro', category: 'Recruiter-proof', accent: '#052a4a' },
  { id: 'modern', name: 'Modern Split', category: 'Personal branding', accent: '#38b6ff' },
  { id: 'bold', name: 'Bold Header', category: 'Bold branding', accent: '#0079d6' },
  { id: 'minimal', name: 'Minimal Line', category: 'ATS-proof', accent: '#00518d' },
  { id: 'creative', name: 'Creative Grid', category: 'Unique designs', accent: '#7cd2ff' },
]
