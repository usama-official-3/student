import {
  PLANNER_ALGORITHM_VERSION,
  buildCandidates,
  packWeek,
} from '@studentos/shared';
import { AcademicError, getAcademicStore } from './service.js';
import {
  toPublicStudyPlan,
  toPublicStudySession,
  type PublicStudyPlan,
  type PublicStudySession,
} from './types.js';

function notFound(): never {
  throw new AcademicError('Resource not found', 'NOT_FOUND', 404);
}

function weekEndIso(weekStart: string): string {
  const [y, m, d] = weekStart.split('-').map(Number);
  const end = new Date(Date.UTC(y!, m! - 1, d! + 6, 23, 59, 59));
  return end.toISOString();
}

function formatMinute(minute: number): string {
  const h = Math.floor(minute / 60);
  const m = minute % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Conflict policy (FR-PLAN-003): regenerating a week replaces **auto** sessions only.
 * Manual sessions are kept. Overlapping times are allowed with a warning list.
 */
export async function generatePlanForUser(
  userId: string,
  input: { weekStart: string; availableMinutesPerDay?: number },
) {
  const store = getAcademicStore();
  const hours = await store.getStudyHoursPerDay(userId);
  const availableMinutesPerDay =
    input.availableMinutesPerDay ?? Math.round(hours * 60);

  if (availableMinutesPerDay <= 0) {
    throw new AcademicError(
      'Set available study minutes (or study hours) before generating a plan',
      'ZERO_CAPACITY',
      400,
    );
  }

  const weekEnd = weekEndIso(input.weekStart);
  const [exams, assignments, topics] = await Promise.all([
    store.listExaminations(userId, {
      from: `${input.weekStart}T00:00:00.000Z`,
      to: weekEnd,
    }),
    store.listAssignments(userId),
    store.listTopicScores(userId),
  ]);

  // Also include exams in the next 21 days for prep urgency
  const laterExams = await store.listExaminations(userId, {
    from: weekEnd,
    to: new Date(Date.parse(weekEnd) + 14 * 24 * 60 * 60_000).toISOString(),
  });

  const allExams = [...exams, ...laterExams];
  const candidates = buildCandidates({
    exams: allExams.map((e) => ({
      id: e.id,
      courseId: e.courseId,
      title: e.title,
      startsAt: e.startsAt,
      prepMinutes: e.prepMinutes,
    })),
    assignments: assignments.map((a) => ({
      id: a.id,
      courseId: a.courseId,
      title: a.title,
      dueAt: a.dueAt,
      estimatedMinutes: a.estimatedMinutes,
      priority: a.priority,
      status: a.status,
    })),
    topics: topics.map((t) => ({
      id: t.id,
      courseId: t.courseId,
      topic: t.topic,
      masteryPct: t.masteryPct,
    })),
    weekEndIso: weekEnd,
  });

  const examBlocks = allExams.map((e) => {
    const date = e.startsAt.slice(0, 10);
    const minute =
      new Date(e.startsAt).getUTCHours() * 60 + new Date(e.startsAt).getUTCMinutes();
    return { date, minute };
  });

  const packed = packWeek({
    candidates,
    weekStart: input.weekStart,
    availableMinutesPerDay,
    examBlocks,
  });

  let plan = await store.getStudyPlanByWeek(userId, input.weekStart);
  if (plan) {
    await store.deleteAutoSessionsForPlan(plan.id);
  } else {
    plan = await store.createStudyPlan({
      userId,
      weekStart: input.weekStart,
      algorithmVersion: PLANNER_ALGORITHM_VERSION,
    });
  }

  const existing = await store.listStudySessions(plan.id);
  const maxSort = existing.reduce((m, s) => Math.max(m, s.sortOrder), -1);

  await store.createStudySessions(
    packed.sessions.map((s, index) => ({
      planId: plan!.id,
      userId,
      courseId: s.courseId,
      title: s.title,
      topic: s.topic,
      scheduledDate: s.scheduledDate,
      startMinute: s.startMinute,
      durationMinutes: s.durationMinutes,
      priorityScore: s.priorityScore,
      source: 'auto',
      status: 'planned',
      sortOrder: maxSort + 1 + index,
    })),
  );

  const sessions = await store.listStudySessions(plan.id);
  const warnings = detectOverlapWarnings(sessions.map(toPublicStudySession));

  return {
    plan: toPublicStudyPlan(plan),
    sessions: sessions.map(toPublicStudySession),
    meta: {
      algorithmVersion: packed.algorithmVersion,
      availableMinutesPerDay,
      candidateCount: candidates.length,
      unscheduled: packed.unscheduled,
      reason: packed.reason ?? null,
      warnings,
      conflictPolicy: 'Regenerate replaces auto sessions only; manual sessions are kept.',
    },
  };
}

export async function getCurrentPlan(userId: string): Promise<{
  plan: PublicStudyPlan | null;
  sessions: PublicStudySession[];
}> {
  const store = getAcademicStore();
  const plan = await store.getLatestStudyPlan(userId);
  if (!plan) return { plan: null, sessions: [] };
  const sessions = await store.listStudySessions(plan.id);
  return {
    plan: toPublicStudyPlan(plan),
    sessions: sessions.map(toPublicStudySession),
  };
}

export async function updateSessionForUser(
  userId: string,
  sessionId: string,
  input: Partial<{
    title: string;
    topic: string | null;
    scheduledDate: string;
    startMinute: number;
    durationMinutes: number;
    status: 'planned' | 'done' | 'skipped';
    sortOrder: number;
  }>,
) {
  const store = getAcademicStore();
  const session = await store.getStudySession(sessionId);
  if (!session || session.userId !== userId) notFound();
  const updated = await store.updateStudySession(sessionId, input);
  await store.markStudyPlanEdited(session.planId);
  const all = await store.listStudySessions(session.planId);
  return {
    session: toPublicStudySession(updated),
    warnings: detectOverlapWarnings(all.map(toPublicStudySession)),
  };
}

export async function addManualSession(
  userId: string,
  input: {
    title: string;
    topic?: string | null;
    scheduledDate: string;
    startMinute: number;
    durationMinutes: number;
    courseId?: string | null;
  },
) {
  const store = getAcademicStore();
  let plan = await store.getLatestStudyPlan(userId);
  if (!plan) {
    plan = await store.createStudyPlan({
      userId,
      weekStart: input.scheduledDate,
      algorithmVersion: PLANNER_ALGORITHM_VERSION,
      userEdited: true,
    });
  }
  const existing = await store.listStudySessions(plan.id);
  const sortOrder = existing.reduce((m, s) => Math.max(m, s.sortOrder), -1) + 1;
  const [created] = await store.createStudySessions([
    {
      planId: plan.id,
      userId,
      courseId: input.courseId ?? null,
      title: input.title.trim(),
      topic: input.topic ?? null,
      scheduledDate: input.scheduledDate,
      startMinute: input.startMinute,
      durationMinutes: input.durationMinutes,
      priorityScore: 0,
      source: 'manual',
      status: 'planned',
      sortOrder,
    },
  ]);
  await store.markStudyPlanEdited(plan.id);
  return { session: toPublicStudySession(created!) };
}

function detectOverlapWarnings(sessions: PublicStudySession[]): string[] {
  const warnings: string[] = [];
  const byDate = new Map<string, PublicStudySession[]>();
  for (const s of sessions) {
    if (s.status === 'skipped') continue;
    const list = byDate.get(s.scheduledDate) ?? [];
    list.push(s);
    byDate.set(s.scheduledDate, list);
  }
  for (const [date, list] of byDate) {
    const sorted = [...list].sort((a, b) => a.startMinute - b.startMinute);
    for (let i = 1; i < sorted.length; i += 1) {
      const prev = sorted[i - 1]!;
      const cur = sorted[i]!;
      if (cur.startMinute < prev.startMinute + prev.durationMinutes) {
        warnings.push(
          `Overlap on ${date}: “${prev.title}” (${formatMinute(prev.startMinute)}) and “${cur.title}” (${formatMinute(cur.startMinute)})`,
        );
      }
    }
  }
  return warnings;
}
