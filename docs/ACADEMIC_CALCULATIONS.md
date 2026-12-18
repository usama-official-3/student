# STUDENTOS — Academic Calculations

**Hard rule:** Deterministic pure functions in `packages/shared`. Backend recomputes for persistence. AI never authoritative.

---

## 1. Configurable grade scale

Stored in `user_settings.grade_scale_json` example:

```json
{
  "scheme": "points",
  "grades": [
    { "label": "A", "points": 4.0, "minPct": 90 },
    { "label": "B", "points": 3.0, "minPct": 80 },
    { "label": "C", "points": 2.0, "minPct": 70 },
    { "label": "D", "points": 1.0, "minPct": 60 },
    { "label": "F", "points": 0.0, "minPct": 0 }
  ],
  "passPointsMin": 1.0
}
```

Also support **direct grade entry** (label → points) without percentages.

`gpa_policy_json` example:

```json
{
  "rounding": { "mode": "half_up", "gpaDecimals": 2 },
  "includeFailing": true,
  "repeatPolicy": "replace",
  "excludeLabels": ["W", "I", "P"],
  "zeroCreditPolicy": "ignore"
}
```

**repeatPolicy:** `replace` (latest counts) | `average` | `include_all`  
**Incomplete/W:** excluded from credit denominator when in `excludeLabels`.

Universities differ — **no universal formula claim**. Defaults documented; user configures.

---

## 2. Semester GPA

Eligible assessments/courses contribute:

\[
GPA = \frac{\sum (credits_i \times points_i)}{\sum credits_i}
\]

over courses with eligible final grade points and credits > 0 (per policy).

**Edge cases:**
- Denominator 0 → return `null` + reason `NO_ELIGIBLE_CREDITS` (do not divide).
- Missing grade → course omitted from GPA until graded (or marked incomplete).
- Rounding applied once at end per policy.

---

## 3. Cumulative CGPA

\[
CGPA = \frac{\sum (semesterCredits_j \times semesterGPA_j)}{\sum semesterCredits_j}
\]

Or equivalently accumulate all eligible course credits/points across semesters (must match policy; document chosen approach: **course-level accumulation** preferred for consistency with repeats).

---

## 4. What-if simulation

Input: hypothetical grade points for ungraded/remaining weight or entire course.  
Output: projected course %, projected semester GPA, projected CGPA, delta vs current.  
Does not mutate DB until user saves.

---

## 5. Attendance

### Percentage

\[
pct = \frac{attended}{held} \times 100
\]

- `held === 0` → `null` / `NO_CLASSES`
- Clamp inputs: `0 ≤ attended ≤ held`
- Round to 1 decimal half-up unless policy overrides

**Excused:** configurable — default excused counts as attended for % (document in UI).

### Threshold risk

| Condition | Level |
|-----------|-------|
| pct ≥ threshold + 5 | `safe` |
| threshold ≤ pct < threshold + 5 | `watch` |
| pct < threshold | `critical` |
| null | `unknown` |

Threshold from settings (default 75.00).

### Bunk budget (max future absences if no new classes yet)

When estimating with *current* held/attended only:

\[
maxMiss = \lfloor attended / (threshold/100) - held \rfloor
\]

If negative → 0. UI must state assumption: “if no additional classes are held.”

### Recovery (classes to attend in a row)

\[
need = \lceil \frac{(T/100)\cdot held - attended}{1 - T/100} \rceil
\]

for threshold \( T \). If \( T \ge 100 \) invalid. If recovery impossible given remaining classes estimate, return `unreachable` with explanation.

Never present estimates as guarantees.

---

## 6. Frontend vs backend

Shared functions: `computeSemesterGpa`, `computeCgpa`, `computeAttendance`, `computeBunkBudget`, `computeRecovery`.  
Unit tests cover: empty, zero credit, exclude W/I, replace repeats, rounding ties, attended>held rejection, threshold edges.

---

## 7. Display

Show formula tooltips / “How calculated” drawer citing user configuration—not a single university regulation as absolute truth.
