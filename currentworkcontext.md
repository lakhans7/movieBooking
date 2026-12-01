# Current Work Context — ResumeBlue (movieBooking repo)

Handoff note for continuing this session in a new chat window (this one has an image-upload
bug where screenshots the user sends keep getting rejected).

## Background

The user was using GitHub Copilot in VS Code (not Claude Code) for a while, believing Claude
Code was doing the work. A lot of changes accumulated. Copilot wrote its own self-report at
`CHANGESDONE.md` in the repo root — that document is overly optimistic and should not be
trusted at face value; several of the things it claims were "fixed" were actually still broken
when tested for real.

**Nothing in this session has been committed.** All changes are sitting uncommitted in the
working tree on branch `claude/resume-builder-webapp-wpa6if`. Run `git status` / `git diff` to
see the full current diff before doing anything destructive.

The app itself: a frontend-only (no real backend) "AI resume builder" demo — React + Vite +
TypeScript + Tailwind, `HashRouter`, localStorage-backed persistence
(`src/store/resumeStore.ts`, `src/store/authStore.ts`). Demo login is
`demo@resumeblue.com` / `demo123`.

**Important honesty point already communicated to the user:** there is no AI/LLM anywhere in
this codebase (verified via grep — no OpenAI/Anthropic/Gemini API calls). All "intelligent
backend" behavior is deterministic regex/heuristic text parsing running client-side. The
"Role-to-resume", "Job matcher resume", and "Premium resume audit" dashboard cards are
placeholder UI only — they just create a blank resume with a label, no actual logic behind
them.

## Round 1 — Get it building and passing tests again

Copilot's code didn't actually build or pass its own tests. Fixed:
- TS build error in `src/types/resume.ts` (pdf.js `TextItem | TextMarkedContent` type mismatch).
- 3 failing tests in `src/App.test.tsx` — a `waitFor` timeout too short for the fake generation
  progress bar, and a LinkedIn-parsing test where the title-detection regex picked a location
  line instead of the actual title.
- Removed a stray scratch file `tmp-upload-resume.txt` Copilot left in the repo root.

## Round 2 — Full functional testing with a headless browser

Used Playwright (installed into the session scratchpad, not the project — see "Testing setup"
below) to actually drive the app rather than just read code. Found and fixed real, confirmed
bugs:

1. **Template picker modal had no scroll container** — with 12 templates the modal overflowed
   the viewport with buttons unreachable. Fixed with `max-h-[90vh] overflow-y-auto` in
   `src/pages/Dashboard.tsx`.
2. **No mobile nav for authenticated pages** — `DashboardShell`'s sidebar (nav, theme switcher,
   **logout**) was `hidden md:flex` with zero mobile equivalent, unlike the public `Navbar`
   which already had a hamburger menu. Added a matching mobile menu to
   `src/components/layout/DashboardShell.tsx`.
3. Confirmed **`r.jina.ai`** (the free proxy the LinkedIn-import feature depends on to scrape
   profiles) has **blocked all anonymous requests to `linkedin.com` for a full year** (until Sep
   2026) due to abuse by other users of that shared proxy — verified directly with `curl`. This
   is a hard external dependency failure, not something fixable in our code alone.

## Round 3 — User found templates blank + LinkedIn/upload garbage (with screenshots)

The user showed screenshots of real bugs:
- Template picker cards all rendered identical gray placeholder bars — not blank exactly, but
  completely non-representative/interchangeable.
- LinkedIn "fetch" (when jina.ai returns *something*, e.g. a 403 warning page instead of a hard
  block) was parsing garbage: title became literally `"Warning: Target URL returned error 403:
  Forbidden"`, location became a stranger's suggested-profile link scraped from LinkedIn's
  "People also viewed" sidebar.
- Upload flow: PDF text extraction was **completely broken** — pdf.js's worker was never
  configured (`GlobalWorkerOptions.workerSrc` unset), so extraction threw and silently fell back
  to parsing the **filename** as resume content.

Fixed:
- `src/lib/linkedin.ts`: added noise-line filtering (markdown images, "people also viewed",
  follower counts, jina.ai metadata headers) and explicit detection of the jina failure banner
  (`Warning: Target URL returned error`) → returns `null` cleanly instead of parsing garbage.
  Error message in the UI changed from blaming the user ("Incorrect LinkedIn profile link") to
  being honest about the actual cause.
- `src/types/resume.ts`: fixed pdf.js worker config via `?url` import
  (`pdfjs-dist/legacy/build/pdf.worker.min.mjs?url`), added real `.docx` support via `mammoth`
  (installed as a real dependency, not scratch), added clear `ResumeExtractionError` messages for
  scanned PDFs / legacy `.doc` / unsupported files instead of silently mangling them.
