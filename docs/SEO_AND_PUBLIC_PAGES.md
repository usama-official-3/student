# STUDENTOS — SEO and Public Pages

**Sources:** Google Search Central SEO Starter Guide; web.dev Web Vitals; Vite SSR/prerender docs.  
**Decision refs:** D5 (goal fixed; mechanism open until pre–Phase 13).

**Disclaimer:** Technical SEO only — no ranking promises.

---

## 1. Goals (locked)

| Route class | Indexing | Content requirement |
|-------------|----------|---------------------|
| Marketing/legal (`/`, `/features`, `/how-it-works`, `/privacy`, `/terms`, `/help`) | `index,follow` | **Crawlable primary copy in initial HTML** (not empty SPA shell) |
| Auth pages | Prefer `noindex` | Valid titles/meta |
| `/app/*` | **`noindex,nofollow`** | Auth wall; never in sitemap |
| Tokenized reset/verify URLs | `noindex` | |

Authenticated app remains CSR SPA.

---

## 1.2 Public rendering options comparison (D5 — choose before Phase 13)

Phase 1 may establish React Router structure and build tooling **compatible with more than one option**. Phase 1 **must not** hard-commit the production prerender mechanism.

| Option | Description | Pros | Cons | SEO fit |
|--------|-------------|------|------|---------|
| **A. Vite SSR + build-time prerender** | Official Vite SSR guide: render known routes to static HTML at build | Single React codebase; good CWV; Vercel-static friendly | More build complexity; SSR entry maintenance | Strong |
| **B. Vite plugin prerender / SSG helper** | Plugin generates HTML for listed paths from SPA | Faster to adopt than full custom SSR | Plugin quality/maintenance varies; hydrate edge cases | Strong if verified |
| **C. Hybrid: static HTML/MDX marketing + SPA app** | Separate lightweight marketing pages (e.g. content in `public/` or small static generator) + Vite SPA for `/app` | Simple crawlable HTML; clear boundary | Two presentation stacks; design sync cost | Strong for marketing |
| **D. Full framework migration (e.g. Next.js)** | SSR/SSG framework for all routes | Excellent SEO tooling | **Conflicts** with approved Vite+Express split unless owner reopens architecture | Strong but **out of current stack decision** |
| **E. CSR-only + post-hoc bot workarounds** | Rely on client render for marketing | Simplest build | Weak/unreliable crawl of async content per SSR guidance | **Rejected** for public marketing |

**Selection criteria (pre–Phase 13 gate):**
1. Landing HTML without JS contains brand + primary headline + CTA text.
2. Meets [PERFORMANCE_BUDGET.md](./PERFORMANCE_BUDGET.md) CWV targets.
3. Fits Vercel static deploy without requiring a Node SSR server for marketing.
4. Does not force rewriting Express API architecture.
5. Maintainable by one team with TypeScript monorepo.

**Chosen (Phase 13 / D5):** **Option B** — Vite build-time prerender via post-build script injecting shared public content into static HTML per route. SPA hydrates on the client. Verified with no-JS HTML checks.

**Previously recommended leaning:** Option A or B. Option C acceptable if design-system sharing is solved. Option D requires explicit owner approval. Option E rejected.

**Phase 1 allowed:** placeholder public route components, meta component API, `robots.txt` stub, build scripts that **do not** assume a specific prerender plugin as permanent.

**Phase 13 required:** implement chosen option + verify curl/no-JS content + sitemap/robots/meta.

---

## 2. Metadata

Per public page: unique title, description (~160 chars), canonical, Open Graph, optional Twitter card.  
Via react-helmet-async or equivalent meta map injectable into prerender.

---

## 3. Crawl controls

- `robots.txt`: allow public; disallow `/app/`, `/api/`
- `sitemap.xml` at build for public URLs only
- Correct 404 status for unknown routes
- Never expose private academic data to crawlers

---

## 4. Structured data

Optional `WebApplication` / `Organization` JSON-LD on landing only if accurate.

---

## 5. Performance

Public pages must meet CWV budgets in [PERFORMANCE_BUDGET.md](./PERFORMANCE_BUDGET.md).

---

## 6. Content pages

| Page | Purpose |
|------|---------|
| Landing | Brand, value, CTA |
| Features | Four distinctive capabilities |
| How it works | Setup → track → practice → plan |
| Privacy | Data, AI processing, email, retention |
| Terms | Acceptable use; no grade guarantees |
| Help/FAQ | Common questions |

No cloned Canvas/Khan branding or assets.
