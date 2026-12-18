# STUDENTOS

AI-integrated academic management and adaptive learning platform for university students.

**Status:** Phase 2 complete (auth + soft email verification). Later phases are approval-gated — see [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md).

## Stack

| Package | Role |
|---------|------|
| `apps/web` | React + Vite + TypeScript |
| `apps/api` | Express + TypeScript + Prisma stub |
| `packages/shared` | Shared Zod schemas and constants |

## Prerequisites

- Node.js 20+
- npm 10+
- MySQL optional in Phase 1 (`/health` works without DB; `/ready` needs `DATABASE_URL`)

## Setup

```bash
npm install
cp .env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

Set a placeholder `DATABASE_URL` in `apps/api/.env` so `prisma generate` succeeds (live DB not required for `/health`).

## Develop

```bash
npm run dev:api
npm run dev:web
```

- Web: http://localhost:5173  
- API health: http://localhost:4000/api/v1/health  
- API ready: http://localhost:4000/api/v1/ready  

## Auth (Phase 2)

Default local mode uses `AUTH_STORE=memory` and `EMAIL_PROVIDER=console` (verification/reset links print in the API console). Set `AUTH_STORE=prisma` + `DATABASE_URL` and run `npm run prisma:migrate -w @studentos/api` for MySQL persistence.

## Verify

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run security:check
```

## Testing

Automated tests run locally and in **GitHub Actions** (lint, typecheck, unit/API tests, build, PWA verify, Playwright E2E + axe).

| Layer | Command |
|-------|---------|
| Unit + API integration | `npm run test` |
| Shared academic calcs | `npm run test -w @studentos/shared` |
| E2E + accessibility | `npm run test:e2e` (install Chromium once: `npx playwright install chromium`) |
| PWA artifacts | `npm run verify:pwa -w @studentos/web` |

Strategy, inventory, and CI mapping: [`docs/TESTING_STRATEGY.md`](docs/TESTING_STRATEGY.md).

## Documentation

Planning docs live in [`docs/`](docs/README.md). Public SEO prerender mechanism is **not** locked in Phase 1 (decision D5).

## License

Private project — free for students (product policy). No paywalls in scope.
