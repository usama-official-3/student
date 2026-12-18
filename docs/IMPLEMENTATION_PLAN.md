# STUDENTOS — Implementation Plan (Approval-Gated)

**Language:** TypeScript (D1) throughout.  
**Workflow:** Approve phase N → implement only N → verify → report → request N+1 → **STOP**.  
Approval of one phase ≠ approval of remaining phases.

**Phase 0** = documentation (complete pending owner acceptance).  
**Next implementation phase:** Phase 1 — requires explicit `Phase 1 approved`.

**Documentation verification ≠ implementation verification.** Passing a Markdown audit does not mean code exists or works.

---

## Phase 0 — Planning documentation

| Field | Content |
|-------|---------|
| Objective | Complete consistent docs; no app source |
| Includes | Full `docs/` set + audits |
| Excludes | Scaffold, deps, DB, feature code |
| Acceptance | Docs cover known requirements; decisions recorded; no apps/ |
| Status | **COMPLETE** |

---

## Phase 1 — Monorepo scaffold and tooling

| Field | Content |
|-------|---------|
| Objective | TypeScript monorepo boots: web + api + shared; health; CI |
| Depends | D1 confirmed |
| **Includes** | npm workspaces; `apps/web` Vite+React+TS; `apps/api` Express+TS; `packages/shared` TS+Zod sample; Prisma schema stub + migrate story for **standard MySQL**; ESLint/Prettier; `.env.example`; `GET /api/v1/health` + `/ready`; Helmet; CORS from env; GitHub Actions lint/typecheck/test/build; README |
| **Public routing** | May add placeholder public route components and meta helper **without** committing final SSG/prerender mechanism (D5) |
| **Excludes** | Auth, Resend, academic features, locked prerender plugin as permanent architecture, production DB vendor choice |
| DB | No production DB; local optional; schema stub only |
| APIs | Health/ready only |
| UI | Minimal shell or Vite default replaced with branded empty layout OK |
| Security | No secrets in repo; env examples placeholders only |
| Tests | Health 200; typecheck; unit smoke in shared |
| Verify cmds | `npm install` · `npm run lint` · `npm run typecheck` · `npm run test` · `npm run build` · curl health |
| Docs updates | PHASE_STATUS; fix README |
| DoD | Above green; report; **STOP** — do not start Phase 2 |
| Risks | Over-scoping prerender — **forbidden** |
| Status | **COMPLETE** — see PHASE_STATUS evidence |

---

## Phase 2 — Authentication, email, ownership

| Field | Content |
|-------|---------|
| Objective | Full auth lifecycle + soft email verification + ownership middleware |
| Depends | Phase 1; D4/D6 |
| Includes | users, settings, refresh_tokens, password_reset_tokens, email_verification_tokens; Argon2id; JWT+cookie rotation+revocation; CSRF on refresh/logout; rate limits; `EmailProvider` (Console default, Resend when configured, Memory in tests); register sends verify; resend; verify endpoint; soft banner; `requireEmailVerified` for sensitive routes (stub list even if AI not built yet); React login/register/forgot/reset; route guards; `/auth/me` with `emailVerified` |
| Excludes | Academic CRUD; live Resend required in CI (ConsoleProvider sufficient) |
| Tests | Integration: register/login/refresh reuse fail/logout; verify single-use; unverified allowed on a placeholder protected route; verified required middleware unit; E2E auth happy path |
| Security | Secret grep; cookie flags checklist |
| DoD | Report + STOP |
| Status | **COMPLETE** — see PHASE_STATUS |

---

## Phase 3 — Design system shell and states

| Field | Content |
|-------|---------|
| Objective | Tokens, typography, app+marketing shells, skeletons, empty/error/success primitives, motion rules, light/dark/system, FOUC boot |
| Depends | Phase 1–2 |
| Includes | shadcn-style owned primitives; sidebar + mobile nav; reduced-motion; loading state kit |
| Excludes | Full Theme Customizer page (Phase 4); real academic widgets |
| Tests | Component a11y smoke; keyboard nav shell |
| DoD | STOP |
| Status | **COMPLETE** — see PHASE_STATUS evidence |

---

## Phase 4 — Theme customizer

| Field | Content |
|-------|---------|
| Objective | Palettes, custom tokens, live preview, contrast validation, persist DB+localStorage |
| Routes | `/app/theme` |
| Tests | Contrast util units; persistence E2E |
| DoD | STOP |
| Status | **COMPLETE** — see PHASE_STATUS evidence |

---

## Phase 5 — Semesters and courses

