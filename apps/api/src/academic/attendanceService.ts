import {
  aggregateSessions,
  computeAttendance,
  type AttendanceResult,
} from '@studentos/shared';
import { AcademicError, getAcademicStore } from './service.js';
import {
  toPublicAttendanceRecord,
  toPublicAttendanceSession,
  type PublicAttendanceRecord,
  type PublicAttendanceSession,
} from './types.js';

async function assertCourseOwner(userId: string, courseId: string) {
  const course = await getAcademicStore().getCourse(courseId);
  if (!course || course.userId !== userId) {
    throw new AcademicError('Resource not found', 'NOT_FOUND', 404);
  }
  return course;
}

export async function getCourseAttendance(userId: string, courseId: string) {
  await assertCourseOwner(userId, courseId);
  const store = getAcademicStore();
  const record = await store.getAttendanceRecord(courseId);
  const thresholdPct = await store.getAttendanceThreshold(userId);
  const insight = computeAttendance({
    classesHeld: record?.classesHeld ?? 0,
    classesAttended: record?.classesAttended ?? 0,
    thresholdPct,
  });
  return {
    record: record ? toPublicAttendanceRecord(record) : null,
    insight,
    thresholdPct,
  };
}

export async function putCourseAttendance(
  userId: string,
  courseId: string,
  input: { classesHeld: number; classesAttended: number; remainingClasses?: number | null },
) {
  await assertCourseOwner(userId, courseId);
  const store = getAcademicStore();
  const record = await store.upsertAttendanceRecord({
    userId,
    courseId,
    classesHeld: input.classesHeld,
    classesAttended: input.classesAttended,
  });
  const thresholdPct = await store.getAttendanceThreshold(userId);
  const insight = computeAttendance({
    classesHeld: record.classesHeld,
    classesAttended: record.classesAttended,
    thresholdPct,
    remainingClasses: input.remainingClasses,
  });
  return { record: toPublicAttendanceRecord(record), insight, thresholdPct };
}

export async function listCourseSessions(userId: string, courseId: string) {
  await assertCourseOwner(userId, courseId);
  const sessions = await getAcademicStore().listAttendanceSessions(userId, courseId);
  return sessions.map(toPublicAttendanceSession);
}

export async function addCourseSession(
  userId: string,
  courseId: string,
  input: {
    sessionDate: string;
    status: string;
    note?: string | null;
    syncAggregate?: boolean;
  },
): Promise<{
  session: PublicAttendanceSession;
  record: PublicAttendanceRecord | null;
  insight: AttendanceResult;
}> {
  await assertCourseOwner(userId, courseId);
  const store = getAcademicStore();
  const session = await store.createAttendanceSession({
    userId,
    courseId,
    sessionDate: input.sessionDate,
    status: input.status,
    note: input.note ?? null,
  });

  let record = await store.getAttendanceRecord(courseId);
  if (input.syncAggregate !== false) {
    const sessions = await store.listAttendanceSessions(userId, courseId);
    const agg = aggregateSessions(sessions);
    record = await store.upsertAttendanceRecord({
      userId,
      courseId,
      classesHeld: agg.classesHeld,
      classesAttended: agg.classesAttended,
    });
  }

  const thresholdPct = await store.getAttendanceThreshold(userId);
  const insight = computeAttendance({
    classesHeld: record?.classesHeld ?? 0,
    classesAttended: record?.classesAttended ?? 0,
    thresholdPct,
  });

  return {
    session: toPublicAttendanceSession(session),
    record: record ? toPublicAttendanceRecord(record) : null,
    insight,
  };
}

export async function getAttendanceInsights(userId: string) {
  const store = getAcademicStore();
  const [courses, records, thresholdPct] = await Promise.all([
    store.listCourses(userId),
    store.listAttendanceRecords(userId),
    store.getAttendanceThreshold(userId),
  ]);
  const byCourse = new Map(records.map((r) => [r.courseId, r]));

  const insights = courses
    .filter((c) => c.status === 'active')
    .map((course) => {
      const record = byCourse.get(course.id);
      const insight = computeAttendance({
        classesHeld: record?.classesHeld ?? 0,
        classesAttended: record?.classesAttended ?? 0,
        thresholdPct,
      });
      return {
        courseId: course.id,
        code: course.code,
        name: course.name,
        semesterId: course.semesterId,
        record: record ? toPublicAttendanceRecord(record) : null,
        insight,
      };
    });

  const critical = insights.filter((i) => i.insight.risk === 'critical');
  const watch = insights.filter((i) => i.insight.risk === 'watch');

  return {
    thresholdPct,
    insights,
    summary: {
      total: insights.length,
      critical: critical.length,
      watch: watch.length,
      safe: insights.filter((i) => i.insight.risk === 'safe').length,
      unknown: insights.filter((i) => i.insight.risk === 'unknown').length,
    },
  };
}

export async function getThreshold(userId: string) {
  return { thresholdPct: await getAcademicStore().getAttendanceThreshold(userId) };
}

export async function updateThreshold(userId: string, thresholdPct: number) {
  const saved = await getAcademicStore().setAttendanceThreshold(userId, thresholdPct);
  return { thresholdPct: saved };
}
