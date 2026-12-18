# STUDENTOS — Requirements Inventory

**ID convention:** `FR-*` functional · `NFR-*` nonfunctional · `UX-*` design/UX · `SEC-*` security · `AI-*` AI · `ACAD-*` academic math · `SEO-*` SEO · `A11Y-*` accessibility · `PERF-*` performance · `TEST-*` testing · `DEP-*` deployment  
**Priority:** `M` mandatory · `R` recommended · `O` optional · `U` unresolved (needs owner or missing source)

Source priority: (1) owner original requirements, (2) workspace docs, (3) master plan, (4) official research, (5) documented recommendations.

**Truncation note:** Chat master specification ended at §16 (AI recommendations). Requirements that would live in later sections are inferred only when restated in the audit instructions; otherwise marked `U` under **U-SPEC-TRUNC**.

---

## 1. Product / free access

| ID | Statement | Pri | Phase |
|----|-----------|-----|-------|
| FR-FREE-001 | Application is free; no paywalls, subscriptions, or payment processing | M | all |
| FR-UNIV-001 | University-agnostic via configurable settings; no required LMS integration | M | 5–7 |
| FR-AI-OFF-001 | Core academic features usable when AI provider unavailable | M | 6–12 |

---

## 2. Authentication and identity

| ID | Statement | Pri | Phase |
|----|-----------|-----|-------|
| FR-AUTH-001 | Student registration with email + password | M | 2 |
| FR-AUTH-002 | Login / logout | M | 2 |
| FR-AUTH-003 | Password recovery flow | M | 2 |
| FR-AUTH-004 | Secure password hashing (Argon2id or bcrypt) | M | 2 |
| FR-AUTH-005 | Session/token management with expiry and refresh | M | 2 |
| FR-AUTH-006 | Protected client routes + server authorization | M | 2 |
| FR-AUTH-007 | Stable unique user ID; all academic records scoped to owner | M | 2+ |
| FR-AUTH-008 | Profile management | M | 2 |
| FR-AUTH-009 | Account/security settings | M | 2 |
| FR-AUTH-010 | Email verification lifecycle (soft access + sensitive gates) | M | 2 |
| FR-AUTH-011 | Account deletion / data export | R | 14 |
| FR-AUTH-012 | EmailProvider abstraction; Resend in production; Console/Memory for local/test | M | 2 |
| FR-AUTH-013 | Verification tokens: hashed, expiry, single-use, resend limits | M | 2 |
| FR-AUTH-014 | Unverified users may use core academic CRUD/onboarding; banner prompts verify | M | 2 |
| FR-AUTH-015 | Verified email required for: AI generate/recommend, email change, account delete, data export | M | 2,10,12,14 |

FR-AUTH-010..015 per owner decisions D4 + D6.

---

## 3. Semesters and courses

| ID | Statement | Pri | Phase |
|----|-----------|-----|-------|
| FR-SEM-001 | Create/edit/list/archive semesters; start/end dates; active semester | M | 5 |
| FR-CRS-001 | Create/edit/view/archive/delete courses; code, name, credits | M | 5 |
| FR-CRS-002 | Assign courses to semesters | M | 5 |
| FR-CRS-003 | Course-specific grading config when required | M | 5–6 |
| FR-SEM-002 | Safe deletion / confirmation; preserve history where appropriate | M | 5 |

---

## 4. Grades, GPA, CGPA, simulation

| ID | Statement | Pri | Phase |
|----|-----------|-----|-------|
| ACAD-GPA-001 | Configurable grade labels, points, boundaries, pass rules | M | 6 |
| ACAD-GPA-002 | Semester GPA calculation (backend authoritative) | M | 6 |
| ACAD-GPA-003 | Cumulative CGPA calculation | M | 6 |
| ACAD-GPA-004 | What-if / grade simulation | M | 6 |
| ACAD-GPA-005 | Handle repeats, withdrawals, incompletes, zero credits, ÷0 | M | 6 |
| ACAD-GPA-006 | Documented rounding; shared pure functions + unit tests | M | 6 |
| ACAD-GPA-007 | AI must never compute authoritative GPA/CGPA | M | 6,12 |

---

## 5. Attendance and risk

| ID | Statement | Pri | Phase |
|----|-----------|-----|-------|
| ACAD-ATT-001 | Record attendance per course (attended/total or history) | M | 7 |
| ACAD-ATT-002 | Attendance % with zero-class handling | M | 7 |
| ACAD-ATT-003 | Configurable thresholds (not hard-coded 75%) | M | 7 |
| ACAD-ATT-004 | Risk alerts vs threshold | M | 7 |
| ACAD-ATT-005 | Bunk budget / recovery estimates with stated assumptions | M | 7 |
| ACAD-ATT-006 | Progress risk insights with next-step recommendations | M | 7 |
| ACAD-ATT-007 | Deterministic only; AI may narrate, not invent % | M | 7,12 |

