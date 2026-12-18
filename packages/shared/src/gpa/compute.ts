import { roundGpa } from './rounding.js';
import { pointsFromLabel, pointsFromPercent, resolveCourseGrade } from './resolve.js';
import type {
  CourseGradeInput,
  CgpaResult,
  GpaPolicy,
  GpaResult,
  GradeScale,
  ResolvedCourseGrade,
  SimulateCourseOverride,
  SimulateResult,
} from './types.js';
import { DEFAULT_GPA_POLICY, DEFAULT_GRADE_SCALE } from './types.js';

function finalize(
  resolved: ResolvedCourseGrade[],
  policy: GpaPolicy,
): Omit<GpaResult, 'courses'> & { courses: ResolvedCourseGrade[] } {
  const eligible = resolved.filter((c) => c.eligible && c.points !== null);
  let qualityPoints = 0;
  let credits = 0;
  for (const course of eligible) {
    qualityPoints += course.credits * (course.points as number);
    credits += course.credits;
  }
  if (credits <= 0) {
    return {
      gpa: null,
      qualityPoints: 0,
      credits: 0,
      reason: 'NO_ELIGIBLE_CREDITS',
      courses: resolved,
    };
  }
  const raw = qualityPoints / credits;
  return {
    gpa: roundGpa(raw, policy.rounding.gpaDecimals, policy.rounding.mode),
    qualityPoints: roundGpa(qualityPoints, 4, 'half_up'),
    credits: roundGpa(credits, 2, 'half_up'),
    courses: resolved,
  };
}

export function computeSemesterGpa(
  courses: CourseGradeInput[],
  scale: GradeScale = DEFAULT_GRADE_SCALE,
  policy: GpaPolicy = DEFAULT_GPA_POLICY,
  semesterId?: string,
): GpaResult {
  const scoped = semesterId ? courses.filter((c) => c.semesterId === semesterId) : courses;
  const resolved = scoped.map((c) => resolveCourseGrade(c, scale, policy));
  const result = finalize(resolved, policy);
  return result;
}

function applyRepeatPolicy(
  resolved: ResolvedCourseGrade[],
  courses: CourseGradeInput[],
  policy: GpaPolicy,
): ResolvedCourseGrade[] {
  if (policy.repeatPolicy === 'include_all') {
    return resolved;
  }

  const byCode = new Map<string, ResolvedCourseGrade[]>();
  for (const row of resolved) {
    const key = row.code.trim().toUpperCase();
    const list = byCode.get(key) ?? [];
    list.push(row);
    byCode.set(key, list);
  }

  const courseMeta = new Map(courses.map((c) => [c.id, c]));
  const kept = new Set<string>();

  for (const [, group] of byCode) {
    const eligibleGroup = group.filter((g) => g.eligible && g.points !== null);
    if (eligibleGroup.length <= 1) {
      for (const g of group) kept.add(g.courseId);
      continue;
    }

    if (policy.repeatPolicy === 'replace') {
      const sorted = [...eligibleGroup].sort((a, b) => {
        const aEnd = courseMeta.get(a.courseId)?.semesterEndDate ?? '';
        const bEnd = courseMeta.get(b.courseId)?.semesterEndDate ?? '';
        return bEnd.localeCompare(aEnd);
      });
      const winner = sorted[0]!;
      for (const g of group) {
        if (g.courseId === winner.courseId || !g.eligible) kept.add(g.courseId);
      }
      continue;
    }

    // average: synthesize one virtual row — mark individuals ineligible except first, store avg on first
    const avgPoints =
      eligibleGroup.reduce((sum, g) => sum + (g.points as number), 0) / eligibleGroup.length;
    const avgCredits =
      eligibleGroup.reduce((sum, g) => sum + g.credits, 0) / eligibleGroup.length;
    const first = eligibleGroup[0]!;
    for (const g of group) {
      if (g.courseId === first.courseId) {
        kept.add(g.courseId);
      } else if (!g.eligible) {
        kept.add(g.courseId);
      }
    }
    first.points = avgPoints;
    first.credits = avgCredits;
    first.reason = 'REPEAT_AVERAGE';
  }

  return resolved.map((row) => {
    if (kept.has(row.courseId)) return row;
    if (!row.eligible) return row;
    return { ...row, eligible: false, reason: 'REPEAT_REPLACED' };
  });
}

