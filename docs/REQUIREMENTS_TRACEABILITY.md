# STUDENTOS — Requirements Traceability Matrix

**Evidence column** = implementation proof (tests/commands). Empty until the phase runs.  
**Doc check** = confirmed present in planning docs (this audit). Documentation presence ≠ runtime verified.

| Req ID | Phase | Primary docs | Verification method | Doc check | Evidence |
|--------|-------|--------------|---------------------|-----------|----------|
| FR-FREE-001 | all | PROJECT_PLAN | Audit no payment code | Pass | |
| FR-UNIV-001 | 5–7 | ACADEMIC, DB | Config UI + API | Pass | |
| FR-AI-OFF-001 | 6–12 | AI_INTEGRATION | Kill key; core flows | Pass | |
| FR-AUTH-001..009 | 2 | AUTH, API | Integration + E2E | Pass | |
| FR-AUTH-010..015 | 2,10,12,14 | AUTH | Verify lifecycle + gates | Pass | |
| FR-AUTH-011 | 14 | AUTH | Delete/export tests | Pass | |
| FR-SEM-*, FR-CRS-* | 5 | DB, API | CRUD + ownership | Pass | |
| ACAD-GPA-* | 6 | ACADEMIC_CALCULATIONS | Unit + API | Pass | |
| ACAD-ATT-* | 7 | ACADEMIC_CALCULATIONS | Unit + API + UI | Pass | |
| FR-ASN-*, FR-EXM-*, FR-CAL-*, FR-TZ-001 | 8 | API, DB | Integration + E2E | Pass | |
| FR-NTF-001 | — | REQUIREMENTS | Out of v1 (O) | Pass | |
| FR-DASH-* | 9 | DESIGN | E2E empty→data | Pass | |
| FR-NOTE-*, AI-QUIZ-*, FR-QUIZ-*, FR-TOPIC-*, AI-MAT-001 | 10 | AI | Mock + E2E | Pass | |
| FR-PLAN-* | 11 | STUDY_PLANNER | Unit + E2E | Pass | |
| AI-REC-* | 12 | AI | Contract + outage UX | Pass | |
| FR-PUB-*, SEO-001..004 | 13 | SEO | curl no-JS + Lighthouse | Pass | |
| SEO-003 | 1,13 | SEO §1.2 | Mechanism decision pre-13 | Pass | |
| UX-DS-*, UX-THEME-*, UX-MOTION-*, UX-LOAD-*, UX-RESP-* | 3–4,13 | DESIGN/THEME/MOTION/A11Y | Visual + a11y | Pass | |
| SEC-* | 2,14,15 | AUTH | Security checklist | Pass | |
| PERF-* | 13–16 | PERFORMANCE | Lighthouse/web-vitals | Pass | |
| A11Y-* | 3–16 | A11Y | axe + keyboard | Pass | |
| TEST-* | continuous | TESTING | CI | Pass | |
| DEP-* | 15–16 | DEPLOYMENT | Live smoke | Pass | |
| U-SPEC-TRUNC | — | DECISIONS | Owner paste optional | Open | |
| U-MYSQL / U-RENDER-MECH | 15 / 13 | DECISIONS | Owner pick | Open | |
| U-KHAN | — | DESIGN_REFERENCES | Limitation recorded | Open | |

## Capability journeys (E2E planned)

| Capability | Journey | Persistence | API | Errors | Tests |
|------------|---------|-------------|-----|--------|-------|
| 1 Recommendations | Facts→generate→show | recommendation_logs | POST/GET recommendations | AI_UNAVAILABLE; unverified 403 | Mock + E2E |
| 2 Planner | Inputs→rank→edit | study_plans/sessions | generate/patch | empty capacity | Unit + E2E |
| 3 Lecture→Quiz | Note→quiz→attempt→topics | notes/quizzes/attempts/topics | generate/submit | AI_* ; unverified | Mock + E2E |
| 4 Attendance risk | Record→%→risk→bunk/recovery | attendance_* | PUT/insights | NO_CLASSES | Unit + UI |

## Coverage rules

- Every `M` requirement has phase + verification method + doc check Pass.
- Implementation Evidence filled only after phase execution.
- Optional only: FR-NTF-001.
