# ResumeBlue

An AI-styled resume builder webapp, structured after newcv.io but restyled with a
light blue theme instead of green.

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4 (CSS-first theme in `src/index.css`, brand color = light blue)
- React Router for client-side routing
- Resume data persisted to `localStorage` (no backend yet)

## Pages

- `/` — marketing landing page (hero, feature highlights, templates teaser, CTA)
- `/pricing` — 5-tier pricing cards + feature comparison table + FAQ
- `/templates` — resume template gallery with category filters
- `/dashboard` — sidebar app shell, "choose your next move" cards, saved resumes
- `/builder` and `/builder/:id` — the resume editor: form on the left, live ATS-style
  preview on the right, autosaves to `localStorage`, and exports to PDF via the
  browser print dialog

## Development

```bash
npm install
npm run dev      # start dev server
npm run build    # type-check + production build
npm run lint     # oxlint
```