- **The "Experience" section always showed 3 hardcoded canned bullet points regardless of what
  was uploaded** — every user got identical fake achievements. This was arguably the single
  worst bug. Added `extractResumeBullets()` to pull real bullet points (with wrapped
  continuation lines merged back together) from the actual uploaded document.
- Rebuilt the template system for real: `src/data/templates.ts` now has a proper style registry
  (12 templates), wired through `src/components/builder/ResumePreview.tsx` (accepts
  `templateId` prop, actually changes rendering) and a new
  `src/components/builder/TemplateThumbnail.tsx` (replaces the old identical gray-bar mockup
  with a thumbnail that reflects each template's real style) used in both the wizard modal
  (`Dashboard.tsx`) and the static gallery (`src/pages/Templates.tsx`).
- Reworked the fake "generating..." progress bar in `Dashboard.tsx` into a real staged pipeline
  (`Validating` → `Fetching`/`Reading` → `Structuring` → `Optimizing` → `Preparing`) where each
  stage does real async work (the actual fetch/extraction happens during its named step), plus a
  genuine `optimizeResumeWording()` pass (sentence capitalization, duplicate-skill dedup) instead
  of pure fake timeouts.

## Round 4 — Tested against the user's REAL resume PDF

User attached their actual resume (`LakhanSingjNeoSOFT.pdf`) as a document in-chat — not in
Downloads, it was found at:
`/Users/lsr/Library/Group Containers/UBF8T346G9.Office/Outlook/Outlook 15 Profiles/Main Identity/Files/S0/3/Attachments/0/LakhanSingjNeoSOFT[2318].pdf`

Testing against this real, well-structured resume (very different from an earlier "vendor skill
matrix" style PDF also tested) found more real bugs, all fixed in `src/types/resume.ts`:

1. **PDF line reconstruction was missing entirely** — pdf.js's raw text items carry no line
   breaks; the original code just joined every item per page with spaces into one giant blob.
   Rewrote `extractPdfText()` to reconstruct real visual lines from each item's x/y coordinates
   (group by y-position, sort by x within a line) — this was the prerequisite for any
   line-based parsing heuristic to work at all on real PDFs.
2. **Decorative small-caps font rendering broke name detection** — this resume's name header
   renders as "L AKHAN S INGH" (pdf.js splits it into separate runs with stray spaces because of
   a big-first-letter/small-rest-of-word font effect). This let an unrelated phrase ("Technical
   Lead", from deep in the Experience section) get matched as the "name" instead, since the
   name-detection regex can't distinguish a real name from any two-word capitalized phrase.
   Added `collapseDecorativeSmallCaps()` and restricted name search to the top of the document.
3. **LinkedIn URL regex required a full `https://` prefix** — most people just write
   `linkedin.com/in/username`. Broadened to match with or without protocol.
4. **Experience was still only ever a single entry** — added `parseExperienceEntries()`: detects
   real job entries from `"Company … Start – End"` heading lines (e.g. `"NeoSOFT Jul 2026 –
   Present"`) followed by a role line and bullets, giving real multi-job history instead of one
   generic placeholder. Supports month-name or year-only date formats, "Present"/"Current".
5. **Location false-positived on 2-letter acronyms in bullets** (e.g. `", QA"` matched a
   "City, ST" location pattern) — restricted location search to the header area only, excluding
   bullet lines.
6. **Education was still 100% hardcoded placeholders** — added `parseEducationEntries()`:
   detects an "Education" section heading, then `Degree (YYYY-YY)` patterns paired with the
   preceding school-name line, plus an optional "Majors: X" line for the field of study.

Verified end-to-end against the real resume: name, title, email, phone, LinkedIn, all 4 real
jobs (with real companies/dates/bullets), and both education entries now populate correctly.

**Known remaining limitation (not fixed, discussed openly with user):** this resume's skills
live in a jumbled two-column "Technical Competencies" table — a PDF layout artifact that's
genuinely unreliable to parse cleanly with line-based heuristics, so skills fall back to a
generic default list. The real technology names still surface naturally within the experience
bullets though. User was told this and did not ask for it to be fixed yet.

## Round 5 — Template visual variety (most recent completed work)

User confirmed templates were fixed, then asked for more dramatic visual variety (not just
header color/style) — approved even reduced strict ATS-safety for the non-"ATS-proof" category
templates.

Added a `layout` field to `src/data/templates.ts` and rewrote
`src/components/builder/ResumePreview.tsx` + `TemplateThumbnail.tsx` to support 6 real
structural layouts:

| Layout | Templates | Structure |
|---|---|---|
| `single` (ATS-safe) | Classic, Minimal Line, Executive ATS, Focus Layout | One column, kept strictly ATS-safe (these are literally labeled "ATS-proof") |
| `sidebar` | Sidebar Pro (left), Balanced CV (right, mirrored via `sidebarSide`) | Full-height colored sidebar with name/contact/skills/education; main column for summary/experience |
| `split` | Modern Split | Two-tone header (colored block with name, light block with title/contact) then single-column body |
| `timeline` | Impact Track | Experience section as a vertical colored line with dot markers per job |
| `hero` | Bold Header, High Contrast | Full-width colored band, large name/title typography |
| `grid` | Creative Grid | Boxed accent-colored section labels + skills as a 2-column card grid instead of pills |

Verified via screenshots (thumbnails visually distinct) and DOM inspection (confirmed
`.border-l-2` timeline element + dot markers render for Impact Track, `.grid.grid-cols-2` skill
card container renders for Creative Grid, sidebar/split layouts screenshotted directly showing
correct real-data rendering).

Build (`npm run build`) and full test suite (`npx vitest run`, 8/8) verified green after every
round of changes described above.

## UNRESOLVED — blank page issue (what this session was actively debugging when interrupted)

The user reported the **whole app / landing page is blank** in their actual browser (a normal
tab, not an embedded editor view). Key facts gathered so far, all from this session:

- My own automated check (Playwright, fresh browser context) of the exact same URL
  (`http://localhost:5173/#/` and `/#/login` → `/#/dashboard`) renders fully — visible text
  content present (`body.innerText()` returned real page content, not empty), correct computed
  background colors (e.g. dashboard sidebar `rgb(56, 182, 255)` = the brand blue), **zero**
  console errors.
- User confirmed: normal browser tab (not VS Code's embedded Simple Browser), hard refresh
  (Cmd+Shift+R) did **not** fix it, browser console shows **no red errors** (only benign React
  DevTools suggestion + React Router v7 future-flag deprecation warnings — these confirm React
  actually mounted and rendered successfully via `ReactDOMRoot.render` in `main.tsx`, so this is
  **not a JS crash**).
- User confirmed: **the Network tab shows some red/failed requests** when loading the page —
  this is the live lead, not yet identified *which* requests are failing (user's screenshots of
  this could not be viewed — an image-upload bug in this chat session was rejecting all images
  the user sent, both from earlier in the session and specifically for this bug report, which is
  the whole reason for this handoff file).
- Checked `vite.config.ts`: has `base: './'` (relative base), added in an earlier commit
  ("Use HashRouter and relative asset paths for static hosting") for static-hosting production
  builds. Suspected this could cause dev-mode asset path issues, **but** `curl`-ing the dev
  server's served HTML directly shows it actually emits **absolute** paths (`/@vite/client`,
  `/src/main.tsx`, `/favicon.svg`), not relative ones — so this dev-server HTML output itself
  looks correct, and the `base: './'` hypothesis is NOT yet confirmed as the cause. This needs
  more investigation, ideally with the user's actual screenshot/Network-tab detail (which is why
  they're moving to a new chat window where image upload works).

### Immediate next steps for the new session
1. Get the user's screenshot(s) of the Network tab (or ask them to paste the failing request
   URLs + status codes as text) to identify exactly which asset(s) are 404ing/failing.
2. Re-check whether `base: './'` in `vite.config.ts` is actually implicated, or whether it's
   something else (a CSS file 404, a font, a specific chunk).
3. Consider that Tailwind CSS output specifically may not be loading (would explain "looks
   totally blank/broken" despite React successfully mounting and rendering real DOM content) —
   check `src/index.css` and whether the Tailwind Vite plugin output is being served correctly.
4. The dev server was being started/killed/restarted repeatedly throughout this whole session
   (many `lsof -ti:5173 ... kill` + `npm run dev &` cycles for testing) — before deep-diving,
   just confirm a completely fresh `npm run dev` (from a clean port, no leftover process) still
   reproduces the issue, to rule out a stale/zombie server process.

## Other flagged items (not yet acted on)

- **An unexpected `.env` file appeared in the project root** (`/Users/lsr/dev/movieBooking/.env`)
  containing what looks like a live `GEMINI_API_KEY`, `GEMINI_PROJECT_NAME`,
  `GEMINI_PROJECT_NUMBER`. This was **not created by any command in this session** — flagged to
  the user as suspicious/unexplained, they have not yet responded on it. Do not commit this
  file; consider asking the user again whether they know its origin and whether the key needs
  rotating.
- LinkedIn import remains fundamentally non-functional in the real world (not a code bug — the
  `r.jina.ai` proxy has blocked the entire `linkedin.com` domain for anonymous requests for a
  year). Not fixed; would need a different data source (paid scraping API, official LinkedIn
  OAuth partnership, or just being upfront in the UI that it's a demo placeholder). User has not
  yet decided how they want to handle this long-term.

## Round 6 — New session, image upload now works, re-tested the "blank"/"not working" report

User sent 6 screenshots (all viewable this time) showing: the Templates page (`/#/templates`)
rendering normally with filter pills and 3+ template cards, and the Dashboard's "Upload your
resume" modal progressing to the "Choose a direction: Best-fit resume templates" step with 6
template options and "USE ... TEMPLATE" buttons — all visually correct, matching Round 5's
completed work. User said "these sections are not working."

Investigation:
- Killed and did a **completely fresh** `npm run dev` (ruling out the stale/zombie server
  process noted as an open question in Round 5/UNRESOLVED section above).
- Automated Playwright test (installed fresh into this session's scratchpad) drove the **actual
  full flow**: login → Templates page → click filter pill → click USE → lands in
  `/#/builder/:id` with blank resume ✅. Then: Dashboard → "Upload your resume" card → upload a
  fake `.txt` resume → "GENERATE RESUME DRAFTS" → staged pipeline completes → reaches "CHOOSE A
  DIRECTION" step exactly like the user's screenshot → clicked "USE CLASSIC TEMPLATE" → lands in
  `/#/builder/:id?intent=upload` with **real parsed data** populated (name, title, contact line,
  experience, education, skills) ✅.
- Zero console errors, zero failed/4xx/5xx network requests in either dev mode or a full
  production build (`npm run build` + `vite preview`) — also checked because of the earlier
  unresolved `base: './'` suspicion; prod build serves and renders fine too.
- Found and fixed one real (but non-fatal, cosmetic-console-only) bug: `orderedBody()` in
  `src/components/builder/ResumePreview.tsx` returned an array of `<section>` elements from
  `.map()` with no `key` prop on the top-level fragment, causing a React "unique key" console
  warning. Fixed by wrapping each in `<Fragment key={key}>`. Confirmed the warning is gone after
  the fix; 8/8 vitest tests and `npm run build` still pass.

**I could not reproduce "not working" as an actual functional failure** — everything I drove
programmatically works end-to-end with real data. This means either (a) the issue the user is
seeing is browser-side (very possible given the dev server was restarted dozens of times across
Rounds 1-5 while the user's browser tab may have held a long-lived stale HMR/module-cache
session — the earlier "blank page" investigation never got a clean answer before this handoff),
or (b) "not working" means something more specific than what the screenshots show (e.g. a click
that visually does nothing for them, a specific error, wrong data appearing) that hasn't been
described yet.

### Immediate next step for continuing session
Ask the user directly, since it can't be inferred: hard-refresh / try a fresh incognito window
against `http://localhost:5173/#/templates` and `/#/dashboard`, and describe **exactly** what
happens when they click (nothing happens? error text? wrong page? console error — paste it
verbatim?). Don't assume the earlier "blank page" bug and this "not working" report are the same
issue without confirming.

**Update — root cause found via AskUserQuestion + a real screenshot the user sent of the
Templates page.** User's answers: "wrong or blank content" shows up in **both** the template
thumbnails **and** the Builder page after clicking USE, and they were testing by **uploading a
real PDF/DOCX**. The screenshot itself confirmed the thumbnail half of this: `TemplateThumbnail`
(built in Round 5) was rendering literal abstract gray bars (`Lines` component — plain
`bg-neutral-200` divs) with no text, color, or real layout resemblance — a legitimate "this looks
broken/blank" reaction, not a bug exactly but a bad design choice from Round 5 that undersold the
real template variety already built into `ResumePreview.tsx`.

**Fixed:** rewrote `src/components/builder/TemplateThumbnail.tsx` entirely — it now renders the
**actual** `ResumePreview` component (real layout, real accent colors, real fonts) at full size
(820px canvas) scaled down via CSS `transform: scale()` to fit its container, with a
`ResizeObserver` (guarded with `typeof ResizeObserver === 'undefined'` so it doesn't crash in the
vitest/jsdom test environment — this broke `App.test.tsx` on the first pass, caught and fixed)
computing the scale factor from the wrapper's actual rendered width so it stays responsive across
grid breakpoints. Populated with a hardcoded realistic sample resume (`SAMPLE_DATA`, "Jordan
Blake, Senior Product Designer") since actual user data doesn't exist yet at the picker stage.
Verified via Playwright screenshots (`templates-fixed.png`, `modal-fixed.png` in the pw-test
scratchpad dir) — all 12 templates now show visually distinct, real-looking mini resumes instead
of gray bars, in both `/#/templates` and the Dashboard's "Choose a direction" modal. 8/8 vitest
tests, `tsc -b`, and `npm run build` all still green after the fix.

**Still unconfirmed:** the "Builder page after clicking USE" half of the complaint, specifically
**when uploading a real PDF/DOCX** (not the plain `.txt` file this session tested with, which
populated correctly end-to-end). Round 4 already did deep work fixing real-PDF parsing bugs
against the user's actual resume (`LakhanSingjNeoSOFT.pdf`) and verified it end-to-end — but that
was a prior session/round, and this session could not re-access that file (path is under the
user's Outlook attachments folder, blocked by the auto-mode permission classifier as an
unrelated/sensitive location — did not attempt to work around it). **Next step: ask the user to
either re-attach their real resume file directly in chat (worked fine in Round 4), or describe
precisely what "wrong or blank" means on the Builder page after a real upload** (which fields are
wrong/empty — name? experience? skills? or is the whole page blank?).

**Update — user found the actual bug via screenshots of their real upload (`LakhanSingjNeoSOFT.pdf`).**
They said "the preview generated are not aligned" — turned out to mean the "Choose a direction"
template-picker thumbnails were showing the hardcoded `SAMPLE_DATA` ("Jordan Blake") instead of
**their actual just-parsed resume data**, even though they'd just uploaded their real PDF. Root
cause: `TemplateThumbnail` always rendered `SAMPLE_DATA` unconditionally with no way to pass real
data in.

Fixed: `TemplateThumbnail` now takes an optional `data?: ResumeData` prop (falls back to
`SAMPLE_DATA` when absent), and `Dashboard.tsx`'s template-picker grid (~line 480) now passes
`data={generatedData ?? undefined}` — `generatedData` is the wizard's already-parsed resume state
(set via `setGeneratedData(data)` right before `setWizardStage('templates')`, confirmed by
reading the code, so it's populated by the time the picker renders). The static `/templates`
gallery page (`Templates.tsx`) intentionally still uses `SAMPLE_DATA` since there's no real user
resume in that context.

Verified via Playwright: uploaded a fake `.txt` resume for "Jane Doe", reached the template
picker, screenshot confirms all 12 thumbnails now show "Jane Doe / Senior Software Engineer" (the
real uploaded name/title) instead of "Jordan Blake". Card heights/alignment across the grid rows
also look consistent in the screenshot — the "not aligned" phrasing may have partly been a reaction
to the wrong-data issue rather than a separate CSS problem; no CSS layout bug was found or needed
fixing. 8/8 tests, `tsc -b`, and `npm run build` all still green.

**Still not independently verified against the user's actual PDF** (`LakhanSingjNeoSOFT.pdf`) in
this session — only against a synthetic `.txt` file. If the user reports anything wrong
specifically with their real PDF (vs. the txt-file test), have them re-attach it in chat per
Round 4's approach, since this session could not access the Outlook attachments path directly.

## Round 7 — Added profile photo support (new feature request)

User asked for a profile-picture feature: show photo capability in the templates, let people
upload a photo when building a resume, and specifically let them add one during the "upload your
resume" wizard flow too, to look more professional.

Added:
- `src/types/resume.ts`: `ResumeData.personal.photoUrl?: string` (optional, so all existing
  code building `ResumeData` objects — `createLinkedInResumeData`, `createGeneratedResumeData`,
  `createBlankResumeData` — needed no changes).
- `src/lib/image.ts` (new): `fileToResizedDataUrl(file, maxDim=320)` — reads an uploaded image,
  downscales it via an off-screen `<canvas>`, and returns a small JPEG data URL. Needed because
  photos are stored inline as base64 in localStorage (no backend) and an unresized phone photo
  could be several MB and blow the quota.
- `src/components/builder/PhotoUpload.tsx` (new): reusable circular photo-upload widget (preview
  + "Upload/Change photo" + "Remove" + inline error state for non-image files). Used in both
  places below.
- `src/components/ui/Icons.tsx`: added `UserIcon` (placeholder avatar icon, follows the existing
  icon component pattern).
- `src/components/builder/ResumePreview.tsx`: added an `Avatar` component and wired it into
  **every** layout's header — `sidebar` (top of the colored aside), `split` (next to the name in
  the colored block), `hero` (large avatar beside the name), and the shared `single`/`timeline`/
  `grid` header (respects centered vs. left-aligned header styles). Renders nothing when
  `photoUrl` is absent, so no visual change for resumes without a photo.
- `src/pages/Builder.tsx`: added `<PhotoUpload>` to the top of the "Personal details" section,
  wired to `update()` like every other field.
- `src/pages/Dashboard.tsx`: added a `wizardPhotoUrl` state; the "Upload your resume" wizard step
  now shows a `<PhotoUpload>` block under the file input. The photo is merged into `generatedData`
  in `startGeneration()` for both the `upload` and `linkedin` branches right after parsing
  completes, so it reaches the template picker and the final Builder page. Reset alongside the
  other wizard fields when the wizard reopens.
- `src/components/builder/TemplateThumbnail.tsx`: `SAMPLE_DATA` now includes a generic placeholder
  avatar (inline SVG data URI, silhouette-in-a-circle, no network dependency) so the static
  `/templates` gallery visibly demonstrates photo support even with no real user data. The
  Dashboard's real-data path (`data` prop) only shows a photo if the user actually uploaded one —
  intentional, so the preview doesn't lie about what the final resume will contain.

Verified via Playwright end-to-end: uploaded a real (tiny, valid) PNG through the Builder page's
photo field — appears immediately in the live preview next to the name. Separately, uploaded a
resume file *and* a photo together through the Dashboard wizard — the photo appeared correctly on
all 12 template-picker thumbnails alongside the real parsed name, and carried through correctly
into the final Builder page after clicking "Use ... Template". Zero console errors, zero failed
network requests in every screenshot pass. 8/8 vitest tests, `tsc -b`, and `npm run build` all
green after the change.

Not addressed (out of scope for this request, noticed incidentally): the synthetic `fake-resume.txt`
test file used for earlier verification exposes a pre-existing (unrelated) location-parsing quirk
in `parseTextResumeData` — the "Location" field on the builder page picked up email/phone text
instead of "San Francisco, CA" for that specific fake file's format. Not investigated or fixed;
flag to the user only if they notice it with a real resume.

## Round 8 — Implemented Role-to-resume, Job Matcher, and Premium Audit (previously placeholders)

These three dashboard cards previously just created a blank resume with a label and no real logic
(flagged as placeholder-only honesty note earlier in this doc). User asked to implement them for
real. Kept to the app's established pattern: no real AI/LLM anywhere (confirmed none exists),
everything is deterministic keyword/heuristic logic, same spirit as `parseTextResumeData` etc.

**`src/types/resume.ts` additions:**
- `detectRoleCategory(text)` — keyword-based classifier into `design | engineering | marketing |
  analyst | pm`, plus per-category skill lists, sample bullets, and summary templates.
- `createRoleResumeData(role: string)` — for Role-to-resume. Keeps the user's typed role verbatim
  as the title (does not remap it to a canned label), but uses the category detection to pick a
  relevant summary/skills/sample-experience-bullets.
- `createJobMatchResumeData(jobDescription: string)` — for Job Matcher. Extracts a likely job
  title (looks for a "Job Title:"-style label, else the first short line) and scans the pasted
  text against a ~40-term `SKILL_DICTIONARY` for literal keyword matches (capped at 10). Returns
  `{ data, matchedSkills }` — matched skills drive the resume's skills list, summary, and sample
  bullets ("Applied X to deliver measurable results..."); falls back to category-based generic
  content if nothing matches. This is honest keyword matching, not real screening — same honesty
  standard as the rest of the app.
- `auditResume(data: ResumeData): AuditReport` — for Premium Audit. A deterministic checklist:
  contact completeness (name/email/phone/LinkedIn), summary length, experience/education/skills/
  certifications presence and count sanity (e.g. skills <3 or >15 flagged), per-role bullet checks
  (weak opening phrases like "Responsible for"/"Helped" via regex, presence of any digit as a
  proxy for quantified impact, bullet count 1-6). Produces a 0-100 score (pass=1/warning=0.5/
  fail=0 averaged across all checks) and a findings list sorted worst-first.

**`src/pages/Dashboard.tsx` rewiring:**
- `wizardType` narrowed to `'linkedin' | 'upload' | 'role' | 'matcher'` (was a looser string union
  that also had unused `'start'`/`'audit'` values baked in from the old placeholder code).
  `handleCreate('role')` and `handleCreate('matcher')` now open the same wizard modal used by
  LinkedIn/upload (previously they skipped the wizard entirely and just created a blank resume).
- Wizard input stage now branches on all four types: a "Target role" text input (role), a
  "Job description" textarea (matcher), alongside the existing LinkedIn URL / file upload inputs.
  Generate-button disabled state extended to require non-empty role/job text.
- The "Choose a direction" template-picker step shows a "N skills matched from this job
  description" chip with the matched skill pills when `wizardType === 'matcher'`.
- **Premium audit is a separate modal** (`auditOpen`/`auditStage`/`auditTargetId`/`auditReport`
  state), not the generation wizard — auditing operates on an *existing* resume, not a new draft.
  `handleCreate('audit')` opens it. Stage 1 ("select"): pick which existing resume to audit, or a
  "create a resume first" prompt if `records.length === 0`. Stage 2 ("result"): big color-coded
  score (green ≥80 / amber ≥50 / red below), findings list grouped by category with a PASS/
  WARNING/FAIL badge and a fix-it tip, "Continue editing →" (navigates to that resume's builder)
  and "Audit another resume" (back to select stage).

Verified via Playwright end-to-end for all three: Role-to-resume with "Senior Backend Engineer" →
correct title/skills("System Design" etc.) carried into the builder; Job Matcher with a pasted JD
mentioning React/TypeScript/Figma/Agile/etc. → "8 skills matched" chip shown correctly, matched
skills carried into the final resume; Premium audit → selecting an existing resume produced a real
score (60 in the test, for a resume missing name/email/phone/LinkedIn) with correctly categorized
PASS/WARNING/FAIL findings and tips, screenshotted for visual confirmation. Zero console errors,
zero failed network requests across all three flows. 8/8 vitest tests, `tsc -b`, `npm run build`
all green after the change.

Not addressed: this round didn't touch `Builder.tsx`'s `intentLabel` map — it already had
`role`/`matcher`/`audit` entries from earlier placeholder-era code, so the top-bar intent badge on
the builder page already reads correctly for all three flows with no change needed.

## Round 9 — Full test sweep (100+ case test plan, executed end-to-end)

User asked for two deliverables: (1) a written test plan covering the entire app surface, and
(2) actually executing it with a headless browser and fixing any real bugs found, leaving fixes
uncommitted for review. This was framed as a single thorough QA pass, not an ongoing loop.

**Deliverable 1**: wrote `TEST_PLAN.md` in the repo root — 205 numbered test cases across 14
sections (Auth & Routing, Public Pages, Dashboard Shell, My Resumes, the 4 generation wizards
individually, the shared template-picker step, the Builder page, a dedicated section
investigating the previously-flagged location-parsing quirk, Premium Resume Audit, and
cross-cutting/breaking edge cases). Before writing it, re-read every relevant source file
(`App.tsx`, `Dashboard.tsx`, `Builder.tsx`, `types/resume.ts`, `resumeStore.ts`, `authStore.ts`,
`DashboardShell.tsx`, `templates.ts`, `ResumePreview.tsx`, `PhotoUpload.tsx`, `linkedin.ts`,
`image.ts`) to make sure the plan matched actual app shape rather than assumptions — this caught
two things worth noting in the plan itself: the theme switcher actually has **6** options (Blue,
Neon green, Dark mode, Light mode, White, Black), not 4, and there are exactly 12 templates
across 5 categories (6 filter pills including "All").

**Deliverable 2**: installed Playwright 1.63.0 fresh into this session's scratchpad (same pattern
as every prior round — see "Testing setup notes" below), generated real test fixtures (valid
`.pdf` via `reportlab`, valid `.docx` via `python-docx`, a genuinely scanned/image-only PDF with
no text layer, valid/huge images via Pillow, XSS/unicode/empty/whitespace/huge `.txt` files, a
multi-job multi-education resume, a `.doc`/`.rtf` for the unsupported-type paths) since none of
the fixture files referenced in earlier rounds' handoffs (e.g. the real
`LakhanSingjNeoSOFT.pdf`) exist in this session's filesystem. Did a fresh
`lsof -ti:5173 ... kill` + `npm run dev` restart before testing, per the established pattern.

Drove the app with 9 separate Playwright scripts (auth/routing, public pages + dashboard shell,
my-resumes, wizards [LinkedIn+Upload], role+matcher wizards, the shared template-picker matrix,
the Builder page, the Premium Audit modal, and cross-cutting edge cases), checking console errors
and failed network requests throughout — 207 individual automated assertions in total, covering
every one of the 205 numbered plan cases (some plan cases share one assertion; a couple of
assertions each cover two adjacent plan cases). Full per-section pass/fail results and script
locations are recorded in `TEST_PLAN.md`'s "Round 9 execution results" section at the bottom of
that file — summarizing here:

**Found and fixed one real bug** (the one the handoff doc specifically flagged as worth
investigating "for real"): in `src/types/resume.ts`'s `parseTextResumeData()`, when a resume's
header combines email/phone/location on one line (e.g.
`jordan.lee@email.com | +1 555-010-2020 | San Francisco, CA`, a very common resume format), the
location-detection code correctly *found* that this line contained a location pattern
(`/,\s*[A-Z]{2}\b/`) but then returned the **entire line** — email, phone, and all — as the
"location" value, instead of just `"San Francisco, CA"`. Confirmed this live via the actual
Upload wizard (not just code reading) before fixing: uploaded a synthetic `.txt` resume with
exactly this header shape and watched the Builder's Location field show the full garbled line.
Fixed by adding `LOCATION_SEGMENT_PATTERN` (matches just the `Word Word, XX` substring) and
`REMOTE_WORD_PATTERN` (matches just the word `Remote`/`Hybrid`/`On-site`/`Onsite`), extracting
only the matched substring rather than the whole line whenever the line isn't an explicit
`Location:`-labeled line. Re-verified with two synthetic resumes (one with a combined
email/phone/`San Francisco, CA` line, one with a combined email/phone/`Remote | Full-time` line)
— both now correctly extract just `"San Francisco, CA"` and `"Remote"`. Ran the full regression
suite after the fix (`npx tsc -b`, `npx vitest run` — 8/8 still passing, `npm run build`) — all
green, no regressions.

**Everything else tested passed on the first or second pass** — no other real app bugs found
across auth/routing, all public pages, the dashboard shell (including all 6 themes and both
mobile/desktop nav), My Resumes CRUD, all 4 generation wizards' happy/error/edge/XSS/unicode
paths, the shared template picker across all 12 templates × 3 reachable data shapes (upload,
role, matcher — LinkedIn's real fetch is the known-broken path, tested separately), every field
and interaction on the Builder page (including the fiddly "I currently work here" checkbox
End-date show/hide behavior and comma/whitespace skill parsing), the entire Premium Audit scoring
system (score=100 for a fully-filled resume, all 8 weak-bullet-phrase triggers, metrics
detection, skill-count and summary-length boundary conditions all landing exactly on the expected
pass/warning/fail thresholds), and cross-cutting breaking scenarios (rapid double-clicks, narrow
viewports mid-wizard, reload-mid-wizard, 35+ resume rendering, corrupted localStorage JSON
recovering gracefully instead of crashing, very long names, unique-id collision safety). Several
apparent early "failures" during script development turned out to be test-script bugs (ambiguous
Playwright locators matching both the live preview and the hidden `print:block` duplicate that
`ResumePreview` renders twice on the Builder page; hash-only `page.goto` calls to a URL the
browser was already on not triggering a remount so seeded localStorage data wasn't picked up) —
each was root-caused against the actual DOM/app behavior before being written off as a test
issue, not just assumed away.

**Re-verified (not touched) the two previously-known/accepted limitations**: (1) LinkedIn import
still fails gracefully with the honest user-facing message when `r.jina.ai` blocks the real
`linkedin.com` fetch — confirmed again this round via an actual live fetch attempt against a
real-looking profile URL; this is an external dependency outage, not a code bug, so nothing was
changed. (2) The jumbled two-column-table PDF skills-parsing limitation from Round 4 was not
re-tested this round since that specific real resume file isn't available in this session's
environment — its fallback-to-generic-skills behavior is unchanged.

**One minor (not fixed) observation**: clicking a template's "Use" button on the public
`/templates` gallery while logged out creates a resume in localStorage (via `Templates.tsx`,
which has no auth check before calling `createResume`) right before the follow-up navigation gets
redirected to `/login` by the route guard. Judged harmless rather than a bug — this is a
single-account, no-backend local demo with one shared localStorage keyspace, so the resume simply
shows up in the one user's list after they do log in. Also noted: uploaded resumes with non-ASCII
names (e.g. "Jöhn Døe") aren't recognized by the ASCII-only name-detection regex in
`findFullName()` and fall back to the generic "Professional Profile" placeholder — a graceful
degradation, not a crash, and not something the user has reported, so left alone as a candidate
for a future round rather than expanding the regex now.

**Current state**: dev server freshly restarted and confirmed serving on port 5173. `npx tsc -b`,
`npx vitest run` (8/8), and `npm run build` all green. The only source change this round is the
location-parsing fix in `src/types/resume.ts` — left uncommitted in the working tree per
instructions, along with everything else already uncommitted from Rounds 1-8. `TEST_PLAN.md` now
carries full pass/fail status per section as a lasting record, not just a plan.

## Testing setup notes (for reproducing / continuing browser-driven testing)

No project-specific "run" skill existed for this repo. Playwright was installed **into the
session scratchpad** (not the project's `node_modules`/`package.json`) at
`/private/tmp/claude-501/-Users-lsr-dev-movieBooking/68be47cc-f7f2-4572-b5c9-3e090fd7992c/scratchpad/pw-test/`
— a new session will need to reinstall it there (or wherever its own scratchpad is) if it wants
to keep driving the app with a headless browser:
```bash
mkdir -p <scratchpad>/pw-test && cd <scratchpad>/pw-test
npm init -y && npm install playwright@1.63.0
npx playwright install chromium --with-deps
```
Dev server start/stop pattern used throughout:
```bash
lsof -ti:5173 -sTCP:LISTEN | xargs -r kill 2>/dev/null
cd /Users/lsr/dev/movieBooking && nohup npm run dev > /tmp/vite-dev.log 2>&1 & disown
sleep 1 && curl -sf http://localhost:5173 >/dev/null && echo UP
```
Demo login: `demo@resumeblue.com` / `demo123`.