---

## 6. Assignments, examinations, calendar

| ID | Statement | Pri | Phase |
|----|-----------|-----|-------|
| FR-ASN-001 | Assignment CRUD; course; due; effort; priority; status | M | 8 |
| FR-ASN-002 | Upcoming/overdue views; sort/filter | M | 8 |
| FR-EXM-001 | Examination CRUD; date/time; prep estimate; countdown | M | 8 |
| FR-CAL-001 | Academic calendar aggregating deadlines/exams | M | 8 |
| FR-TZ-001 | Consistent user timezone handling | M | 8 |
| FR-NTF-001 | Push/email reminders | O | — | 

FR-NTF-001 not required for v1 unless approved.

---

## 7. Dashboard and onboarding

| ID | Statement | Pri | Phase |
|----|-----------|-----|-------|
| FR-DASH-001 | Action-oriented dashboard (GPA, attendance, deadlines, plan, risks, recommendations) | M | 9 |
| FR-DASH-002 | Cards link to detail/actions | M | 9 |
| FR-DASH-003 | Empty states + first-semester onboarding | M | 9 |
| FR-DASH-004 | No fabricated user statistics; demo data labeled if used | M | 9 |
| FR-DASH-005 | Optional dashboard preferences without over-complexity | R | 9 |

---

## 8. Lecture notes, quizzes, topics (capability 3)

| ID | Statement | Pri | Phase |
|----|-----------|-----|-------|
| FR-NOTE-001 | Lecture notes CRUD | M | 10 |
| AI-QUIZ-001 | Generate practice Qs/explanations from notes via LLM | M | 10 |
| AI-QUIZ-002 | Structured output + server validation before persist | M | 10 |
| FR-QUIZ-001 | Take quiz UI; score attempts; history | M | 10 |
| FR-TOPIC-001 | Topic-level performance analytics | M | 10 |
| FR-TOPIC-002 | Targeted revision recommendations from weak topics | M | 10–11 |
| AI-QUIZ-003 | Graceful AI failure UX; notes remain usable | M | 10 |

---

## 9. Adaptive study planner (capability 2)

| ID | Statement | Pri | Phase |
|----|-----------|-----|-------|
| FR-PLAN-001 | Generate prioritized study sessions from exams, effort, time, quiz weakness | M | 11 |
| FR-PLAN-002 | Student can review/edit/reorder plan | M | 11 |
| FR-PLAN-003 | Persist plans/sessions; conflict handling documented | M | 11 |
| FR-PLAN-004 | Ranking algorithm unit-tested | M | 11 |
| FR-PLAN-005 | Planner works without AI (deterministic ranking) | M | 11 |

---

## 10. AI recommendations (capability 1)

| ID | Statement | Pri | Phase |
|----|-----------|-----|-------|
| AI-REC-001 | Recommendations from goals, GPA scenarios, attendance, deadlines, availability, quiz performance | M | 12 |
| AI-REC-002 | Provider configurable; Gemini preferred if available | M | 12 |
| AI-REC-003 | Only computed facts sent; no fabricated grades/attendance | M | 12 |
| AI-REC-004 | Rate limits, timeouts, outage fallback | M | 12 |
| AI-REC-005 | Prompt-injection hardening for user notes | M | 10,12 |
| AI-MAT-001 | AI-generated learning materials | M | 10 | 

AI-MAT-001 from original project description; delivered as quiz explanations + optional study summaries in Phase 10/12.

---

## 11. Public pages and SEO

| ID | Statement | Pri | Phase |
|----|-----------|-----|-------|
| FR-PUB-001 | Landing, features/how-it-works, privacy, terms, FAQ/help | M | 13 |
| FR-PUB-002 | Login, registration, password recovery pages | M | 2,13 |
| FR-PUB-003 | 404 and error pages | M | 13 |
| SEO-001 | Crawlable public content; titles/descriptions; canonical; OG | M | 13 |
| SEO-002 | robots.txt + sitemap; noindex private routes | M | 13 |
| SEO-003 | Documented public rendering goal + option comparison; mechanism chosen before Phase 13 (not locked in Phase 1) | M | 1,13 |
| SEO-004 | No ranking guarantees | M | 13 |

---

## 12. Theme, motion, design

