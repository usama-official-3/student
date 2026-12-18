import { resolveAuthStoreMode } from '../config.js';
import { MemoryAcademicStore } from './memoryStore.js';
import { PrismaAcademicStore } from './prismaStore.js';
import type { AcademicStore } from './store.js';
import {
  toPublicAssessment,
  toPublicCourse,
  toPublicSemester,
  type PublicAssessment,
  type PublicCourse,
  type PublicSemester,
} from './types.js';

export class AcademicError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number,
  ) {
    super(message);
  }
}

let storeSingleton: AcademicStore | null = null;
let memoryStore: MemoryAcademicStore | null = null;

export function getAcademicStore(): AcademicStore {
  if (storeSingleton) return storeSingleton;
  if (resolveAuthStoreMode() === 'memory') {
    memoryStore = new MemoryAcademicStore();
    storeSingleton = memoryStore;
  } else {
    storeSingleton = new PrismaAcademicStore();
  }
  return storeSingleton;
}

export function resetAcademicStoreForTests(store?: AcademicStore): void {
  storeSingleton = store ?? null;
  memoryStore = store instanceof MemoryAcademicStore ? store : null;
}

function notFound(): never {
  throw new AcademicError('Resource not found', 'NOT_FOUND', 404);
}

export async function listSemesters(userId: string): Promise<PublicSemester[]> {
  const rows = await getAcademicStore().listSemesters(userId);
  return rows.map(toPublicSemester);
}

export async function getSemesterForUser(userId: string, id: string): Promise<PublicSemester> {
  const row = await getAcademicStore().getSemester(id);
  if (!row || row.userId !== userId) notFound();
  return toPublicSemester(row);
}

export async function createSemester(
  userId: string,
  input: { name: string; startDate: string; endDate: string; activate?: boolean },
): Promise<PublicSemester> {
  const store = getAcademicStore();
  const activate = input.activate ?? false;
  if (activate) {
    await store.deactivateAllSemesters(userId);
  }
  const existing = await store.listSemesters(userId);
  const shouldActivate = activate || existing.length === 0;
  if (shouldActivate && !activate) {
    await store.deactivateAllSemesters(userId);
  }
  const row = await store.createSemester({
    userId,
    name: input.name,
    startDate: input.startDate,
    endDate: input.endDate,
    isActive: shouldActivate,
    status: 'active',
  });
  const semester = toPublicSemester(row);
  void import('../notifications/service.js')
    .then(({ notifySemesterCreated }) => notifySemesterCreated(userId, semester.name, semester.id))
    .catch(() => undefined);
  return semester;
}

export async function updateSemester(
  userId: string,
  id: string,
  input: {
    name?: string;
    startDate?: string;
    endDate?: string;
    status?: 'active' | 'archived';
  },
): Promise<PublicSemester> {
  const store = getAcademicStore();
  const row = await store.getSemester(id);
  if (!row || row.userId !== userId) notFound();

  const startDate = input.startDate ?? row.startDate;
  const endDate = input.endDate ?? row.endDate;
  if (endDate < startDate) {
    throw new AcademicError('endDate must be on or after startDate', 'VALIDATION_ERROR', 400);
  }

  const nextStatus = input.status ?? row.status;
  const patch = {
    name: input.name,
    startDate: input.startDate,
    endDate: input.endDate,
    status: nextStatus,
    isActive: nextStatus === 'archived' ? false : undefined,
  };

  const updated = await store.updateSemester(id, patch);
  return toPublicSemester(updated);
}

export async function activateSemester(userId: string, id: string): Promise<PublicSemester> {
  const store = getAcademicStore();
  const row = await store.getSemester(id);
  if (!row || row.userId !== userId) notFound();
  if (row.status === 'archived') {
    throw new AcademicError('Cannot activate an archived semester', 'CONFLICT', 409);
  }
  await store.deactivateAllSemesters(userId);
  const updated = await store.updateSemester(id, { isActive: true, status: 'active' });
  return toPublicSemester(updated);
}

/**
 * Safe delete: archives by default.
 * With force=true, archives child courses then archives semester.
 * Hard-deletes only when the semester has zero courses.
 */
export async function deleteSemester(
  userId: string,
  id: string,
  options: { force?: boolean } = {},
): Promise<{ archived: boolean; deleted: boolean }> {
  const store = getAcademicStore();
  const row = await store.getSemester(id);
  if (!row || row.userId !== userId) notFound();

  const courseCount = await store.countCoursesInSemester(id);
  if (courseCount === 0) {
    await store.deleteSemester(id);
    return { archived: false, deleted: true };
  }

  if (!options.force) {
    throw new AcademicError(
      'Semester has courses. Confirm force archive to archive courses and semester.',
      'CONFIRM_REQUIRED',
      409,
    );
  }

  await store.archiveCoursesInSemester(id);
  await store.updateSemester(id, { status: 'archived', isActive: false });
  return { archived: true, deleted: false };
}

export async function listCourses(userId: string, semesterId?: string): Promise<PublicCourse[]> {
  if (semesterId) {
    const semester = await getAcademicStore().getSemester(semesterId);
    if (!semester || semester.userId !== userId) notFound();
  }
  const rows = await getAcademicStore().listCourses(userId, semesterId);
  return rows.map(toPublicCourse);
}

export async function getCourseForUser(userId: string, id: string): Promise<PublicCourse> {
  const row = await getAcademicStore().getCourse(id);
  if (!row || row.userId !== userId) notFound();
  return toPublicCourse(row);
}

