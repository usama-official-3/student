# STUDENTOS — System Architecture

**Related:** [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) · [API_SPECIFICATION.md](./API_SPECIFICATION.md) · [AUTHENTICATION_AND_SECURITY.md](./AUTHENTICATION_AND_SECURITY.md) · [SEO_AND_PUBLIC_PAGES.md](./SEO_AND_PUBLIC_PAGES.md)

---

## 1. High-level system

```mermaid
flowchart LR
  Browser[Browser]
  Web[apps/web Vercel]
  API[apps/api Render]
  DB[(MySQL)]
  Gemini[Gemini API]
  Mail[EmailProvider Resend or Console]

  Browser --> Web
  Web -->|HTTPS JSON Bearer plus cookies| API
  API --> DB
  API --> Gemini
  API --> Mail
```

| Layer | Responsibility |
|-------|----------------|
| `apps/web` | UI, routing, theme, optimistic previews, never secrets (TypeScript) |
| `apps/api` | Auth, ownership, validation, academic math, AI + Email adapters, persistence (TypeScript) |
| `packages/shared` | Zod schemas, DTO types, pure GPA/attendance/planner functions (TypeScript) |
| MySQL | Source of truth for user academic data |
| Gemini | Quizzes, materials, recommendation text only |
| Email | Verification + password reset delivery |

---

## 2. Repository structure (from Phase 1)

```
studentos/
  apps/web/          # Vite + React + Tailwind + motion
  apps/api/          # Express + Prisma + Zod
  packages/shared/   # shared types + pure calc
  docs/              # this documentation set
  .github/workflows/ # CI
```

npm workspaces monorepo.

---

## 3. Technology decisions (audited)

| Choice | Decision | Rationale |
|--------|----------|-----------|
| Language | **TypeScript** (D1 confirmed) | Owner-confirmed; schemas, ownership, GPA, AI |
| UI | React 19 + Vite | Matches stack; fast DX |
| Styling | Tailwind + CSS variables + shadcn-style owned components | Tokens + accessible primitives |
| Motion | `motion` (`motion/react`) only | Official Motion for React; avoid dual animation libs |
| API | Express REST | Spec-mandated |
| ORM | Prisma + MySQL | Migrations, typed client; PlanetScale needs `db push` / relationMode awareness |
| Validation | Zod (shared) | Single schema source for API + AI outputs |
| Auth | Short-lived JWT (memory) + rotating refresh in httpOnly cookie | OWASP/OAuth BCP aligned for SPA cross-origin |
| Hosting | Vercel + Render + managed MySQL | Spec |
| AI | `@google/genai` behind `AiProvider` interface | Swap without rewrite |

---

## 4. Rendering strategy (SEO-critical)

**Problem:** Pure CSR SPA delivers empty shell; crawlers may not see marketing content.

**Locked (D5 goal):**
1. **Authenticated app (`/app/*`):** CSR SPA — `noindex`, auth-gated.
2. **Public marketing/legal pages:** Must ship **crawlable HTML** with primary content (not empty shell).
3. **Auth / token pages:** CSR OK; prefer `noindex`.

**Not locked (D5 mechanism):** Exact approach chosen from options A–C in [SEO_AND_PUBLIC_PAGES.md](./SEO_AND_PUBLIC_PAGES.md) §1.2 **before Phase 13**. Phase 1 must not hard-wire a permanent prerender plugin as the only path.

**Rejected unless owner reopens stack:** Full Next.js migration (Option D). CSR-only marketing (Option E).

---

## 5. Request / data flow

### Academic write
Client → Zod-validated API → ownership check → Prisma transaction → recompute derived GPA/attendance if needed → JSON response.

### Grade preview
Client may call shared pure function for instant UI; persist path always re-validates on server; values must match unit tests.

### AI quiz
Client posts note ID → API loads note (owner check) → strips/minimizes payload → Gemini structured JSON → Zod validate → persist quiz → return. On failure: typed error `AI_UNAVAILABLE` / `AI_INVALID_OUTPUT`; notes unchanged.

### Recommendations
API builds **facts object** from DB (GPA, risks, deadlines, weak topics) → LLM formats suggestions → validate schema → never trust LLM for numeric facts displayed as authoritative.

---

## 6. Module boundaries (`apps/api`)

```
routes/ → controllers/ → services/ → repositories (Prisma)
                     ↘ lib/academic/   (pure)
                     ↘ lib/planner/    (pure)
                     ↘ lib/ai/         (provider adapter)
                     ↘ middleware/     (auth, rateLimit, ownership)
```

Frontend mirrors feature folders under `apps/web/src/features/*` + `components/ui/*`.

---

## 7. Cross-origin auth

- Web origin: `https://<vercel-domain>`
- API origin: `https://<render-domain>`
- CORS: exact allowlist + `credentials: true`
- Refresh cookie: `HttpOnly; Secure; SameSite=None` (cross-site) **or** same-site proxy pattern if later unified
- Access token: `Authorization: Bearer` in memory (not localStorage)
- CSRF: double-submit or header token for cookie-authenticated refresh/logout

See [AUTHENTICATION_AND_SECURITY.md](./AUTHENTICATION_AND_SECURITY.md).

---

## 8. Failure domains

| Failure | Behavior |
|---------|----------|
| DB down | API 503; web shows outage state |
| Gemini down/quota | Non-AI features OK; AI routes return structured error + retry |
| Email down | ConsoleProvider in dev; prod Resend failure → clear retry UX; auth still works |
| Render cold start | Document optional keep-alive; UX loading states |

---

## 9. Observability (v1)

- Structured API logs (no PII dumps / no tokens)
- Request IDs
- Optional Sentry later (O) — not blocking Phase 1

---

## 10. Assumptions

- Single-student personal accounts only (no multi-role campus).
- One active academic configuration per user (settings JSON).
- English UI first; i18n out of scope unless approved.