| ID | Statement | Pri | Phase |
|----|-----------|-----|-------|
| UX-DS-001 | Distinctive STUDENTOS design system (tokens, type, components) | M | 3 |
| UX-THEME-001 | Light / dark / system modes | M | 3–4 |
| UX-THEME-002 | Theme Customizer page; palettes; live preview; reset; persist | M | 4 |
| UX-THEME-003 | FOUC prevention; no reload to apply theme | M | 3–4 |
| UX-THEME-004 | Contrast-safe palettes; reject unreadable customs | M | 4 |
| UX-MOTION-001 | Motion system; marketing scroll reveals; restrained app motion | M | 3,13 |
| UX-MOTION-002 | Respect prefers-reduced-motion | M | 3 |
| UX-LOAD-001 | Skeletons, empty, error, success, pending states | M | 3+ |
| UX-RESP-001 | Explicit mobile/tablet/desktop/wide behavior | M | 3+ |

---

## 13. Security and privacy

| ID | Statement | Pri | Phase |
|----|-----------|-----|-------|
| SEC-OWN-001 | Backend ownership checks on every academic resource (anti-IDOR) | M | 2+ |
| SEC-CORS-001 | Production CORS allowlist; credentials as needed | M | 1,15 |
| SEC-RL-001 | Rate limit auth and AI endpoints | M | 2,10,14 |
| SEC-HDR-001 | Security headers (Helmet) | M | 1,14 |
| SEC-VAL-001 | Zod validation; parameterized DB (Prisma) | M | 1+ |
| SEC-SEC-001 | No secrets in frontend bundles | M | all |
| SEC-PRIV-001 | Minimal PII; privacy policy content | M | 13 |
| SEC-LOG-001 | Safe errors; redact secrets in logs | M | 2,14 |

---

## 14. Performance, accessibility, testing, deployment

| ID | Statement | Pri | Phase |
|----|-----------|-----|-------|
| PERF-001 | Public CWV targets: LCP≤2.5s, INP≤200ms, CLS≤0.1 (p75) | M | 13–16 |
| PERF-002 | Code splitting, lazy routes, list pagination where needed | M | 1,9+ |
| A11Y-001 | Keyboard nav, labels, focus, status announcements | M | 3+ |
| A11Y-002 | WCAG 2.2 AA contrast targets for default themes | M | 3–4 |
| TEST-001 | Unit tests for academic + planner pure functions | M | 6,7,11 |
| TEST-002 | API integration tests for auth/ownership | M | 2+ |
| TEST-003 | E2E critical paths (Playwright) | M | 14–16 |
| DEP-001 | Vercel web + Render API + managed MySQL | M | 15 |
| DEP-002 | Env inventory; migrations; backups; rollback | M | 15 |
| DEP-003 | Postman collection for API | M | 15 |

---

## 15. Pages / routes (inventory)

Public: `/`, `/features`, `/how-it-works`, `/privacy`, `/terms`, `/help`, `/login`, `/register`, `/forgot-password`, `/reset-password`.  
App: `/app`, `/app/courses`, `/app/courses/:id`, `/app/semesters`, `/app/semesters/:id`, `/app/gpa`, `/app/simulator`, `/app/attendance`, `/app/assignments`, `/app/exams`, `/app/calendar`, `/app/planner`, `/app/planner/:sessionId`, `/app/notes`, `/app/notes/:id`, `/app/quizzes/generate`, `/app/quizzes/:id/take`, `/app/quizzes/:id/results`, `/app/quizzes/history`, `/app/topics`, `/app/risks`, `/app/recommendations`, `/app/theme`, `/app/profile`, `/app/settings`, `/app/security`, `*`.  

Full contracts: [API_SPECIFICATION.md](./API_SPECIFICATION.md), [SEO_AND_PUBLIC_PAGES.md](./SEO_AND_PUBLIC_PAGES.md).

---

## 16. Unresolved / inaccessible source

| ID | Gap | Action |
|----|-----|--------|
| U-SPEC-TRUNC | Master spec §§17+ not available in chat | Owner may paste; do not invent |
| U-SPEC-TRUNC | Master spec §§17+ not in chat | Do not invent; known reqs still planned |
| U-MYSQL | Managed MySQL vendor | D3 — Phase 15; compatibility in DEPLOYMENT |
| U-RENDER-MECH | Exact public HTML mechanism (A/B/C) | D5 — decide pre–Phase 13 |
| U-KHAN | Khan Academy homepage blocked (client challenge) | DESIGN_REFERENCES limitation |

---

## 17. Coverage check

- All four distinctive capabilities mapped (AI-REC, FR-PLAN, AI-QUIZ/FR-TOPIC, ACAD-ATT).
- No silent downgrade of M items.
- FR-NTF-001 optional.
- Traceability: [REQUIREMENTS_TRACEABILITY.md](./REQUIREMENTS_TRACEABILITY.md).
