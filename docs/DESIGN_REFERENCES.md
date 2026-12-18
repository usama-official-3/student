# STUDENTOS — Design References Research Log

**Rule:** Only claim inspection when content was actually retrieved. Design inspiration ≠ cloning.

---

## 1. Product / LMS references

### Canvas LMS — https://www.instructure.com/canvas + university help articles
**Inspected:** Instructure marketing presence via search; SFSU/Penn/Ohio help articles on Canvas student UI (dashboard cards, To Do sidebar, list/agenda views, course nav, Modules, Grades).  
**Learned:** Course-card home; sidebar To Do / upcoming / feedback; agenda list view; breadcrumbs; instructor-controlled course nav.  
**Adopt:** Action sidebar (deadlines + risks); course overview cards; clear “what’s due”.  
**Reject:** Full LMS instructor chrome; module gating; institutional enrollment model.

### Khan Academy — https://www.khanacademy.org/
**Inspected:** Direct fetch returned **Client Challenge** (bot protection) — homepage visual not verified this session.  
**Secondary:** Known product patterns (mastery/progress, practice exercises) from prior domain knowledge — marked as **unverified visual**.  
**Adopt (conceptual only):** Progress toward mastery; practice→feedback loop.  
**Reject:** Child K-12 branding; energy-point gamification clone.

### Coursera — https://www.coursera.org/
**Inspected:** Via search synthesis / public product knowledge; marketing site structure (course cards, pathways).  
**Adopt:** Clear learning pathway framing for quiz→revise→plan.  
**Reject:** Certificate commerce UI; heavy marketplace layout.

### Moodle — https://moodle.org/
**Inspected:** Marketing/docs overview via search.  
**Adopt:** Activity-oriented academic structure.  
**Reject:** Dense classic Moodle admin aesthetic.

---

## 2. Design / engineering references

### Motion for React — https://motion.dev/docs/react
**Inspected:** Official docs (install `motion`, `motion/react`, `whileInView`, layout, `AnimatePresence`, gestures).  
**Adopt:** Enter/exit, scroll-triggered marketing reveals, layout transitions sparingly; prefer transform/opacity.  
**Reject:** Continuous background animation in app shell.

### shadcn/ui — https://ui.shadcn.com/docs
**Inspected:** Introduction (open code, composition, distribution, accessible defaults).  
**Adopt:** Owned component copies; composable primitives; AI-friendly open code.  
**Reject:** Treating it as a black-box npm UI kit without owning source.

### React — https://react.dev/
**Inspected:** Architecture principles via known current docs (composition, state, effects).  
**Adopt:** Feature folders; server-authoritative data; avoid unnecessary memo unless measured.

### MDN — https://developer.mozilla.org/
**Inspected:** Used as reference baseline for a11y, semantic HTML, responsive CSS (ongoing during implementation).  
**Adopt:** Landmark regions, labels, focus, `prefers-reduced-motion`.

---

## 3. Technical research (architecture decisions)

| Source | URL | Finding → decision |
|--------|-----|-------------------|
| Google SEO Starter | developers.google.com/search/docs/fundamentals/seo-starter-guide | Titles, unique descriptions, crawlable content → SEO doc |
| Web Vitals | web.dev/articles/vitals | LCP≤2.5s, INP≤200ms, CLS≤0.1 p75 → PERF budget |
| Vite SSR | vite.dev/guide/ssr | Prerender/SSG supported → public prerender |
| Express security | expressjs.com/en/advanced/best-practice-security | Helmet, TLS, brute-force limits |
| Express CORS | expressjs.com/en/resources/middleware/cors | CORS ≠ access control |
| OWASP Session | cheatsheetseries.owasp.org/.../Session_Management | HttpOnly Secure cookies; hashed token storage |
| OWASP ASVS | ASVS 4.0 PDF | Salted KDF for passwords |
| Prisma MySQL | prisma.io/docs/.../mysql | Migrate vs PlanetScale `db push` / relationMode |
| Gemini safety | ai.google.dev/gemini-api/docs/safety-settings | Safety blocks → handle `AI_SAFETY_BLOCKED` |
| Gemini structured output | ai.google.dev/gemini-api/docs/structured-output | JSON schema + app-side validate |

---

## 4. STUDENTOS distinctiveness

- Teal-ink “Academic Clarity” brand (not Canvas red/gray, not purple-AI).
- Student-owned OS (not institutional LMS).
- Deterministic risk meters + AI tutoring loop combined.
- Theme customizer as first-class product surface.
- Marketing motion rich; app motion restrained.

---

## 5. Limitations

- Khan homepage blocked this session.
- Coursera/Moodle deep logged-in UX not accessible without accounts.
- Canvas internal source unavailable; only public help/marketing patterns used.
- Master spec §§17+ missing from chat (U-SPEC-TRUNC).
