# STUDENTOS — Authentication and Security

**Sources:** OWASP ASVS 4.0; OWASP Session Management Cheat Sheet; OWASP Node.js Cheat Sheet; Express Production Security; RFC 9700 refresh guidance; Express CORS docs.  
**Decisions:** D1 TypeScript · D4 Resend + abstraction · D6 soft email verification · D-AUTH JWT+refresh.

---

## 1. Threat model (summary)

| Threat | Control |
|--------|---------|
| Credential stuffing | Rate limits; Argon2id; generic auth errors |
| XSS → token theft | Access JWT in memory only; refresh HttpOnly |
| Refresh replay | Rotation + reuse detection → revoke token family |
| CSRF on cookie endpoints | SameSite + CSRF header/token on refresh/logout |
| IDOR | Ownership check on every private academic resource |
| Injection | Prisma parameterized queries; Zod validation |
| Prompt injection | Untrusted notes; structured AI output only |
| Secret leak | Server env only; no `VITE_` secrets for keys/API |
| Unverified account abuse | Soft access + gate sensitive actions (D6) |
| Email enumeration | Constant-time-ish responses on forgot/verify resend |

---

## 2. Identity lifecycle

1. **Register** — validate; hash password (Argon2id); create user (`email_verified_at = null`); create default settings; create email-verification token; send via `EmailProvider`; return access + refresh (user can enter app).
2. **Login** — verify password; issue tokens; surface `emailVerified` boolean to client.
3. **Access token** — JWT ~15m; claims: `sub`, `email`, `emailVerified`, `iat`, `exp`.
4. **Refresh** — HttpOnly cookie; store **hash** only; rotate on use; reuse of old token revokes family.
5. **Logout** — revoke refresh; clear cookie.
6. **Password change/reset** — invalidate other refresh sessions after success.
7. **Email verify** — see §3.
8. **Account delete** — Phase 14; revoke tokens; delete/anonymize data.

### Password policy
- Min 10 characters.
- Argon2id preferred (bcrypt cost ≥12 acceptable fallback).
- Never log plaintext passwords.

### Cookies (Vercel ↔ Render)
`HttpOnly; Secure; SameSite=None; Path=/` (or narrowed path). Finalize `__Host-` prefix feasibility in Phase 2 (may conflict with cross-subdomain). CSRF required for cookie-authenticated mutating auth routes.

---

## 3. Email verification lifecycle (D6)

### Policy
- **Soft gate:** Unverified users **may** use core academic features (semesters, courses, grades, attendance, assignments, exams, notes, non-AI planner).
- **Verified required** for sensitive actions:
  - Account email change
  - Account deletion
  - Data export
  - AI quiz generation / AI recommendations (quota-bearing third-party calls)
  - Changing primary email / security email
- UI always shows a non-blocking banner: “Verify your email” + Resend when unverified.
- No dead-end that blocks first-run onboarding of semester/courses.

### Tokens
Table `email_verification_tokens`: `id`, `user_id`, `token_hash`, `expires_at` (e.g. 24h), `used_at`, `created_at`.
- Cryptographic random token (≥128 bits); store SHA-256 hash only.
- **Single-use:** set `used_at` on success.
- New verify request invalidates prior unused tokens for that user.
- Resend rate limit: e.g. 3 / hour / user and 10 / hour / IP.
- Expired/invalid token → clear error + offer resend (no account enumeration detail).

### Endpoints
- `POST /auth/verify-email` `{ token }`
- `POST /auth/resend-verification` (auth required)
- Middleware `requireEmailVerified` on sensitive routes only.

### Recovery
- If user never receives email: resend; check spam copy in Help; support ConsoleProvider links in development.

---

## 4. Password recovery

- `POST /auth/forgot-password` — always generic success message; create `password_reset_tokens` (hash, short TTL e.g. 1h, single-use).
- `POST /auth/reset-password` — validate token; set new hash; revoke refresh tokens; mark token used.
- Rate limit forgot endpoint.

---

## 5. Email provider abstraction (D4)

```ts
interface EmailProvider {
  send(input: { to: string; subject: string; html: string; text: string }): Promise<void>;
}
```

| Implementation | When |
|----------------|------|
| `ResendProvider` | `EMAIL_PROVIDER=resend` + `EMAIL_API_KEY` |
| `ConsoleProvider` | development default — logs link to server console |
| `MemoryProvider` | unit/integration tests — captures messages in memory |

Production must use Resend (or approved successor) via env. **Never** expose API keys to the frontend.

---

## 6. Authorization / ownership

- `requireAuth` on private API.
- Load resource by id → if `user_id !== auth.sub` → **404** (anti-enumeration).
- Applies to every private academic entity (courses, grades, attendance, notes, quizzes, plans, etc.).

---

## 7. Transport, CORS, headers, limits

- HTTPS production.
- Helmet on API; CSP on web as appropriate.
- CORS: exact allowlist + `credentials: true` (CORS is not access control).
- Body size limits; stricter for AI note payloads.
- Rate limits: login/register/forgot/resend/AI as in prior table + §3.

---

## 8. Privacy

Collect minimal PII (email, display name, academic content, prefs). Disclose AI + email processing in Privacy page. Export/delete Phase 14.

---

## 9. Logging

Request IDs; no passwords, tokens, raw cookies, or full note dumps in default logs; redact `Authorization` and `EMAIL_API_KEY`.

---

## 10. Security verification checklist (implementation phases — not docs)

- [x] Cross-user ID → 404 (integration tests; `scripts/security-checklist.mjs`)
- [x] Refresh rotation + reuse revocation (`auth.integration.test.ts`)
- [x] Unverified user blocked from AI generate; allowed on course CRUD
- [x] Verify token single-use / expired rejected
- [x] Resend rate limited
- [x] Gemini/Resend keys absent from web bundle (`npm run security:check`)
- [x] Production CORS rejects unknown origin (config + live check when API up)
- [x] CSRF on refresh/logout (`auth.integration.test.ts`)

**Note:** Listing this checklist in Markdown is **documentation**. Items are only “verified” after Phase 2/14/16 test evidence in PHASE_STATUS.
