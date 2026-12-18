# STUDENTOS — Decisions and Assumptions

**Last updated:** Final Phase 0 audit (owner decisions D1, D4, D6 confirmed; D3/D5 refined).

---

## 1. Confirmed owner decisions

| ID | Decision | Rationale |
|----|----------|-----------|
| **D1** | **TypeScript** for `apps/web`, `apps/api`, and `packages/shared` | Safer contracts for Zod, GPA edge cases, ownership, AI schemas; original JS wording superseded by owner confirmation |
| **D4** | **Resend** as recommended production email provider, behind `EmailProvider` abstraction; local/test flows without production credentials | Password reset + verification need real delivery in prod; dev must not block on secrets |
| **D6** | **Soft verification:** new users may use appropriate core features while email is unverified; sensitive actions require verified email; secure tokens (expiry, single-use, resend limits) | Avoids onboarding dead end; still protects high-risk actions |
| **D3** | Managed MySQL **vendor deferred to Phase 15**; compatibility constraints documented now | Architecture must not assume PlanetScale-only or migrate-incompatible host |
| **D5** | Public SEO requires **crawlable HTML**. **Mechanism (Phase 13):** **Option B — Vite build-time prerender** (post-build static HTML for listed marketing/legal routes from a shared content registry; SPA hydrates). Fits Vercel static hosting without a Node SSR server; keeps Express API unchanged. Options A/C remain documented alternatives; D rejected; E rejected | Crawlable HTML without stack rewrite |

---

## 2. Other resolved engineering decisions

| ID | Decision | Alternatives considered | Rationale |
|----|----------|-------------------------|-----------|
| D-AUTH | JWT access (memory) + rotating refresh in HttpOnly cookie | Session-only; localStorage JWT | OWASP/OAuth BCP for SPAs |
| D-MONOREPO | npm workspaces: web / api / shared | Separate repos | Shared Zod + calc |
| D-ORM | Prisma + MySQL | Knex-only | Migrations + types; vendor caveats in DEPLOYMENT |
| D-VALID | Zod | Joi | Shared FE/BE/AI |
| D-UI | Tailwind + owned shadcn-style | MUI | Tokens + a11y |
| D-MOTION | `motion` only | GSAP+CSS | One lib |
| D-AI | Gemini + `AiProvider` | OpenAI-only | Spec + swappable |
| D-CALC | Pure shared functions; backend authoritative | LLM math | Spec |
| D-SEO-GOAL | Public pages crawlable; app CSR `noindex` | CSR-only marketing | Search Central guidance |
| D-EMAIL | `EmailProvider`: `ResendProvider` \| `ConsoleProvider` \| `MemoryProvider` (tests) | Direct Resend calls | Matches D4 abstraction |
| D-FREE | No monetization v1 | Freemium | Owner mandate |
| D-TEST | Vitest + Supertest + Playwright | Jest-only | Continuous + E2E |
| D-HASH | Argon2id preferred | bcrypt fallback OK | OWASP ASVS |

---

## 3. Still open

| ID | Status | Notes |
|----|--------|-------|
| **D2** | Open | Master spec §§17+ not supplied (U-SPEC-TRUNC). Do not invent. Does not block Phase 1–16 of known requirements. |
| **D3** | Open until Phase 15 | Viable: Railway MySQL, Aiven MySQL, Render MySQL (if offered), self-managed MySQL 8+. PlanetScale only if team accepts `db push` / relationMode workflow. |
| **D5 mechanism** | **Closed — Option B** | Vite build-time prerender for public routes; see §1 and [SEO_AND_PUBLIC_PAGES.md](./SEO_AND_PUBLIC_PAGES.md) §1.2 |

---

## 4. Assumptions

1. Single student role only.
2. English UI only for v1.
3. Manual data entry; no SIS/LMS sync.
4. One active semester at a time.
5. Default attendance threshold 75% is configurable default, not universal law.
6. Gemini may be unavailable; core app remains usable.
7. Render may cold-start; loading states required.
8. U-SPEC-TRUNC remains; audit-prompt requirements still captured.

---

## 5. Risks

| Risk | Mitigation |
|------|------------|
| Cross-origin cookies | SameSite=None + CSRF; BFF fallback if needed |
| Wrong MySQL vendor | Compatibility matrix; decide Phase 15 |
| Early prerender lock-in | Phase 1 forbids committing final SSG mechanism |
| Email deliverability | Resend + SPF/DKIM runbook Phase 15; ConsoleProvider in dev |
| Spec truncation | Documented; owner may paste later |
| Premium UI subjectivity | Design gates Phases 3–4, 13 |

---

## 6. Explicit non-inventions

- No fabricated §§17+ content.
- No claimed Khan homepage visual inspection (client challenge).
- No ranking promises.
- No monetization / LMS sync added.