export async function createCourse(
  userId: string,
  input: {
    semesterId: string;
    code: string;
    name: string;
    credits: number;
    color?: string | null;
    gradingOverrideJson?: unknown | null;
  },
): Promise<PublicCourse> {
  const store = getAcademicStore();
  const semester = await store.getSemester(input.semesterId);
  if (!semester || semester.userId !== userId) notFound();
  if (semester.status === 'archived') {
    throw new AcademicError('Cannot add courses to an archived semester', 'CONFLICT', 409);
  }

  const row = await store.createCourse({
    userId,
    semesterId: input.semesterId,
    code: input.code.trim().toUpperCase(),
    name: input.name.trim(),
    credits: input.credits,
    color: input.color ?? null,
    status: 'active',
    gradingOverrideJson: input.gradingOverrideJson ?? null,
  });
  const course = toPublicCourse(row);
  void import('../notifications/service.js')
    .then(({ notifyCourseCreated }) =>
      notifyCourseCreated(userId, course.name, course.code, course.id),
    )
    .catch(() => undefined);
  return course;
}

export async function updateCourse(
  userId: string,
  id: string,
  input: {
    semesterId?: string;
    code?: string;
    name?: string;
    credits?: number;
    color?: string | null;
    status?: 'active' | 'archived' | 'dropped';
    gradingOverrideJson?: unknown | null;
  },
): Promise<PublicCourse> {
  const store = getAcademicStore();
  const row = await store.getCourse(id);
  if (!row || row.userId !== userId) notFound();

  if (input.semesterId && input.semesterId !== row.semesterId) {
    const semester = await store.getSemester(input.semesterId);
    if (!semester || semester.userId !== userId) notFound();
    if (semester.status === 'archived') {
      throw new AcademicError('Cannot move course to an archived semester', 'CONFLICT', 409);
    }
  }

  const updated = await store.updateCourse(id, {
    semesterId: input.semesterId,
    code: input.code ? input.code.trim().toUpperCase() : undefined,
    name: input.name?.trim(),
    credits: input.credits,
    color: input.color,
    status: input.status,
    gradingOverrideJson: input.gradingOverrideJson,
  });
  return toPublicCourse(updated);
}

export async function deleteCourse(userId: string, id: string): Promise<void> {
  const store = getAcademicStore();
  const row = await store.getCourse(id);
  if (!row || row.userId !== userId) notFound();
  await store.deleteCourse(id);
}

export async function listAssessments(userId: string, courseId: string): Promise<PublicAssessment[]> {
  const store = getAcademicStore();
  const course = await store.getCourse(courseId);
  if (!course || course.userId !== userId) notFound();
  const rows = await store.listAssessments(userId, courseId);
  return rows.map(toPublicAssessment);
}

export async function createAssessment(
  userId: string,
  courseId: string,
  input: {
    title: string;
    type: string;
    weightPct: number;
    maxScore: number;
    score?: number | null;
    gradeLabel?: string | null;
    gradePoints?: number | null;
    isExcluded?: boolean;
    dueAt?: string | null;
  },
): Promise<PublicAssessment> {
  const store = getAcademicStore();
  const course = await store.getCourse(courseId);
  if (!course || course.userId !== userId) notFound();
  if (input.score !== null && input.score !== undefined && input.score > input.maxScore) {
    throw new AcademicError('score cannot exceed maxScore', 'VALIDATION_ERROR', 400);
  }
  const row = await store.createAssessment({
    userId,
    courseId,
    title: input.title.trim(),
    type: input.type,
    weightPct: input.weightPct,
    maxScore: input.maxScore,
    score: input.score ?? null,
    gradeLabel: input.gradeLabel ?? null,
    gradePoints: input.gradePoints ?? null,
    isExcluded: input.isExcluded ?? false,
    dueAt: input.dueAt ?? null,
  });
  return toPublicAssessment(row);
}

export async function updateAssessment(
  userId: string,
  id: string,
  input: {
    title?: string;
    type?: string;
    weightPct?: number;
    maxScore?: number;
    score?: number | null;
    gradeLabel?: string | null;
    gradePoints?: number | null;
    isExcluded?: boolean;
    dueAt?: string | null;
  },
): Promise<PublicAssessment> {
  const store = getAcademicStore();
  const row = await store.getAssessment(id);
  if (!row || row.userId !== userId) notFound();
  const maxScore = input.maxScore ?? row.maxScore;
  const score = input.score === undefined ? row.score : input.score;
  if (score !== null && score > maxScore) {
    throw new AcademicError('score cannot exceed maxScore', 'VALIDATION_ERROR', 400);
  }
  const updated = await store.updateAssessment(id, {
    title: input.title?.trim(),
    type: input.type,
    weightPct: input.weightPct,
    maxScore: input.maxScore,
    score: input.score,
    gradeLabel: input.gradeLabel,
    gradePoints: input.gradePoints,
    isExcluded: input.isExcluded,
    dueAt: input.dueAt,
  });
  return toPublicAssessment(updated);
}

export async function deleteAssessment(userId: string, id: string): Promise<void> {
  const store = getAcademicStore();
  const row = await store.getAssessment(id);
  if (!row || row.userId !== userId) notFound();
  await store.deleteAssessment(id);
}

export async function getGradeSettings(userId: string) {
  const store = getAcademicStore();
  return store.getUserGradeSettings(userId);
}

export async function updateGradeSettings(
  userId: string,
  input: { gradeScaleJson?: unknown; gpaPolicyJson?: unknown },
) {
  return getAcademicStore().updateUserGradeSettings(userId, input);
}
