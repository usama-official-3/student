import { countdown, isValidTimeZone } from '@studentos/shared';
import { getAuthStore } from '../auth/service.js';
import { AcademicError, getAcademicStore } from './service.js';
import {
  toPublicAssignment,
  toPublicExamination,
  type AssignmentStatus,
  type PublicAssignment,
  type PublicExamination,
} from './types.js';

async function assertCourse(userId: string, courseId: string) {
  const course = await getAcademicStore().getCourse(courseId);
  if (!course || course.userId !== userId) {
    throw new AcademicError('Resource not found', 'NOT_FOUND', 404);
  }
  return course;
}

function notFound(): never {
  throw new AcademicError('Resource not found', 'NOT_FOUND', 404);
}

export async function listAssignmentsForUser(
  userId: string,
  filters: { status?: AssignmentStatus; dueBefore?: string; courseId?: string },
) {
  if (filters.courseId) await assertCourse(userId, filters.courseId);
  const rows = await getAcademicStore().listAssignments(userId, filters);
  return rows.map(toPublicAssignment);
}

export async function getAssignmentForUser(userId: string, id: string): Promise<PublicAssignment> {
  const row = await getAcademicStore().getAssignment(id);
  if (!row || row.userId !== userId) notFound();
  return toPublicAssignment(row);
}

export async function createAssignmentForUser(
  userId: string,
  input: {
    courseId: string;
    title: string;
    description?: string | null;
    dueAt: string;
    estimatedMinutes: number;
    priority: 'low' | 'medium' | 'high';
    status: AssignmentStatus;
  },
) {
  await assertCourse(userId, input.courseId);
  const completedAt = input.status === 'done' ? new Date().toISOString() : null;
  const row = await getAcademicStore().createAssignment({
    userId,
    courseId: input.courseId,
    title: input.title.trim(),
    description: input.description ?? null,
    dueAt: input.dueAt,
    estimatedMinutes: input.estimatedMinutes,
    priority: input.priority,
    status: input.status,
    completedAt,
  });
  const assignment = toPublicAssignment(row);
  void import('../notifications/service.js')
    .then(({ notifyAssignmentCreated }) =>
      notifyAssignmentCreated(userId, assignment.title, assignment.id, assignment.dueAt),
    )
    .catch(() => undefined);
  return assignment;
}

export async function updateAssignmentForUser(
  userId: string,
  id: string,
  input: Partial<{
    courseId: string;
    title: string;
    description: string | null;
    dueAt: string;
    estimatedMinutes: number;
    priority: 'low' | 'medium' | 'high';
    status: AssignmentStatus;
  }>,
) {
  const store = getAcademicStore();
  const existing = await store.getAssignment(id);
  if (!existing || existing.userId !== userId) notFound();
  if (input.courseId) await assertCourse(userId, input.courseId);

  let completedAt: string | null | undefined = undefined;
  if (input.status === 'done' && existing.status !== 'done') {
    completedAt = new Date().toISOString();
  } else if (input.status && input.status !== 'done') {
    completedAt = null;
  }

  const row = await store.updateAssignment(id, {
    ...input,
    title: input.title?.trim(),
    completedAt,
  });
  return toPublicAssignment(row);
}

export async function deleteAssignmentForUser(userId: string, id: string) {
  const row = await getAcademicStore().getAssignment(id);
  if (!row || row.userId !== userId) notFound();
  await getAcademicStore().deleteAssignment(id);
}

export async function listExaminationsForUser(
  userId: string,
  filters: { from?: string; to?: string; courseId?: string },
) {
  if (filters.courseId) await assertCourse(userId, filters.courseId);
  const rows = await getAcademicStore().listExaminations(userId, filters);
  return rows.map(toPublicExamination);
}

export async function getExaminationForUser(userId: string, id: string): Promise<PublicExamination> {
  const row = await getAcademicStore().getExamination(id);
  if (!row || row.userId !== userId) notFound();
  return toPublicExamination(row);
}

