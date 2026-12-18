# STUDENTOS — Deployment Plan

---

## 1. Topology

| Service | Platform | Notes |
|---------|----------|-------|
| `apps/web` | Vercel | Static/prerender + SPA fallback rewrites |
| `apps/api` | Render Web Service | Node; health checks `/api/v1/health` |
| MySQL | Managed (**D3 open until Phase 15**) | See §1.1 compatibility |
| DNS | Later | Optional custom domain |

```mermaid
flowchart LR
  User --> Vercel
  Vercel -->|API calls| Render
  Render --> MySQL
  Render --> Gemini
```

---

## 1.1 MySQL provider compatibility (D3)

| Provider | Prisma Migrate | Notes | Verdict |
|----------|----------------|-------|---------|
| Railway MySQL | Yes | Standard MySQL URL | **Viable** |
| Aiven MySQL | Yes | Managed; SSL params | **Viable** |
| Render MySQL (if available) | Yes | Confirm plan limits | Viable if offered |
| Self-managed MySQL 8+ | Yes | Ops burden | Viable |
| PlanetScale | Prefer `db push` + branches; `relationMode` may apply | Non-standard migrate | **Viable only if team accepts workflow** |
| Generic serverless MySQL without FK support | Limited | Must emulate relations | Avoid unless necessary |

**Constraint:** Schema in DATABASE_SCHEMA assumes relational FKs/indexes. Prefer providers with full MySQL FK support and `prisma migrate deploy`.

**Phase 15:** Owner picks vendor; update DECISIONS D3; configure `DATABASE_URL` + backup schedule.

---

## 2. Environment

See [ENVIRONMENT_VARIABLES.md](./ENVIRONMENT_VARIABLES.md).  
Set `CORS_ORIGIN` to exact Vercel URL(s). Never use `*` with credentials.

---

## 3. Migrations

1. Run `prisma migrate deploy` on API release (Render release command) for standard MySQL.
2. PlanetScale path (if chosen): `db push` on development branch + deploy request — document deviation.
3. Backup DB before migrate (provider snapshot).

---

## 4. CORS / cookies

- API allowlist web origin; `credentials: true`.
- Refresh cookie `Secure; HttpOnly; SameSite=None` for cross-site.
- Confirm HTTPS both sides.

---

## 5. CI/CD

- GitHub → Vercel project linked to `apps/web`.
- GitHub → Render auto-deploy `apps/api`.
- Preview deployments: separate CORS allowlist or preview API.

---

## 6. Backups & rollback

- Daily automated DB backups (provider).
- Rollback: redeploy previous Render/Vercel immutable deploy; DB forward-fix migrations preferred; avoid destructive down migrations in prod.
- Feature flags: none required v1; AI already soft-fails.

---

## 7. Cold starts

Render free tier may sleep. Document optional cron ping to `/health`. UX must tolerate slower first request.

---

## 8. Postman

Export collection + environment (base URL only) into `docs/postman/` or repo `postman/` at Phase 15.

---

## 9. Smoke checklist (production)

- [ ] Register/login
- [ ] Create semester/course
- [ ] GPA endpoint
- [ ] AI generate with key (or confirm unavailable UX)
- [ ] robots.txt / sitemap
- [ ] Security headers present
- [ ] No secrets in web bundle
