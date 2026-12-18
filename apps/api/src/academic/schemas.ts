import { z } from 'zod';

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');

export const createSemesterSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    startDate: dateOnly,
    endDate: dateOnly,
    activate: z.boolean().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.endDate < val.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'endDate must be on or after startDate',
        path: ['endDate'],
      });
    }
  });

export const updateSemesterSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    startDate: dateOnly.optional(),
    endDate: dateOnly.optional(),
    status: z.enum(['active', 'archived']).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.startDate && val.endDate && val.endDate < val.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'endDate must be on or after startDate',
        path: ['endDate'],
      });
    }
  });

export const createCourseSchema = z.object({
  semesterId: z.string().min(1),
  code: z.string().trim().min(1).max(32),
  name: z.string().trim().min(1).max(200),
  credits: z.coerce.number().positive().max(99.99),
  color: z
    .string()
    .trim()
    .max(32)
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'color must be hex')
    .optional()
    .nullable(),
  gradingOverrideJson: z.unknown().optional().nullable(),
});

export const updateCourseSchema = z.object({
  semesterId: z.string().min(1).optional(),
  code: z.string().trim().min(1).max(32).optional(),
  name: z.string().trim().min(1).max(200).optional(),
  credits: z.coerce.number().positive().max(99.99).optional(),
  color: z
    .string()
    .trim()
    .max(32)
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'color must be hex')
    .optional()
    .nullable(),
  status: z.enum(['active', 'archived', 'dropped']).optional(),
  gradingOverrideJson: z.unknown().optional().nullable(),
});

export const deleteSemesterSchema = z.object({
  force: z.boolean().optional(),
});

const assessmentType = z.enum([
  'quiz',
  'midterm',
  'final',
  'assignment',
  'project',
  'exam',
  'other',
]);

export const createAssessmentSchema = z.object({
  title: z.string().trim().min(1).max(200),
  type: assessmentType.default('other'),
  weightPct: z.coerce.number().min(0).max(100),
  maxScore: z.coerce.number().positive().max(999999),
  score: z.coerce.number().min(0).max(999999).optional().nullable(),
  gradeLabel: z.string().trim().max(16).optional().nullable(),
  gradePoints: z.coerce.number().min(0).max(4.5).optional().nullable(),
  isExcluded: z.boolean().optional(),
  dueAt: z.string().datetime().optional().nullable(),
});

export const updateAssessmentSchema = createAssessmentSchema.partial();

export const simulateGpaSchema = z.object({
  semesterId: z.string().min(1),
  overrides: z
    .array(
      z.object({
        courseId: z.string().min(1),
        gradeLabel: z.string().trim().max(16).optional(),
        gradePoints: z.coerce.number().min(0).max(4.5).optional(),
        percent: z.coerce.number().min(0).max(100).optional(),
      }),
    )
    .default([]),
});

export const updateGradeSettingsSchema = z.object({
  gradeScale: z.unknown().optional(),
  gpaPolicy: z.unknown().optional(),
});

export const upsertAttendanceSchema = z
  .object({
    classesHeld: z.coerce.number().int().min(0),
    classesAttended: z.coerce.number().int().min(0),
    remainingClasses: z.coerce.number().int().min(0).optional().nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.classesAttended > val.classesHeld) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'classesAttended cannot exceed classesHeld',
        path: ['classesAttended'],
      });
    }
  });

export const createAttendanceSessionSchema = z.object({
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(['present', 'absent', 'late', 'excused']),
  note: z.string().max(500).optional().nullable(),
  syncAggregate: z.boolean().optional(),
});

export const updateAttendanceThresholdSchema = z.object({
  thresholdPct: z.coerce.number().min(1).max(99.99),
});

const isoDateTime = z.string().datetime({ offset: true }).or(z.string().datetime());

export const createAssignmentSchema = z.object({
  courseId: z.string().min(1),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional().nullable(),
  dueAt: isoDateTime,
  estimatedMinutes: z.coerce.number().int().min(1).max(10080),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  status: z.enum(['todo', 'in_progress', 'done', 'cancelled']).default('todo'),
});

export const updateAssignmentSchema = createAssignmentSchema.partial();

export const createExaminationSchema = z
  .object({
    courseId: z.string().min(1),
    title: z.string().trim().min(1).max(200),
    startsAt: isoDateTime,
    endsAt: isoDateTime.optional().nullable(),
    location: z.string().trim().max(200).optional().nullable(),
    prepMinutes: z.coerce.number().int().min(0).max(10080).default(0),
    prepStatus: z.enum(['not_started', 'in_progress', 'ready']).default('not_started'),
  })
  .superRefine((val, ctx) => {
    if (val.endsAt && val.endsAt < val.startsAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'endsAt must be on or after startsAt',
        path: ['endsAt'],
      });
    }
  });

export const updateExaminationSchema = z
  .object({
    courseId: z.string().min(1).optional(),
    title: z.string().trim().min(1).max(200).optional(),
    startsAt: isoDateTime.optional(),
    endsAt: isoDateTime.optional().nullable(),
    location: z.string().trim().max(200).optional().nullable(),
    prepMinutes: z.coerce.number().int().min(0).max(10080).optional(),
    prepStatus: z.enum(['not_started', 'in_progress', 'ready']).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.startsAt && val.endsAt && val.endsAt < val.startsAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'endsAt must be on or after startsAt',
        path: ['endsAt'],
      });
    }
  });

export const updateTimezoneSchema = z.object({
  timezone: z.string().min(1).max(64),
});

export const updateDashboardPrefsSchema = z.object({
  showGpa: z.boolean().optional(),
  showAttendance: z.boolean().optional(),
  showDeadlines: z.boolean().optional(),
  showRisks: z.boolean().optional(),
  upcomingDays: z.number().int().min(1).max(60).optional(),
});

export const createNoteSchema = z.object({
  courseId: z.string().min(1).nullable().optional(),
  title: z.string().trim().min(1).max(200),
  contentText: z.string().min(1).max(200_000),
  topicTags: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
});

export const updateNoteSchema = z.object({
  courseId: z.string().min(1).nullable().optional(),
  title: z.string().trim().min(1).max(200).optional(),
  contentText: z.string().min(1).max(200_000).optional(),
  topicTags: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
});

export const generateQuizSchema = z.object({
  questionCount: z.number().int().min(1).max(15).default(5),
  difficulty: z.enum(['easy', 'medium', 'hard', 'mixed']).optional(),
});

export const submitAttemptSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedIndex: z.number().int().min(0).max(3).nullable(),
      }),
    )
    .min(1),
});

export const generatePlanSchema = z.object({
  weekStart: dateOnly,
  availableMinutesPerDay: z.number().int().min(0).max(24 * 60).optional(),
});

export const updateSessionSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  topic: z.string().trim().min(1).max(120).nullable().optional(),
  scheduledDate: dateOnly.optional(),
  startMinute: z.number().int().min(0).max(24 * 60 - 1).optional(),
  durationMinutes: z.number().int().min(5).max(8 * 60).optional(),
  status: z.enum(['planned', 'done', 'skipped']).optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const createManualSessionSchema = z.object({
  title: z.string().trim().min(1).max(200),
  topic: z.string().trim().min(1).max(120).nullable().optional(),
  scheduledDate: dateOnly,
  startMinute: z.number().int().min(0).max(24 * 60 - 1).default(9 * 60),
  durationMinutes: z.number().int().min(5).max(8 * 60).default(45),
  courseId: z.string().min(1).nullable().optional(),
});
