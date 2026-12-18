# STUDENTOS — Acceptance and Release Checklist

Executed in **Phase 16** (and partially verified earlier). All items mandatory unless waived in writing.

---

## 1. Product functionality

- [ ] Register, login, logout, refresh, password recovery work on production
- [ ] Ownership: user A cannot read/write user B resources
- [ ] Semesters/courses CRUD + active semester
- [ ] Grades → semester GPA + CGPA match unit-tested formulas
- [ ] What-if simulator agrees with backend
- [ ] Attendance %, risk, bunk/recovery with correct empty handling
- [ ] Assignments, exams, calendar timezone-correct
- [ ] Dashboard shows only real data; empty onboarding works
- [ ] Notes → quiz (or AI_UNAVAILABLE UX) → attempt → topic scores
- [ ] Planner generate + edit persists
- [ ] Recommendations from facts only (or unavailable UX)
- [ ] Theme modes + customizer persist; no FOUC
- [ ] Public pages + legal + 404
- [ ] No paywall code paths

---

## 2. Quality

- [ ] CI green on release commit
- [ ] Playwright critical path green against staging/prod
- [ ] axe: no critical violations on sampled pages
- [ ] Lighthouse/CWV public targets met or waived
- [ ] Security checklist in AUTH doc checked
- [ ] Secrets absent from web bundle and git history
- [ ] robots.txt disallows `/app/`
- [ ] Prerendered landing HTML contains primary copy without JS

---

## 3. Operations

- [ ] Env vars set per ENVIRONMENT_VARIABLES.md
- [ ] Migrations applied; backup exists
- [ ] CORS allowlist correct
- [ ] Postman collection published in repo
- [ ] Rollback procedure documented and understood

---

## 4. Documentation sync

- [ ] PHASE_STATUS Phase 16 evidence filled
- [ ] DECISIONS updated: D1/D4/D6 confirmed; D3/D5-mechanism finalized at Phases 15/13
- [ ] TRACEABILITY evidence column filled for M requirements

---

## Sign-off

| Role | Name | Date |
|------|------|------|
| Owner | | |
| Implementing agent | | |
