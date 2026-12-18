import { z } from 'zod';

export const gradeBandSchema = z.object({
  label: z.string().min(1).max(16),
  points: z.number().min(0).max(4.5),
  minPct: z.number().min(0).max(100),
});

export const gradeScaleSchema = z.object({
  scheme: z.enum(['points', 'percent']).default('points'),
  grades: z.array(gradeBandSchema).min(1),
  passPointsMin: z.number().min(0).default(1),
});

export type GradeBand = z.infer<typeof gradeBandSchema>;
export type GradeScale = z.infer<typeof gradeScaleSchema>;

export const gpaPolicySchema = z.object({
  rounding: z
    .object({
      mode: z.enum(['half_up', 'bankers']).default('half_up'),
      gpaDecimals: z.number().int().min(0).max(4).default(2),
    })
    .default({ mode: 'half_up', gpaDecimals: 2 }),
  includeFailing: z.boolean().default(true),
  repeatPolicy: z.enum(['replace', 'average', 'include_all']).default('replace'),
  excludeLabels: z.array(z.string()).default(['W', 'I', 'P']),
  zeroCreditPolicy: z.enum(['ignore', 'include']).default('ignore'),
});

export type GpaPolicy = z.infer<typeof gpaPolicySchema>;

export const DEFAULT_GRADE_SCALE: GradeScale = {
  scheme: 'points',
  grades: [
    { label: 'A', points: 4.0, minPct: 90 },
    { label: 'B', points: 3.0, minPct: 80 },
    { label: 'C', points: 2.0, minPct: 70 },
    { label: 'D', points: 1.0, minPct: 60 },
    { label: 'F', points: 0.0, minPct: 0 },
  ],
  passPointsMin: 1.0,
};

export const DEFAULT_GPA_POLICY: GpaPolicy = {
  rounding: { mode: 'half_up', gpaDecimals: 2 },
  includeFailing: true,
  repeatPolicy: 'replace',
  excludeLabels: ['W', 'I', 'P'],
  zeroCreditPolicy: 'ignore',
};

export type AssessmentGradeInput = {
  id: string;
  title: string;
  type: string;
  weightPct: number;
  maxScore: number;
  score: number | null;
  gradeLabel: string | null;
  gradePoints: number | null;
  isExcluded: boolean;
};

export type CourseGradeInput = {
  id: string;
  code: string;
  name?: string;
  credits: number;
  semesterId: string;
  /** ISO date used for repeat “latest” selection */
  semesterEndDate?: string;
  status: string;
  assessments: AssessmentGradeInput[];
};

export type ResolvedCourseGrade = {
  courseId: string;
  code: string;
  credits: number;
  semesterId: string;
  eligible: boolean;
  reason?: string;
  points: number | null;
  label: string | null;
  percent: number | null;
};

export type GpaResult = {
  gpa: number | null;
  qualityPoints: number;
  credits: number;
  reason?: 'NO_ELIGIBLE_CREDITS';
  courses: ResolvedCourseGrade[];
};

export type CgpaResult = {
  cgpa: number | null;
  qualityPoints: number;
  credits: number;
  reason?: 'NO_ELIGIBLE_CREDITS';
  courses: ResolvedCourseGrade[];
};

export type SimulateCourseOverride = {
  courseId: string;
  /** Hypothetical letter or points for the whole course */
  gradeLabel?: string;
  gradePoints?: number;
  percent?: number;
};

export type SimulateResult = {
  current: { semesterGpa: GpaResult; cgpa: CgpaResult };
  projected: { semesterGpa: GpaResult; cgpa: CgpaResult };
  delta: {
    semesterGpa: number | null;
    cgpa: number | null;
  };
};
