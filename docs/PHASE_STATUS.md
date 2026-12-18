# STUDENTOS — Phase Status (Authoritative)

| Phase | Title | Status | Owner approval | Evidence |
|-------|-------|--------|----------------|----------|
| 0 | Planning documentation | COMPLETE | Via Phase 1 path | `docs/*` |
| 1 | Monorepo scaffold (TS) | COMPLETE | `Phase 1 approved` | Prior evidence |
| 2 | Auth, email, ownership | COMPLETE | `Phase 2 approved` | Prior evidence |
| 3 | Design system shell | COMPLETE | `Phase 3 approved` | Prior evidence |
| 4 | Theme customizer | COMPLETE | `Phase 4 approved` | Prior evidence |
| 5 | Semesters & courses | COMPLETE | `Phase 5 approved` | Prior evidence |
| 6 | GPA & simulator | COMPLETE | `Phase 6 approved` | Prior evidence |
| 7 | Attendance & risk | COMPLETE | `Phase 7` | Prior evidence |
| 8 | Assignments/exams/calendar | COMPLETE | `Phase 8 approved` | Prior evidence |
| 9 | Dashboard & onboarding | COMPLETE | `Phase 9 approved` | Prior evidence |
| 10 | Notes & AI quizzes | COMPLETE | `Phase 10 approved` | Prior evidence |
| 11 | Study planner | COMPLETE | `Phase 11 approved` | Prior evidence |
| 12 | AI recommendations | COMPLETE | `Phase 12 approved` | Prior evidence |
| 13 | Public SEO pages | COMPLETE | `Phase 13 approved` | Prior evidence |
| 14 | Hardening & E2E | **COMPLETE** | `Phase 14 approved` | See below |
| 15 | Production deploy | NOT STARTED | Needs D3 MySQL | — |
| 16 | Final acceptance | NOT STARTED | — | — |

## Phase 14 evidence

**Commands:** `npm run lint` · `npm run typecheck` · `npm run test` (shared 48 · web 44 · api integration suites) · `npm run build` · `npm run security:check` · `npm run test:e2e` (Playwright smoke + axe + PWA) — see [`TESTING_STRATEGY.md`](./TESTING_STRATEGY.md).

**Delivered:**
- Account export `GET /api/v1/me/export` and soft-delete `DELETE /api/v1/me` (verified-email gated); Security UI at `/app/security`
- Rate-limit tune: register/login max 10; AI quiz generate + me export/delete limited
- Playwright smoke (`apps/e2e`): public + login axe; register → verify → semester → export
- `scripts/security-checklist.mjs` + CI security step; E2E job in `.github/workflows/ci.yml`
- Post-verify session refresh so JWT `emailVerified` matches DB (sensitive routes)

**Known limitations:**
- `ALLOW_TEST_HELPERS=1` exposes `/api/v1/test/last-verify-token` for E2E only — must stay off in production
- Live CORS probe skipped when API is down during `security:check` (static + optional live)

**Not started:** Phase 15+ (needs `Phase 15 approved` and D3 MySQL vendor).

## PWA enhancement track (Dec 2026)

Separate from product Phases 15–16. See [PWA.md](./PWA.md).

| PWA phase | Status |
|-----------|--------|
| 0 Audit | COMPLETE |
| 1 Foundation | COMPLETE |
| 2 Mobile shell | COMPLETE |
| 3 Notifications A/B | COMPLETE |
| 5 Status / network / battery / sync | COMPLETE |
| 6 Offline shell | COMPLETE |
| 7–8 UX / performance hardening | COMPLETE |
| 9 PWA tests | COMPLETE |
| 10 Docs / CI verify | COMPLETE |

## Rules

- Do not start a phase without explicit owner approval naming that phase.