export function computeCgpa(
  courses: CourseGradeInput[],
  scale: GradeScale = DEFAULT_GRADE_SCALE,
  policy: GpaPolicy = DEFAULT_GPA_POLICY,
): CgpaResult {
  const resolved = courses.map((c) => resolveCourseGrade(c, scale, policy));
  const afterRepeats = applyRepeatPolicy(resolved, courses, policy);
  const result = finalize(afterRepeats, policy);
  return {
    cgpa: result.gpa,
    qualityPoints: result.qualityPoints,
    credits: result.credits,
    reason: result.reason,
    courses: result.courses,
  };
}

function applyOverrides(
  courses: CourseGradeInput[],
  overrides: SimulateCourseOverride[],
  scale: GradeScale,
): CourseGradeInput[] {
  const map = new Map(overrides.map((o) => [o.courseId, o]));
  return courses.map((course) => {
    const override = map.get(course.id);
    if (!override) return course;

    let points = override.gradePoints ?? null;
    let label = override.gradeLabel ?? null;
    if (points === null && label) {
      points = pointsFromLabel(label, scale);
    }
    if (points === null && override.percent !== undefined) {
      const mapped = pointsFromPercent(override.percent, scale);
      points = mapped.points;
      label = label ?? mapped.label;
    }
    if (points === null) return course;

    return {
      ...course,
      assessments: [
        {
          id: `sim-${course.id}`,
          title: 'What-if final',
          type: 'final',
          weightPct: 100,
          maxScore: 100,
          score: null,
          gradeLabel: label,
          gradePoints: points,
          isExcluded: false,
        },
      ],
    };
  });
}

export function simulateGpa(input: {
  courses: CourseGradeInput[];
  semesterId: string;
  overrides: SimulateCourseOverride[];
  scale?: GradeScale;
  policy?: GpaPolicy;
}): SimulateResult {
  const scale = input.scale ?? DEFAULT_GRADE_SCALE;
  const policy = input.policy ?? DEFAULT_GPA_POLICY;

  const currentSemester = computeSemesterGpa(input.courses, scale, policy, input.semesterId);
  const currentCgpa = computeCgpa(input.courses, scale, policy);

  const projectedCourses = applyOverrides(input.courses, input.overrides, scale);
  const projectedSemester = computeSemesterGpa(
    projectedCourses,
    scale,
    policy,
    input.semesterId,
  );
  const projectedCgpa = computeCgpa(projectedCourses, scale, policy);

  const deltaSem =
    currentSemester.gpa !== null && projectedSemester.gpa !== null
      ? roundGpa(projectedSemester.gpa - currentSemester.gpa, policy.rounding.gpaDecimals)
      : projectedSemester.gpa !== null && currentSemester.gpa === null
        ? projectedSemester.gpa
        : null;
  const deltaCgpa =
    currentCgpa.cgpa !== null && projectedCgpa.cgpa !== null
      ? roundGpa(projectedCgpa.cgpa - currentCgpa.cgpa, policy.rounding.gpaDecimals)
      : projectedCgpa.cgpa !== null && currentCgpa.cgpa === null
        ? projectedCgpa.cgpa
        : null;

  return {
    current: { semesterGpa: currentSemester, cgpa: currentCgpa },
    projected: { semesterGpa: projectedSemester, cgpa: projectedCgpa },
    delta: { semesterGpa: deltaSem, cgpa: deltaCgpa },
  };
}
