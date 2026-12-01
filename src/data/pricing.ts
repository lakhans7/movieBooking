export interface PricingPlan {
  name: string
  price: string
  credits: string
  badge?: string
  toolkit: string
  features: string[]
}

export const pricingPlans: PricingPlan[] = [
  {
    name: 'Basic',
    price: '$2.95',
    credits: '0 premium credits',
    toolkit: 'Resume Builder · Advanced Editor · Unlimited editing',
    features: [
      'Professional resume builder + advanced editor',
      '3 ATS resume templates',
      '2 uploads + 2 LinkedIn imports / month',
    ],
  },
  {
    name: 'Starter',
    price: '$7.95',
    credits: '2 premium credits / month',
    badge: 'Most popular',
    toolkit: 'Job Matcher · Resume Generator · Resume Audit · Assistant',
    features: [
      '8 premium resume templates',
      '2 translations / month',
      '5 uploads + 5 LinkedIn imports / month',
    ],
  },
  {
    name: 'Pro',
    price: '$14.95',
    credits: '5 premium credits / month',
    badge: 'Best value',
    toolkit: 'Job Matcher · Resume Generator · Resume Audit · Assistant',
    features: [
      'Access to all premium resume templates',
      '5 translations / month',
      '5 smart-writing uses per field',
    ],
  },
  {
    name: 'Premium',
    price: '$24.95',
    credits: '10 premium credits / month',
    toolkit: 'Job Matcher · Resume Generator · Resume Audit · Assistant',
    features: [
      'Access to all premium resume templates',
      '10 translations / month',
      '10 smart-writing uses per field',
    ],
  },
  {
    name: 'Ultimate',
    price: '$37.95',
    credits: '15 premium credits / month',
    toolkit: 'Job Matcher · Resume Generator · Resume Audit · Assistant',
    features: [
      'Access to all premium resume templates',
      '15 translations / month',
      '10 smart-writing uses per field',
    ],
  },
]

export const comparisonRows: { label: string; values: (string | boolean)[] }[] = [
  { label: 'Premium credits / month', values: ['0', '2', '5', '10', '15'] },
  { label: 'Resume templates', values: ['3 ATS', '8 premium', 'All premium', 'All premium', 'All premium'] },
  { label: 'Resume Job Matcher', values: [false, true, true, true, true] },
  { label: 'Smart Resume Generator', values: [false, true, true, true, true] },
  { label: 'Complete Resume Audit', values: [false, true, true, true, true] },
  { label: 'Resume Assistant', values: [false, true, true, true, true] },
  { label: 'Resume upload / month', values: ['2', '5', '5', '10', '15'] },
  { label: 'LinkedIn import / month', values: ['2', '5', '5', '10', '15'] },
  { label: 'Resume translation / month', values: ['0', '2', '5', '10', '15'] },
  { label: 'Smart-writing uses / field', values: ['0', '2', '5', '10', '10'] },
  { label: 'Unlimited PDF downloads', values: [true, true, true, true, true] },
  { label: 'Cancel anytime in your account settings', values: [true, true, true, true, true] },
]

export const faqs: { q: string; a: string }[] = [
  {
    q: 'What does a ResumeBlue subscription include',
    a: 'Every ResumeBlue plan unlocks the resume builder and editor with plan-specific limits for templates, uploads, LinkedIn imports, translations, writing suggestions, and Premium Credits for AI tools.',
  },
  {
    q: 'Can I download unlimited resumes with ResumeBlue',
    a: 'Yes, every paid plan includes unlimited PDF downloads for the resumes you create.',
  },
  {
    q: 'What resume templates are included',
    a: 'The Basic plan includes 3 ATS-friendly templates. Starter unlocks 8 premium templates, and Pro, Premium and Ultimate unlock our full template library.',
  },
  {
    q: 'How do Premium Credits work',
    a: 'Premium Credits are used for AI-powered tools like Resume Generator, Resume Audit, and Job Matcher. Each plan renews a set number of credits every month.',
  },
  {
    q: 'Is ResumeBlue suitable for ATS resumes',
    a: 'Yes, every template is built and tested to pass Applicant Tracking Systems while staying recruiter-friendly.',
  },
  {
    q: 'How much does ResumeBlue cost',
    a: 'Plans start from $2.95/month for Basic and go up to $37.95/month for Ultimate, depending on the tools and credits you need.',
  },
  {
    q: 'Can unpaid users use ResumeBlue',
    a: 'Free users can start a resume from scratch and use core editing tools with limited templates and uploads.',
  },
  {
    q: 'Does the ResumeBlue subscription renew automatically',
    a: "ResumeBlue is in early access — plan changes take effect instantly, but real recurring billing isn't live yet. See our Terms of Service for the current status.",
  },
  {
    q: 'Can I cancel my ResumeBlue subscription',
    a: 'You can switch plans any time from the Pricing page. No card is charged during early access, so there is nothing to cancel yet.',
  },
  {
    q: 'Are there hidden fees when using ResumeBlue',
    a: 'No. During early access, choosing a plan changes your account features immediately with no charge at all.',
  },
  {
    q: 'Can I create multiple resumes with ResumeBlue',
    a: 'Yes, you can create and manage multiple resumes from your dashboard, each tailored to a different role.',
  },
  {
    q: 'Can I edit my resume after subscribing to ResumeBlue',
    a: 'Yes, all plans include unlimited editing so you can keep your resume up to date.',
  },
  {
    q: 'What file formats can I download from ResumeBlue',
    a: 'You can export your resume as a polished, ATS-ready PDF file.',
  },
  {
    q: 'Is ResumeBlue good for students or entry-level roles',
    a: 'Yes, our guided templates and prompts work well for students, career switchers, and entry-level applicants.',
  },
  {
    q: 'Is ResumeBlue safe to use',
    a: 'Yes, your resume data is stored securely and is never shared without your permission.',
  },
  {
    q: 'Why choose ResumeBlue instead of other resume builders',
    a: 'ResumeBlue combines ATS-proof templates, recruiter-reviewed structure, and AI tools like Job Matcher and Resume Audit in one guided workflow.',
  },
]
