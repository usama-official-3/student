# STUDENTOS — Database Schema

**Engine:** MySQL 8+ (managed). **ORM:** Prisma.  
**Ownership rule:** Every academic table includes `user_id` FK → `users.id` with cascading rules documented below. API must filter by authenticated user always.

---

## 1. Entity overview

```mermaid
erDiagram
  users ||--|| user_settings : has
  users ||--o{ refresh_tokens : has
  users ||--o{ semesters : owns
  users ||--o{ courses : owns
  semesters ||--o{ courses : contains
  courses ||--o{ assessments : has
  courses ||--o{ attendance_records : has
  courses ||--o{ assignments : has
  courses ||--o{ examinations : has
  courses ||--o{ lecture_notes : has
  lecture_notes ||--o{ quizzes : generates
  quizzes ||--o{ quiz_questions : has
  quizzes ||--o{ quiz_attempts : has
  quiz_attempts ||--o{ attempt_answers : has
  users ||--o{ topic_scores : has
  users ||--o{ study_plans : owns
  study_plans ||--o{ study_sessions : has
  users ||--o{ recommendation_logs : has
  users ||--o{ password_reset_tokens : has
```

---

## 2. Tables

### users
| Column | Type | Notes |
|--------|------|-------|
| id | CHAR(36) PK | UUID |
| email | VARCHAR(255) UNIQUE NOT NULL | normalized lowercase |
| password_hash | VARCHAR(255) NOT NULL | Argon2id/bcrypt |
| display_name | VARCHAR(120) | |
| email_verified_at | DATETIME NULL | null until verified (D6) |
| timezone | VARCHAR(64) DEFAULT 'UTC' | IANA |
| created_at / updated_at | DATETIME | |
| deleted_at | DATETIME NULL | soft delete |

**Indexes:** unique(email), index(deleted_at)

### user_settings
| Column | Type | Notes |
|--------|------|-------|
| user_id | CHAR(36) PK/FK | |
| grade_scale_json | JSON | labels, points, boundaries |
| attendance_threshold_pct | DECIMAL(5,2) DEFAULT 75.00 | |
| gpa_policy_json | JSON | repeats, exclusions, rounding |
| theme_mode | ENUM('light','dark','system') | |
| theme_palette_id | VARCHAR(64) | |
| theme_custom_json | JSON NULL | token overrides |
| dashboard_prefs_json | JSON NULL | |
| study_hours_per_day | DECIMAL(4,2) DEFAULT 2 | |
| updated_at | DATETIME | |

### refresh_tokens
| Column | Type | Notes |
|--------|------|-------|
| id | CHAR(36) PK | |
| user_id | FK | |
| token_hash | CHAR(64) | SHA-256 of verifier |
| expires_at | DATETIME | |
| revoked_at | DATETIME NULL | |
| replaced_by | CHAR(36) NULL | rotation chain |
| user_agent | VARCHAR(255) NULL | |
| ip_hash | CHAR(64) NULL | optional hashed |
| created_at | DATETIME | |

**Indexes:** index(user_id), index(token_hash), index(expires_at)

### password_reset_tokens
| id, user_id, token_hash, expires_at, used_at, created_at |

### email_verification_tokens
| id, user_id, token_hash, expires_at (e.g. 24h), used_at, created_at |

**Rules:** store hash only; single-use; creating a new token invalidates prior unused tokens for that user.

### semesters
| id, user_id, name, start_date, end_date, is_active BOOL, status ENUM('active','archived'), created_at, updated_at |

Constraint: at most one `is_active=true` per user (enforced in service + partial unique if supported, else app-level).

### courses
| id, user_id, semester_id FK, code, name, credits DECIMAL(4,2), color VARCHAR(32) NULL, status ENUM('active','archived','dropped'), grading_override_json NULL, created_at, updated_at |

**Indexes:** (user_id, semester_id), (user_id, code)

### assessments
| id, user_id, course_id, title, type ENUM(...), weight_pct DECIMAL(5,2), max_score DECIMAL(8,2), score DECIMAL(8,2) NULL, grade_label VARCHAR(16) NULL, grade_points DECIMAL(4,2) NULL, is_excluded BOOL DEFAULT false, due_at NULL, created_at, updated_at |

### attendance_records
Two supported modes (pick one primary; support both in v1):

**Aggregate mode (simple):**  
`id, user_id, course_id, classes_held INT, classes_attended INT, updated_at` UNIQUE(user_id, course_id)

**Session mode (history):**  
`id, user_id, course_id, session_date DATE, status ENUM('present','absent','late','excused'), note`

Derived % always from held/attended rules in ACADEMIC_CALCULATIONS.

### assignments
| id, user_id, course_id, title, description, due_at, estimated_minutes INT, priority ENUM('low','medium','high'), status ENUM('todo','in_progress','done','cancelled'), completed_at NULL, created_at, updated_at |

### examinations
| id, user_id, course_id, title, starts_at, ends_at NULL, location NULL, prep_minutes INT, prep_status ENUM('not_started','in_progress','ready'), created_at, updated_at |

### lecture_notes
| id, user_id, course_id NULL, title, content_text MEDIUMTEXT, topic_tags_json JSON, created_at, updated_at |

### quizzes
| id, user_id, lecture_note_id, course_id NULL, title, provider, model, prompt_version, status ENUM('ready','failed'), created_at |

### quiz_questions
| id, quiz_id, ordinal, topic, difficulty, stem, options_json, correct_index INT, explanation TEXT |

### quiz_attempts
| id, user_id, quiz_id, started_at, completed_at, score_pct DECIMAL(5,2), correct_count INT, total_count INT |

### attempt_answers
| id, attempt_id, question_id, selected_index INT NULL, is_correct BOOL |

### topic_scores
| id, user_id, course_id NULL, topic VARCHAR(120), attempts INT, correct INT, mastery_pct DECIMAL(5,2), updated_at | UNIQUE(user_id, course_id, topic)

### study_plans
| id, user_id, week_start DATE, generated_at, algorithm_version, user_edited BOOL |

### study_sessions
| id, plan_id, user_id, course_id NULL, title, topic NULL, scheduled_date DATE, start_minute INT, duration_minutes INT, priority_score DECIMAL(10,4), source ENUM('auto','manual'), status ENUM('planned','done','skipped'), sort_order INT |

### recommendation_logs
| id, user_id, facts_json, output_json, provider, model, prompt_version, created_at |

---

## 3. Integrity and retention

- **Hard delete:** refresh tokens expired/revoked purged by job.
- **Soft delete:** users; cascade policy on account deletion: anonymize or hard-delete owned rows (FR-AUTH-011).
- **FK:** ON DELETE CASCADE for child academic rows when parent course deleted **only if** user confirms destructive action; prefer archive.
- **No cross-user FKs** without user_id match (app enforces).

---

## 4. Migrations

- Prefer `prisma migrate` on standard MySQL (Railway/Aiven/self-managed).
- If PlanetScale: use `prisma db push` + branching; set `relationMode` per Prisma MySQL docs; always index FKs.
- Never edit applied migrations; add forward migrations.

---

## 5. Indexes for common queries

- assignments: (user_id, due_at), (user_id, status)
- examinations: (user_id, starts_at)
- quiz_attempts: (user_id, completed_at)
- topic_scores: (user_id, mastery_pct)
