import {
  DEFAULT_GPA_POLICY,
  DEFAULT_GRADE_SCALE,
  gpaPolicySchema,
  gradeScaleSchema,
  type GpaPolicy,
  type GradeScale,
} from './types.js';

export function parseGradeScale(raw: unknown): GradeScale {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return DEFAULT_GRADE_SCALE;
  const grades = (raw as { grades?: unknown }).grades;
  if (!Array.isArray(grades) || grades.length === 0) return DEFAULT_GRADE_SCALE;
  const parsed = gradeScaleSchema.safeParse({ ...DEFAULT_GRADE_SCALE, ...raw });
  return parsed.success ? parsed.data : DEFAULT_GRADE_SCALE;
}

export function parseGpaPolicy(raw: unknown): GpaPolicy {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return DEFAULT_GPA_POLICY;
  const parsed = gpaPolicySchema.safeParse({ ...DEFAULT_GPA_POLICY, ...raw });
  return parsed.success ? parsed.data : DEFAULT_GPA_POLICY;
}
