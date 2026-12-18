import { roundHalfUp } from './rounding.js';
import type {
  AssessmentGradeInput,
  CourseGradeInput,
  GradeScale,
  GpaPolicy,
  ResolvedCourseGrade,
} from './types.js';

export function pointsFromPercent(percent: number, scale: GradeScale): { points: number; label: string } {
  const sorted = [...scale.grades].sort((a, b) => b.minPct - a.minPct);
  for (const band of sorted) {
    if (percent + Number.EPSILON >= band.minPct) {
      return { points: band.points, label: band.label };
    }
  }
  const last = sorted[sorted.length - 1]!;
  return { points: last.points, label: last.label };
}

export function pointsFromLabel(label: string, scale: GradeScale): number | null {
  const found = scale.grades.find((g) => g.label.toUpperCase() === label.trim().toUpperCase());
  return found ? found.points : null;
}

export function computeAssessmentPercent(assessments: AssessmentGradeInput[]): number | null {
  const scored = assessments.filter(
    (a) => !a.isExcluded && a.score !== null && a.maxScore > 0 && a.weightPct > 0,
  );
  if (scored.length === 0) return null;
  let earned = 0;
  let weightSum = 0;
  for (const a of scored) {
    const ratio = Math.min(1, Math.max(0, (a.score as number) / a.maxScore));
    earned += ratio * a.weightPct;
    weightSum += a.weightPct;
  }
  if (weightSum <= 0) return null;
  return roundHalfUp((earned / weightSum) * 100, 2);
}

function finalAssessment(assessments: AssessmentGradeInput[]): AssessmentGradeInput | undefined {
  const finals = assessments.filter((a) => !a.isExcluded && a.type.toLowerCase() === 'final');
  return finals.at(-1);
}

export function resolveCourseGrade(
  course: CourseGradeInput,
  scale: GradeScale,
  policy: GpaPolicy,
): ResolvedCourseGrade {
  const base: ResolvedCourseGrade = {
    courseId: course.id,
    code: course.code,
    credits: course.credits,
    semesterId: course.semesterId,
    eligible: false,
    points: null,
    label: null,
    percent: null,
  };

  if (course.status === 'dropped') {
    return { ...base, reason: 'DROPPED' };
  }

  if (course.credits <= 0 && policy.zeroCreditPolicy === 'ignore') {
    return { ...base, reason: 'ZERO_CREDITS' };
  }

  const final = finalAssessment(course.assessments);
  if (final) {
    if (final.gradePoints !== null && Number.isFinite(final.gradePoints)) {
      const label =
        final.gradeLabel ??
        scale.grades.find((g) => g.points === final.gradePoints)?.label ??
        null;
      if (label && policy.excludeLabels.map((l) => l.toUpperCase()).includes(label.toUpperCase())) {
        return { ...base, label, reason: 'EXCLUDED_LABEL' };
      }
      if (!policy.includeFailing && final.gradePoints < scale.passPointsMin) {
        return {
          ...base,
          points: final.gradePoints,
          label,
          reason: 'FAILING_EXCLUDED',
        };
      }
      return {
        ...base,
        eligible: true,
        points: final.gradePoints,
        label,
        percent: null,
      };
    }
    if (final.gradeLabel) {
      if (policy.excludeLabels.map((l) => l.toUpperCase()).includes(final.gradeLabel.toUpperCase())) {
        return { ...base, label: final.gradeLabel, reason: 'EXCLUDED_LABEL' };
      }
      const points = pointsFromLabel(final.gradeLabel, scale);
      if (points === null) {
        return { ...base, label: final.gradeLabel, reason: 'UNKNOWN_LABEL' };
      }
      if (!policy.includeFailing && points < scale.passPointsMin) {
        return { ...base, points, label: final.gradeLabel, reason: 'FAILING_EXCLUDED' };
      }
      return { ...base, eligible: true, points, label: final.gradeLabel, percent: null };
    }
  }

  const percent = computeAssessmentPercent(course.assessments);
  if (percent === null) {
    return { ...base, reason: 'MISSING_GRADE' };
  }

  const mapped = pointsFromPercent(percent, scale);
  if (policy.excludeLabels.map((l) => l.toUpperCase()).includes(mapped.label.toUpperCase())) {
    return { ...base, percent, label: mapped.label, reason: 'EXCLUDED_LABEL' };
  }
  if (!policy.includeFailing && mapped.points < scale.passPointsMin) {
    return {
      ...base,
      percent,
      points: mapped.points,
      label: mapped.label,
      reason: 'FAILING_EXCLUDED',
    };
  }

  return {
    ...base,
    eligible: true,
    percent,
    points: mapped.points,
    label: mapped.label,
  };
}