| Field | Content |
|-------|---------|
| Objective | CRUD, active semester, archive/safe delete, validations |
| DB/API | semesters, courses; ownership 404 |
| UI | Lists, detail, confirm dialogs |
| Tests | Integration ownership + validation |
| DoD | STOP |
| Status | **COMPLETE** — see PHASE_STATUS evidence |

---

## Phase 6 — Grades, GPA/CGPA, simulator

| Field | Content |
|-------|---------|
| Objective | Assessments + configurable scale + what-if; **deterministic shared calc + unit tests** |
| Excludes | AI |
| Tests | Edge cases: zero credits, excludes, repeats, ÷0, rounding |
| DoD | STOP |
| Status | **COMPLETE** — see PHASE_STATUS evidence |

---

## Phase 7 — Attendance and risk (Capability 4)

| Field | Content |
|-------|---------|
| Objective | Records, %, threshold, bunk/recovery, risk UI, next steps |
| Tests | Unit formulas + API + UI |
| DoD | STOP |
| Status | **COMPLETE** — see PHASE_STATUS evidence |

---

## Phase 8 — Assignments, exams, calendar

| Field | Content |
|-------|---------|
| Objective | CRUD, filters, countdowns, calendar/agenda, timezone |
| Tests | Integration + date edge cases |
| Status | **COMPLETE** — see PHASE_STATUS evidence |
| DoD | STOP |

---

## Phase 9 — Dashboard and onboarding

| Field | Content |
|-------|---------|
| Objective | Action dashboard from **real** aggregates; empty-state wizard; no fake stats |
| Depends | Phases 5–8 data |
| Tests | E2E empty→create semester→dashboard updates |
| Status | **COMPLETE** — see PHASE_STATUS evidence |
| DoD | STOP |

---

## Phase 10 — Notes and AI quiz cycle (Capability 3)

| Field | Content |
|-------|---------|
| Objective | Notes CRUD; generate quiz (verified email); take; score; history; topic scores; AI failure UX |
| Depends | Phase 2 verification gate; MockProvider in CI |
| Tests | Mock AI; ownership; unverified → 403 on generate |
| Status | **COMPLETE** — see PHASE_STATUS evidence |
| DoD | STOP |

---

## Phase 11 — Adaptive study planner (Capability 2)

| Field | Content |
|-------|---------|
| Objective | `planner_v1` generate/edit/persist; works without AI |
| Tests | Ranking/packing units; E2E edit persist |
| Status | **COMPLETE** — see PHASE_STATUS evidence |
| DoD | STOP |

---

## Phase 12 — AI recommendations (Capability 1)

| Field | Content |
|-------|---------|
| Objective | Facts→structured recs; verified email; rate limits; outage UX |
| Tests | Mock provider; no fabricated GPA in UI truth |
| Status | **COMPLETE** — see PHASE_STATUS evidence |
| DoD | STOP |

---

## Phase 13 — Public pages, SEO, marketing motion

| Field | Content |
|-------|---------|
| Objective | Full public/legal content; **implement chosen D5 option**; robots/sitemap/meta; scroll motion |
| Depends | Explicit D5 mechanism pick recorded in DECISIONS |
| Verify | `curl` HTML contains copy without JS; Lighthouse/CWV |
| Status | **COMPLETE** — D5 Option B; see PHASE_STATUS evidence |
| DoD | STOP |

---

## Phase 14 — Hardening, broad E2E, a11y, security

| Field | Content |
|-------|---------|
| Objective | Expand Playwright; axe; security checklist; account delete/export; rate-limit tune |
| Note | Continuous tests already ran earlier — this expands coverage |
| DoD | STOP |

---

## Phase 15 — Production deployment

| Field | Content |
|-------|---------|
| Objective | Vercel + Render + **chosen MySQL (D3)**; env; migrations; Resend prod; Postman; smoke |
| Depends | D3 vendor decision |
| DoD | STOP |

---

## Phase 16 — Final acceptance and release

| Field | Content |
|-------|---------|
| Objective | Execute ACCEPTANCE_AND_RELEASE_CHECKLIST; regression; a11y; security; performance; document evidence |
| DoD | Release-ready report; STOP |

---

## Continuous testing (every implementation phase)

Each Phase 1–15 must run applicable: lint, typecheck, unit/integration for touched code, build. Failures fixed in-phase or escalated. Evidence → PHASE_STATUS.

---

## Capability → phases

| Capability | Phases |
|------------|--------|
| 1 AI Recommendations | 12 (+2 verify gate) |
| 2 Adaptive Planner | 11 |
| 3 Lecture→Quiz | 10 |
| 4 Attendance/Risk | 7 |
