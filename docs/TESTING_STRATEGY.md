# STUDENTOS — Testing Strategy

**Principle:** Continuous testing inside each phase; Phase 16 is the release gate, not the first test run.  
**Rubric note:** Software testing evidence lives in this repo (test files + CI + this document). Instructors can verify on GitHub.

---

## 1. Layers

| Layer | Tool | Location | What it proves |
|-------|------|----------|----------------|
| Unit | Vitest | `packages/shared`, `apps/web`, `apps/api` | GPA, attendance, planner, schemas, theme, PWA helpers |
| API integration | Vitest + Supertest | `apps/api/src/*.integration.test.ts` | Auth, ownership, CRUD, GPA/attendance APIs, AI mock, push |
| Web isolation / a11y smoke | Vitest (source contracts) | `apps/web/src/**/*.test.ts` | Marketing CSS isolation, shell a11y labels, landing contracts |
| E2E | Playwright | `apps/e2e/tests/` | Register → verify → semester → export; PWA manifest/SW |
| Accessibility | axe-core via Playwright | `apps/e2e/tests/smoke.spec.ts` | No critical/serious violations on landing + login |
| Security | Scripted checklist | `scripts/security-checklist.mjs` | Secret grep / hygiene gates in CI |
| PWA verify | Node script | `apps/web/scripts/verify-pwa.mjs` | Manifest, icons, SW artifacts after build |

---

## 2. How to run (local)

```bash
# Unit + API integration (all workspaces)
npm run test

# Per package
npm run test -w @studentos/shared
npm run test -w @studentos/api
npm run test -w @studentos/web

# E2E (starts web+api per Playwright config; needs Chromium once)
npx playwright install chromium
npm run test:e2e

# Security + PWA artifact checks
npm run security:check
npm run verify:pwa -w @studentos/web
```

---

## 3. CI (GitHub Actions)

Workflow: [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)

| Job | Runs on | Steps |
|-----|---------|-------|
| `build` | every push/PR | lint → typecheck → **test** → build → verify PWA → security checklist |
| `e2e` | every push/PR (after `build`) | Playwright Chromium → smoke + axe + PWA checks |

Failing tests block merge. This is the primary GitHub evidence for the Software Testing rubric item.

---

## 4. Test inventory (maintain when adding suites)

### Shared (`packages/shared`) — academic truth

- `gpa/gpa.test.ts` — semester GPA / CGPA edge cases  
- `attendance/attendance.test.ts` — thresholds, bunk budget  
- `planner/planner.test.ts` — ranking / packing  
- `calendar/countdown.test.ts` — countdown helpers  
- `ai/*.test.ts` — quiz / recommendation Zod schemas + facts  
- `contrast.test.ts`, `dashboardPrefs.test.ts`, `health.test.ts`

### API (`apps/api`)

- `app.test.ts` — health/ready smoke  
- `auth.integration.test.ts` — register, login, refresh, verify  
- `academic.integration.test.ts`, `gpa.integration.test.ts`, `attendance.integration.test.ts`  
- `dashboard.integration.test.ts`, `calendar.integration.test.ts`, `notes.integration.test.ts`  
- `boards.integration.test.ts`, `planner.integration.test.ts`, `recommendations.integration.test.ts`  
- `me.integration.test.ts`, `theme.integration.test.ts`  
- `push.integration.test.ts`, `notifications/pushStore.test.ts`, `notifications/pushDelivery.test.ts`

### Web (`apps/web`)

- Marketing isolation + landing contracts  
- Theme persist + contrast  
- PWA `installState`, `deviceStatus`  
- Push client helpers + notification meta  
- Shell a11y smoke (aria labels)

### E2E (`apps/e2e`)

- `smoke.spec.ts` — public + login axe; full register → verify → semester → security export  
- `pwa.spec.ts` — manifest, icons, offline page, service worker, push settings honesty  

---

## 5. AI testing

CI uses `AI_PROVIDER=mock` (`MockProvider`). Live Gemini is optional and never required to merge.

---

## 6. Coverage expectations

- Shared calc modules: high branch coverage on edge cases (empty, zero credit, repeats, threshold edges).  
- Auth ownership: explicit negative / unauthorized cases in API integration tests.  
- Do **not** chase 100% UI coverage at the expense of critical paths.  

**Test performance:** API integration tests set `NODE_ENV=test`, which uses lighter Argon2id parameters in `apps/api/src/lib/password.ts` so suites stay reliable. Production hashing still uses Argon2id defaults.  

---

## 7. Evidence for assessors

| Artifact | Where |
|----------|--------|
| Strategy (this file) | `docs/TESTING_STRATEGY.md` |
| Traceability | `docs/REQUIREMENTS_TRACEABILITY.md` |
| Phase board + commands | `docs/PHASE_STATUS.md` |
| CI definition | `.github/workflows/ci.yml` |
| Test sources | `**/*.test.ts`, `apps/e2e/tests/*.spec.ts` |
| How to run | Root `README.md` → **Testing** |

Update this inventory when you add a new suite so GitHub review stays accurate.
