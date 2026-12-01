import { useLayoutEffect, useRef, useState } from 'react'
import type { ResumeTemplate } from '../../data/templates'
import type { ResumeData } from '../../types/resume'
import { ResumePreview } from './ResumePreview'

const SHEET_WIDTH = 820

const SAMPLE_AVATAR = `data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='32' fill='#CBD5E1'/><circle cx='32' cy='26' r='11' fill='#94A3B8'/><path d='M12 54c0-12 9-20 20-20s20 8 20 20' fill='#94A3B8'/></svg>",
)}`

const SAMPLE_DATA: ResumeData = {
  personal: {
    fullName: 'Jordan Blake',
    title: 'Senior Product Designer',
    email: 'jordan.blake@email.com',
    phone: '(555) 012-3456',
    location: 'Austin, TX',
    linkedin: 'linkedin.com/in/jordanblake',
    website: '',
    photoUrl: SAMPLE_AVATAR,
    summary:
      'Product designer with 8+ years crafting user-centered experiences for high-growth SaaS teams.',
  },
  experience: [
    {
      id: 'sample-exp-1',
      company: 'Northwind Labs',
      role: 'Senior Product Designer',
      location: 'Austin, TX',
      startDate: '2021',
      endDate: '',
      current: true,
      bullets: [
        'Led redesign of the core onboarding flow, lifting activation by 24%',
        'Built and maintained the design system used across 6 product teams',
        'Mentored 3 junior designers through quarterly design reviews',
      ],
    },
    {
      id: 'sample-exp-2',
      company: 'Beacon Software',
      role: 'Product Designer',
      location: 'Remote',
      startDate: '2018',
      endDate: '2021',
      current: false,
      bullets: [
        'Shipped 12+ major features from research through launch',
        'Reduced checkout support tickets by 30% through flow simplification',
      ],
    },
  ],
  education: [
    { id: 'sample-edu-1', school: 'University of Texas', degree: 'B.A.', field: 'Graphic Design', startDate: '2014', endDate: '2018' },
  ],
  projects: [
    {
      id: 'sample-proj-1',
      name: 'Design System Overhaul',
      bullets: ['Unified 200+ components into a single token-based library adopted company-wide'],
      tools: 'Figma, Storybook, React',
    },
  ],
  skills: ['Figma', 'Design Systems', 'User Research', 'Prototyping', 'HTML/CSS'],
  certifications: [],
}

export function TemplateThumbnail({ template, data }: { template: ResumeTemplate; data?: ResumeData }) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)

  useLayoutEffect(() => {
    const el = wrapperRef.current
    if (!el) return
    const update = () => setScale(el.clientWidth / SHEET_WIDTH)
    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={wrapperRef} className="h-full w-full overflow-hidden rounded-lg bg-white shadow-sm">
      <div
        style={{ width: SHEET_WIDTH, transform: `scale(${scale})`, transformOrigin: 'top left', visibility: scale ? 'visible' : 'hidden' }}
      >
        <ResumePreview data={data ?? SAMPLE_DATA} templateId={template.id} />
      </div>
    </div>
  )
}