export async function createExaminationForUser(
  userId: string,
  input: {
    courseId: string;
    title: string;
    startsAt: string;
    endsAt?: string | null;
    location?: string | null;
    prepMinutes: number;
    prepStatus: 'not_started' | 'in_progress' | 'ready';
  },
) {
  await assertCourse(userId, input.courseId);
  const row = await getAcademicStore().createExamination({
    userId,
    courseId: input.courseId,
    title: input.title.trim(),
    startsAt: input.startsAt,
    endsAt: input.endsAt ?? null,
    location: input.location ?? null,
    prepMinutes: input.prepMinutes,
    prepStatus: input.prepStatus,
  });
  return toPublicExamination(row);
}

export async function updateExaminationForUser(
  userId: string,
  id: string,
  input: Partial<{
    courseId: string;
    title: string;
    startsAt: string;
    endsAt: string | null;
    location: string | null;
    prepMinutes: number;
    prepStatus: 'not_started' | 'in_progress' | 'ready';
  }>,
) {
  const store = getAcademicStore();
  const existing = await store.getExamination(id);
  if (!existing || existing.userId !== userId) notFound();
  if (input.courseId) await assertCourse(userId, input.courseId);
  const row = await store.updateExamination(id, {
    ...input,
    title: input.title?.trim(),
  });
  return toPublicExamination(row);
}

export async function deleteExaminationForUser(userId: string, id: string) {
  const row = await getAcademicStore().getExamination(id);
  if (!row || row.userId !== userId) notFound();
  await getAcademicStore().deleteExamination(id);
}

export async function getCalendarFeed(
  userId: string,
  range: { from: string; to: string },
) {
  if (range.to < range.from) {
    throw new AcademicError('to must be on or after from', 'VALIDATION_ERROR', 400);
  }
  const store = getAcademicStore();
  const timezone = await store.getUserTimezone(userId);
  const [assignments, examinations, courses] = await Promise.all([
    store.listAssignments(userId, { dueBefore: range.to }),
    store.listExaminations(userId, { from: range.from, to: range.to }),
    store.listCourses(userId),
  ]);
  const courseMap = new Map(courses.map((c) => [c.id, c]));

  const assignmentEvents = assignments
    .filter((a) => a.dueAt >= range.from && a.status !== 'cancelled')
    .map((a) => {
      const course = courseMap.get(a.courseId);
      const cd = countdown(a.dueAt);
      return {
        id: a.id,
        type: 'assignment' as const,
        title: a.title,
        courseId: a.courseId,
        courseCode: course?.code ?? null,
        startsAt: a.dueAt,
        endsAt: null,
        status: a.status,
        priority: a.priority,
        countdown: cd,
      };
    });

  const examEvents = examinations.map((e) => {
    const course = courseMap.get(e.courseId);
    const cd = countdown(e.startsAt);
    return {
      id: e.id,
      type: 'exam' as const,
      title: e.title,
      courseId: e.courseId,
      courseCode: course?.code ?? null,
      startsAt: e.startsAt,
      endsAt: e.endsAt,
      location: e.location,
      prepStatus: e.prepStatus,
      countdown: cd,
    };
  });

  const events = [...assignmentEvents, ...examEvents].sort((a, b) =>
    a.startsAt.localeCompare(b.startsAt),
  );

  return { timezone, from: range.from, to: range.to, events };
}

export async function getTimezone(userId: string) {
  return { timezone: await getAcademicStore().getUserTimezone(userId) };
}

export async function updateTimezone(userId: string, timezone: string) {
  if (!isValidTimeZone(timezone)) {
    throw new AcademicError('Invalid IANA timezone', 'VALIDATION_ERROR', 400);
  }
  const saved = await getAcademicStore().setUserTimezone(userId, timezone);
  // Keep /me profile timezone in sync (memory store keeps auth + academic separately).
  await getAuthStore().updateTimezone(userId, saved);
  return { timezone: saved };
}
