# STUDENTOS — Study Planner Algorithm

**Type:** Deterministic ranking + packing (no LLM required).  
**AI optional:** may suggest titles/copy later; ranking remains code.

---

## 1. Inputs

| Input | Source |
|-------|--------|
| Examinations | `starts_at`, course, prep_minutes |
| Assignments | due_at, estimated_minutes, priority, status≠done |
| Topic weakness | `topic_scores.mastery_pct` low first |
| Available time | `study_hours_per_day` or request override |
| Week window | `weekStart` (user TZ) |

---

## 2. Candidate generation

Create candidates:
- `exam_prep` per upcoming exam (split into sessions by prep_minutes)
- `assignment_work` for open assignments
- `topic_review` for topics with mastery < 70% (configurable)

Each candidate: `{ id, courseId, title, topic?, effortMin, deadlineAt?, kind, weaknessScore }`

---

## 3. Priority score

Normalize components 0–1:

```
score = 0.35 * urgency
      + 0.25 * deadlinePressure
      + 0.25 * weakness
      + 0.15 * assignmentPriority
```

- **urgency:** exam phase — >14d low; 7–14 medium; <7 high; day-of max
- **deadlinePressure:** closer due date → higher; overdue boosted
- **weakness:** `1 - mastery/100`
- **assignmentPriority:** low/med/high map 0.3/0.6/1.0

Algorithm version string: `planner_v1` stored on plan.

---

## 4. Scheduling (pack)

1. Sort candidates by score desc.
2. For each day in week, capacity = availableMinutes.
3. Place next candidate if effort ≤ remaining capacity; else try next day; else split if effort > day capacity (min chunk 25 min).
4. Avoid scheduling over exam start timestamps.
5. Output `study_sessions` with `priority_score`, `sort_order`.

---

## 5. User edits

- Reorder, resize duration, reschedule date, skip, mark done, add manual session.
- Set `user_edited=true`; regenerating prompts confirm overwrite or merge (default: keep manual sessions).

---

## 6. Conflicts

- Overlapping manual times → warn, allow override.
- Zero availability → empty plan + CTA to set hours.
- No candidates → empty state “Add exams/assignments/notes quizzes first”.

---

## 7. Tests

Unit: ranking order fixtures (urgent exam beats distant assignment); packing respects capacity; zero credits/empty inputs; overdue boost; version stamp.

E2E: generate → edit → reload persists.
