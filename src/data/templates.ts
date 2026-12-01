export interface ResumeTemplate {
  id: string
  name: string
  category: 'ATS-proof' | 'Recruiter-proof' | 'Personal branding' | 'Bold branding' | 'Unique designs'
  accent: string
  /** Structural layout engine. Only 'single' is guaranteed ATS-safe (one column, no tables). */
  layout: 'single' | 'sidebar' | 'split' | 'timeline' | 'hero' | 'grid'
  sidebarSide?: 'left' | 'right'
  headerStyle: 'underline' | 'boxed' | 'centered' | 'banner' | 'minimal'
  font: 'sans' | 'serif'
  density: 'compact' | 'standard' | 'airy'
  order: 'standard' | 'skills-first'
  headingCase: 'upper' | 'title'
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
  {
    id: 'classic',
    name: 'Classic',
    category: 'ATS-proof',
    accent: '#0e97fb',
    layout: 'single',
    headerStyle: 'underline',
    font: 'sans',
    density: 'standard',
    order: 'standard',
    headingCase: 'upper',
  },
  {
    id: 'minimal',
    name: 'Minimal Line',
    category: 'ATS-proof',
    accent: '#3f3f46',
    layout: 'single',
    headerStyle: 'minimal',
    font: 'sans',
    density: 'airy',
    order: 'standard',
    headingCase: 'upper',
  },
  {
    id: 'executive',
    name: 'Executive ATS',
    category: 'ATS-proof',
    accent: '#0b3d91',
    layout: 'single',
    headerStyle: 'underline',
    font: 'serif',
    density: 'standard',
    order: 'standard',
    headingCase: 'title',
  },
  {
    id: 'focus',
    name: 'Focus Layout',
    category: 'ATS-proof',
    accent: '#0369a1',
    layout: 'single',
    headerStyle: 'minimal',
    font: 'sans',
    density: 'compact',
    order: 'skills-first',
    headingCase: 'upper',
  },
  {
    id: 'sidebar',
    name: 'Sidebar Pro',
    category: 'Recruiter-proof',
    accent: '#052a4a',
    layout: 'sidebar',
    sidebarSide: 'left',
    headerStyle: 'boxed',
    font: 'sans',
    density: 'standard',
    order: 'standard',
    headingCase: 'upper',
  },
  {
    id: 'balance',
    name: 'Balanced CV',
    category: 'Recruiter-proof',
    accent: '#164e63',
    layout: 'sidebar',
    sidebarSide: 'right',
    headerStyle: 'underline',
    font: 'sans',
    density: 'standard',
    order: 'skills-first',
    headingCase: 'title',
  },
  {
    id: 'clear',
    name: 'Clearline',
    category: 'Recruiter-proof',
    accent: '#0f766e',
    layout: 'single',
    headerStyle: 'minimal',
    font: 'sans',
    density: 'airy',
    order: 'standard',
    headingCase: 'title',
  },
  {
    id: 'modern',
    name: 'Modern Split',
    category: 'Personal branding',
    accent: '#38b6ff',
    layout: 'split',
    headerStyle: 'centered',
    font: 'sans',
    density: 'standard',
    order: 'standard',
    headingCase: 'upper',
  },
  {
    id: 'impact',
    name: 'Impact Track',
    category: 'Personal branding',
    accent: '#0891b2',
    layout: 'timeline',
    headerStyle: 'centered',
    font: 'sans',
    density: 'standard',
    order: 'skills-first',
    headingCase: 'title',
  },
  {
    id: 'bold',
    name: 'Bold Header',
    category: 'Bold branding',
    accent: '#0079d6',
    layout: 'hero',
    headerStyle: 'banner',
    font: 'sans',
    density: 'standard',
    order: 'standard',
    headingCase: 'upper',
  },
  {
    id: 'highcontrast',
    name: 'High Contrast',
    category: 'Bold branding',
    accent: '#111827',
    layout: 'hero',
    headerStyle: 'banner',
    font: 'sans',
    density: 'compact',
    order: 'standard',
    headingCase: 'upper',
  },
  {
    id: 'creative',
    name: 'Creative Grid',
    category: 'Unique designs',
    accent: '#7c3aed',
    layout: 'grid',
    headerStyle: 'boxed',
    font: 'sans',
    density: 'standard',
    order: 'skills-first',
    headingCase: 'title',
  },
]

export function getTemplate(id: string): ResumeTemplate {
  return resumeTemplates.find((t) => t.id === id) ?? resumeTemplates[0]
}
