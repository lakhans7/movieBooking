# ResumeBlue — Gaps to Fix Before an Investor Demo

Written from a product-owner pass: every major flow was actually clicked through (Playwright-driven, not just code review), plus a code audit for hardcoded/fake business logic. Findings are grouped by how badly they'd hurt in front of an investor, most damaging first. Each item says what's wrong, why it matters, and where to look.

**Update — Round 2:** a real backend (Node/Express + SQLite) was built and wired up end-to-end: real signup/login, per-user resume storage, server-enforced plan gating, and a sandbox (no real payment) upgrade flow. Each item below is now marked ✅ Fixed, 🟡 Partially fixed, or ❌ Still open, with a short note on what changed. Verified live (not just by reading the diff) via Playwright: signup → blocked from AI on Free → upgrade → unblocked, mobile layout, and the five new legal/company pages.

**Update — Round 3 (resume regression testing):** re-ran three real resumes (a Naukri-style export, and two hand-typed real profiles) through the full upload → health check → AI auto-optimize → Builder pipeline against the new backend. Found and fixed one new bug along the way: after the Dashboard's auto-optimize step already applied an AI pass to the resume, the Builder page's "Check ATS Score" button stayed locked anyway, since Builder had no way to know AI had already run there — it required a second, redundant "Get AI suggestions" click inside Builder just to unlock it. Fixed by passing an `aiOptimized` flag through the navigation from Dashboard to Builder. Verified across all three resumes: health check, auto-optimize, real name/experience population, and "Check ATS Score" all now work correctly end-to-end with zero console errors.
- **Where:** `src/pages/Dashboard.tsx` (`useTemplate`), `src/pages/Builder.tsx` (`hasAppliedAiChange` initial state)

---

## 🔴 Critical — will actively embarrass you in a live demo

### 1. The entire pricing/payment model is fake — 🟡 Partially fixed
Choosing a plan now does something real: it calls a real API endpoint (`POST /api/billing/upgrade`) that immediately updates the account's plan and credits in the database — verified live (signed up free, got blocked from AI tools, clicked "Choose plan" on Basic, got a real "Plan active ✓" confirmation, saw the dashboard reflect it). **What's still missing:** no actual payment processor (Stripe or similar) is wired up — no card is charged. This is now honestly disclosed instead of silently faked: the Pricing page and Terms of Service both explicitly say plan changes are instant and free during "early access," with real billing coming once a payment processor is integrated.
- **Where:** `server/routes/billing.js`, `src/pages/Pricing.tsx`, `src/pages/Terms.tsx`
- **Still needed:** a Stripe (or similar) account and API keys — something only the product owner can create — then swap the sandbox `/api/billing/upgrade` handler for a real checkout + webhook flow.

### 2. No real user accounts — ✅ Fixed
Real signup (`/signup`) and login now hit a real backend: passwords are hashed with bcrypt, accounts are unique per email, and a JWT session is issued. Verified live: created a brand-new account end-to-end and it correctly started on the Free plan.
- **Where:** `server/routes/auth.js`, `src/pages/Signup.tsx`, `src/store/authStore.ts`

### 3. No backend at all — ✅ Fixed
Built a real Node/Express API server backed by SQLite (`server/data/resumeblue.db`), with users and resumes as real database tables. Resumes are now created/read/updated/deleted via real HTTP calls, not `localStorage`.
- **Where:** `server/` (new directory — `index.js`, `db.js`, `routes/`, `middleware/`)
- **Run it with:** `npm run server` (or `npm run dev:all` to run both the API and the Vite dev server together). Needs `GROQ_API_KEY` and `JWT_SECRET` in `.env` — see `.env.example`.

