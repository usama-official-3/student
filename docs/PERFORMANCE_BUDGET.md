# STUDENTOS — Performance Budget

**Source:** web.dev Web Vitals (updated 2024): good thresholds at **75th percentile**.

---

## 1. Core Web Vitals (public + auth marketing)

| Metric | Good | Fail if |
|--------|------|---------|
| LCP | ≤ 2.5 s | > 2.5 s |
| INP | ≤ 200 ms | > 200 ms |
| CLS | ≤ 0.1 | > 0.1 |

**Tools:** Lighthouse CI (lab), PageSpeed Insights, optional `web-vitals` RUM later.  
**Conditions:** mobile + desktop; production build; throttling noted in report.

---

## 2. App budgets (authenticated)

| Check | Target |
|-------|--------|
| Initial JS gzipped (main route) | ≤ 250 KB ideal; investigate > 350 KB |
| Route transition to interactive data | Skeleton ≤ 100 ms paint; data depending on network |
| API p95 academic GET | ≤ 300 ms excluding cold start |
| AI quiz generation | UX timeout 30s; show progress; cancel if feasible |
| Lists | Paginate > 50 rows |

---

## 3. Strategies

- Route-based code splitting (`React.lazy`)
- Defer AI/charts until needed
- Image optimization for marketing
- Avoid unnecessary re-renders; measure before memo
- HTTP caching for static assets (Vercel defaults)
- DB indexes per DATABASE_SCHEMA
- Connection pooling for MySQL

---

## 4. Verification gates

- Phase 13: Lighthouse landing ≥ 90 performance *or* documented CWV pass
- Phase 16: re-check production URLs; record scores in PHASE_STATUS
- Failures block release unless owner waives with risk note
