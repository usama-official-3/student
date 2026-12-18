# STUDENTOS — Project Plan

**Status:** Planning complete (documentation only)  
**Workspace verified:** `D:\studentos` — empty greenfield (no app source as of planning completion)  
**Related:** [REQUIREMENTS.md](./REQUIREMENTS.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md)

---

## 1. Product vision

STUDENTOS is a free, student-owned, university-agnostic academic management and adaptive learning platform. Students manually manage courses, semesters, grades, attendance, assignments, and examinations, then receive deterministic risk insights plus AI-assisted quizzes, study plans, and recommendations.

The product answers: *What should I study today? Am I at attendance risk? How does my GPA change if…? Which topics need revision?*

It must be a real full-stack application (auth, MySQL persistence, Express API, React UI, Gemini-backed AI with offline degradation)—not a static mockup or fake dashboard.

---

## 2. Goals

| Goal | Success signal |
|------|----------------|
| Academic OS | Students manage full semester lifecycle in one place |
| Actionable insights | Dashboard drives decisions, not vanity metrics |
| Deterministic truth | GPA/attendance/risk never invent numbers via LLM |
| AI-enhanced learning | Lecture→quiz→topic mastery→planner loop works |
| Free forever (v1) | No paywalls or monetization |
| Production quality | Secure, accessible, responsive, deployable, tested |
| University-agnostic | Configurable grade scales and attendance thresholds |

---

## 3. Non-goals (v1)

- Direct LMS/university system integration (Canvas/Moodle SSO, SIS sync)
- Instructor/admin multi-tenant campus LMS
- Mobile native apps (responsive web only)
- Guaranteed grade improvement marketing claims
- Monetization, ads, or paid tiers
- Social features (classmate sharing) unless later approved

---

## 4. Distinctive capabilities (mandatory)

1. **Integrated AI Academic Recommendations** — contextual suggestions from computed GPA scenarios, attendance, deadlines, goals, quiz performance.
2. **Adaptive Study Planning** — prioritize sessions from exams, effort, available time, weak topics; student-editable.
3. **Lecture-to-Quiz Learning Cycle** — notes → structured AI quiz → attempts → topic analytics → targeted revision.
4. **Attendance and Progress Risk Insights** — deterministic thresholds, bunk/recovery math, next-step guidance.

---

## 5. Constraints

- Stack: React, Node/Express, MySQL, Gemini (or pluggable LLM), GitHub, Vercel (web), Render (API), managed MySQL.
- **TypeScript** for web, api, and shared (D1 confirmed). Original JS wording superseded.
- Email: Resend in production via abstraction; Console/Memory for local/test (D4). Soft email verification (D6).
- Public pages need crawlable HTML; prerender **mechanism** chosen before Phase 13, not locked in Phase 1 (D5).
- MySQL vendor chosen at Phase 15 with documented compatibility (D3).
- Chat master specification truncated after Section 16 (U-SPEC-TRUNC); do not invent missing sections.
- Secrets never in frontend, Git, or docs examples.

---

## 6. Delivery strategy

1. **Documentation-first** (this stage) → owner approves Phase 1.
2. **Approval-gated phases** — implement one phase, verify, report, wait for next approval.
3. **Continuous testing** inside each implementation phase; final release gate is Phase 16.
4. **Core academic features ship without AI**; AI phases degrade gracefully.

See [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) for the full phase roadmap (Phases 0–16).

---

## 7. Success criteria (product-level)

- Authenticated student can complete: register → create semester/courses → log grades/attendance → simulate GPA → manage assignments/exams → generate quiz from notes → view topic performance → receive editable study plan → see recommendations.
- All calculations match [ACADEMIC_CALCULATIONS.md](./ACADEMIC_CALCULATIONS.md) unit tests.
- AI outage does not block non-AI flows.
- Public pages meet technical SEO controls in [SEO_AND_PUBLIC_PAGES.md](./SEO_AND_PUBLIC_PAGES.md).
- Release checklist in [ACCEPTANCE_AND_RELEASE_CHECKLIST.md](./ACCEPTANCE_AND_RELEASE_CHECKLIST.md) passes.