### 4. Paid-plan feature gating doesn't exist anywhere — ✅ Fixed
This is now real and server-enforced, not just a UI label:
- AI tools (Resume Assistant, Check ATS Score) require Starter plan or higher — a Free-plan account gets a real 403 with "AI tools require the Starter plan or higher," verified live.
- Premium Resume Audit checks and decrements a real credit balance server-side — a 0-credit account gets a real 402, verified live.
- Upload and LinkedIn-import monthly limits are tracked and enforced per account (see #12).
- The dashboard's "0 premium credits / Free plan" is no longer hardcoded — it reads the real, live value from the account.
- **Where:** `server/routes/ai.js`, `server/routes/billing.js`, `server/db.js` (`PLAN_CONFIG`)
- **Note:** a client-side check can always be bypassed by calling the API directly, so the important part is that the *server* enforces this, which it now does — the frontend check is just for UX.

### 5. The Groq AI API key is shipped inside the browser bundle — ✅ Fixed
All AI calls (`getAiResumeSuggestions`, `getAiAtsScore`) now go through the backend, which holds the real `GROQ_API_KEY` server-side only. Verified by grepping the production build output (`npm run build` → `dist/`) for the key and for any `VITE_GROQ` reference — neither appears anywhere in the shipped client code.
- **Where:** `server/routes/ai.js` (new), `src/lib/groq.ts` (rewritten as a thin client to the backend)

### 6. "Role-to-resume" produces a resume that visibly says "Your Name" and "Target Company" — 🟡 Partially fixed
Now that there are real accounts, Role-to-resume and Job Matcher both default the name/email to the signed-in user's real name/email instead of leaving them blank — verified the header no longer renders "Your Name" once real accounts are used. **Still open:** "Target Company" remains as a sample-experience placeholder, since this flow has no source document to pull a real employer from — it's an intentional "fill this in" placeholder now that the identity above it is real, not a fully separate bug.
- **Where:** `src/pages/Dashboard.tsx` (`withRealIdentity`)

### 7. Privacy Policy and Terms of Service links go to the homepage — ✅ Fixed
Both now have real, honest content at `/privacy` and `/terms` — including a direct, non-evasive statement that real billing isn't live yet (see #1).
- **Where:** `src/pages/Privacy.tsx`, `src/pages/Terms.tsx` (new)

### 8. LinkedIn import is fully non-functional in the real world — ❌ Still open
Unchanged this round — the underlying free scraping proxy (`r.jina.ai`) is still blocking all LinkedIn requests. This needs either a paid scraping API, an official LinkedIn OAuth partnership, or being upfront in the UI that it's a demo placeholder — none of which was in scope for a backend iteration.
- **Where:** `src/lib/linkedin.ts`

---

## 🟠 High priority — undermines credibility once someone looks closely

### 9. Builder page layout breaks on mobile — ✅ Fixed
Header now wraps responsively instead of overflowing. Verified via a real viewport check (390px width): `document.documentElement.scrollWidth` now equals `clientWidth` — no horizontal overflow.
- **Where:** `src/pages/Builder.tsx` header layout

### 10. Marketing feature names don't match the actual product — ✅ Fixed
Pricing copy's "Job Tailor" renamed to "Job Matcher" everywhere (plan cards, comparison table, FAQ) to match the app's actual feature name.
- **Where:** `src/data/pricing.ts`

### 11. The "Premium" Resume Audit is the least sophisticated feature, credit economics — 🟡 Partially fixed
The credit-gating is now real (see #4) rather than cosmetic, which resolves the most urgent part of this: a Basic-plan account genuinely can't run an audit without upgrading, matching what the pricing table always claimed. The underlying observation — that the audit itself is a deterministic checklist rather than an AI call — is unchanged and is a legitimate product/roadmap question, not a bug.
- **Where:** `server/routes/ai.js` (`/audit/consume`)

### 12. No usage limits are enforced anywhere — ✅ Fixed
Upload and LinkedIn-import counts are now tracked per account with a real monthly reset, and enforced server-side before either flow runs — verified the endpoints return a real 402 once a plan's monthly limit is hit.
- **Where:** `server/routes/billing.js` (`/usage/upload`, `/usage/linkedin-import`), `src/lib/billing.ts`

### 13. Resume/account data isn't scoped per user — ✅ Fixed
Resumes are now a real database table with a `user_id` foreign key, and every API route checks resume ownership before returning or modifying anything.
- **Where:** `server/routes/resumes.js`

---

## 🟡 Medium priority — real, but less immediately visible

### 14. AI features have real, visible intermittent failures with no resilience layer — ❌ Still open
Unchanged — no server-side retry/backoff was added this round. The failures are now at least isolated to the backend (easier to add retry logic there later) rather than scattered across client code.
- **Where:** `server/routes/ai.js`

### 15. "Settings" doesn't manage the account or subscription at all — 🟡 Partially fixed
The Pricing page is now a real, working plan-management surface (the Dashboard's "Manage Plan" button already linked here). **Still open:** there's no dedicated account page for changing email/password, and the sidebar's "Settings" is still only the theme switcher.
- **Where:** `src/components/layout/DashboardShell.tsx`, `src/pages/Pricing.tsx`

### 16. Footer "Blog," "Careers," and "Contact" links are also dead — ✅ Fixed
All three now have real (if intentionally brief/early-access-honest) pages instead of routing to `/`.
- **Where:** `src/pages/Blog.tsx`, `src/pages/Careers.tsx`, `src/pages/Contact.tsx` (new)

### 17. The Resume Health Check / auto-optimize flow only exists on one of five creation paths — ❌ Still open
Unchanged — still only triggers after a resume upload. Role-to-resume and Job Matcher now at least get a real name/email (#6) instead of a placeholder, which reduces how visible this gap is, but the full health-check/auto-optimize experience still doesn't run for those paths.
- **Where:** `src/pages/Dashboard.tsx` (`startGeneration`)

### 18. No password reset / account recovery flow — ❌ Still open
Now that real signup exists (#2), this is a real, non-theoretical gap: a user who forgets their password has no way to recover the account.
- **Where:** not implemented anywhere yet

---

## 🟢 Lower priority / polish

### 19. Production bundle is large with no code-splitting — ❌ Still open
Unchanged.

### 20. Automated test coverage hasn't kept up with new features — 🟡 Partially fixed
The existing 8 tests were updated to work against the new backend-calling architecture (a smarter fetch mock replaces the old blanket one) and all still pass. **Still open:** no new tests were added for the backend itself (auth, resumes, billing/gating routes) or for the frontend features from Round 1 (Health Check, ATS scoring, Projects section).
- **Where:** `src/App.test.tsx`; `server/` has zero test coverage

---

## What to do next

1. **Get a Stripe (or similar) account** and hand over the API keys — that's the one remaining piece of #1 that only the product owner can unblock, the same way the Groq key and this backend decision worked earlier. Once available, swap `server/routes/billing.js`'s sandbox upgrade for a real checkout + webhook.
2. **#8 LinkedIn import** — decide the real path forward (paid scraper, OAuth partnership, or honestly labeling it unavailable in the UI) since the current approach is confirmed permanently dead.
3. **#14, #17, #18** — resilience (AI retry), extending the health-check flow to all creation paths, and password reset are the next real product gaps once the above two are resolved.
4. **#19, #20** — bundle splitting and real test coverage for the new backend, whenever there's a natural pause before the next feature push.
