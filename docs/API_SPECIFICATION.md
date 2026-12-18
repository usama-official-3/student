# STUDENTOS — API Specification

**Base URL:** `https://<api-host>/api/v1`  
**Format:** JSON · **Auth:** `Authorization: Bearer <accessToken>` unless noted  
**Validation:** Zod on all bodies/params · **Errors:** consistent envelope

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human readable",
    "details": [{ "path": "email", "message": "Required" }],
    "requestId": "uuid"
  }
}
```

Common codes: `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `CONFLICT`, `RATE_LIMITED`, `AI_UNAVAILABLE`, `AI_INVALID_OUTPUT`, `AI_SAFETY_BLOCKED`, `INTERNAL`.

---

## 1. Auth

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/auth/register` | — | Create account |
| POST | `/auth/login` | — | Issue access + set refresh cookie |
| POST | `/auth/refresh` | cookie | Rotate refresh; new access |
| POST | `/auth/logout` | cookie/bearer | Revoke refresh |
| POST | `/auth/forgot-password` | — | Start reset (generic response) |
| POST | `/auth/reset-password` | — | Complete reset |
| POST | `/auth/verify-email` | — | `{ token }` → set email_verified_at |
| POST | `/auth/resend-verification` | bearer | Rate-limited resend |
| GET | `/auth/me` | bearer | User + `emailVerified` + settings summary |

**Register body:** `{ email, password, displayName? }`  
**Login body:** `{ email, password }`  
**Access TTL:** 15m · **Refresh TTL:** 30d · rotation required.

Rate limits: login/register/forgot stricter (e.g. 10 / 15 min / IP).

---

## 2. Settings / profile / theme

| Method | Path | Purpose |
|--------|------|---------|
| GET/PATCH | `/me` | Profile |
| GET/PATCH | `/me/settings` | Grade scale, threshold, timezone, study hours |
| GET/PATCH | `/me/theme` | mode, paletteId, custom tokens |
| DELETE | `/me` | Account deletion (confirm) — Phase 14 |

---

## 3. Semesters & courses

| Method | Path | Purpose |
|--------|------|---------|
| GET/POST | `/semesters` | List/create |
| GET/PATCH/DELETE | `/semesters/:id` | Detail/update/archive |
| POST | `/semesters/:id/activate` | Set active |
| GET/POST | `/courses` | List/create (`?semesterId=`) |
| GET/PATCH/DELETE | `/courses/:id` | Detail |

All scoped to `req.user.id`.

---

## 4. Assessments / GPA

| Method | Path | Purpose |
|--------|------|---------|
| GET/POST | `/courses/:id/assessments` | CRUD list/create |
| PATCH/DELETE | `/assessments/:id` | Update/delete |
| GET | `/gpa/semester/:semesterId` | Computed GPA |
| GET | `/gpa/cumulative` | CGPA |
| POST | `/gpa/simulate` | What-if body → projected results |

Simulation is **read-only compute**; does not mutate unless client saves assessments separately.

---

## 5. Attendance

| Method | Path | Purpose |
|--------|------|---------|
| GET/PUT | `/courses/:id/attendance` | Aggregate held/attended |
| GET/POST | `/courses/:id/attendance/sessions` | Optional session log |
| GET | `/attendance/insights` | Per-course % + risk + bunk/recovery |

---

## 6. Assignments, exams, calendar

| Method | Path | Purpose |
|--------|------|---------|
| CRUD | `/assignments`, `/assignments/:id` | Filters: status, dueBefore |
| CRUD | `/examinations`, `/examinations/:id` | |
| GET | `/calendar?from=&to=` | Unified events |

---

## 7. Notes, quizzes, topics

| Method | Path | Purpose |
|--------|------|---------|
| CRUD | `/notes`, `/notes/:id` | |
| POST | `/notes/:id/generate-quiz` | AI; requires **verified email**; body: `{ questionCount, difficulty? }` |
| GET | `/quizzes`, `/quizzes/:id` | |
| POST | `/quizzes/:id/attempts` | Start |
| POST | `/quizzes/attempts/:id/submit` | Answers → score |
| GET | `/quizzes/attempts` | History |
| GET | `/topics` | Topic mastery list |

---

## 8. Planner & recommendations

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/planner/generate` | `{ weekStart, availableMinutesPerDay }` |
| GET | `/planner/current` | Active plan |
| PATCH | `/planner/sessions/:id` | Edit/reorder/status |
| POST | `/recommendations/generate` | AI from facts; requires **verified email** |
| GET | `/recommendations/latest` | Last stored |

---

## 9. System

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/health` | liveness (no auth) |
| GET | `/ready` | DB ping |

---

## 10. Pagination

List endpoints: `?cursor=` or `?page=&pageSize=` (max 100). Response: `{ data, meta: { nextCursor, total? } }`.

---

## 11. Ownership

Any `:id` resource → load → if `user_id !== auth.userId` → `403 FORBIDDEN` (not 404 enumeration preferred for some; choose **404** for private resources to reduce leakage — **decision:** return 404 for cross-user IDs).

---

## 12. Postman

Collection exported in Phase 15 covering auth + happy paths + 401/403 cases.
