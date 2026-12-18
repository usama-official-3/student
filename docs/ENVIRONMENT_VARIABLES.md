# STUDENTOS — Environment Variables

**Never commit real secret values.** Examples are placeholders only.  
**Stack language:** TypeScript (D1).

---

## apps/api (Render)

| Name | Required | Environments | Purpose |
|------|----------|--------------|---------|
| `NODE_ENV` | Yes | all | `development` / `production` / `test` |
| `PORT` | Yes | all | HTTP port (Render sets) |
| `DATABASE_URL` | For prisma store | all | MySQL connection string |
| `AUTH_STORE` | No | all | `memory` \| `prisma` (default: memory in test / without DB; prisma when DB URL set) |
| `JWT_ACCESS_SECRET` | Yes (prod) | all | Sign access tokens (≥32 bytes random) |
| `JWT_ACCESS_TTL` | No | all | Default `15m` |
| `REFRESH_TOKEN_TTL_DAYS` | No | all | Default `30` |
| `COOKIE_SECURE` | Prod | prod | `true` in production |
| `CORS_ORIGIN` | Yes | prod | Exact Vercel origin(s), comma-separated |
| `GEMINI_API_KEY` | No* | prod/dev | AI features; app runs without |
| `AI_PROVIDER` | No | all | `auto` (default) \| `mock` \| `gemini`; tests force mock |
| `AI_MODEL` | No | all | Flash-class model id (default `gemini-3.8-flash`) |
| `AI_TIMEOUT_MS` | No | all | Default `30000` |
| `EMAIL_PROVIDER` | Yes | all | `console` (dev default) \| `resend` (prod) \| `memory` (test) |
| `EMAIL_API_KEY` | If resend | prod | Resend API key — **server only** |
| `EMAIL_FROM` | If resend | prod | Verified from address |
| `EMAIL_VERIFY_TTL_HOURS` | No | all | Default `24` |
| `PASSWORD_RESET_TTL_MINUTES` | No | all | Default `60` |
| `APP_PUBLIC_URL` | Yes | prod | Web origin for verify/reset links |
| `API_PUBLIC_URL` | Yes | prod | API origin |
| `RATE_LIMIT_REDIS_URL` | No | prod | Optional Redis |
| `LOG_LEVEL` | No | all | `info` default |

\*AI endpoints return `AI_UNAVAILABLE` if unset. Unverified users are blocked from AI routes (D6).

---

## apps/web (Vercel)

| Name | Required | Purpose |
|------|----------|---------|
| `VITE_API_BASE_URL` | Yes | Public API base (`https://api…/api/v1`) |
| `VITE_APP_NAME` | No | Default `STUDENTOS` |
| `VITE_PUBLIC_SITE_URL` | No | Canonical/OG origin (default `https://studentos.app`) |

**Forbidden in any `VITE_` variable:** Gemini keys, Resend keys, DB URLs, JWT secrets.

---

## Local / CI defaults

| Setting | Value |
|---------|-------|
| `EMAIL_PROVIDER` | `console` or `memory` |
| `AUTH_STORE` | `memory` (CI/tests) |
| `DATABASE_URL` | Optional until Prisma mode |
| Live Resend | Not required for Phase 2 acceptance |

---

## Ownership

| Secret | Owner |
|--------|-------|
| DB, JWT, Gemini, Resend | API / Render |
| `VITE_API_BASE_URL` | Web / Vercel |
