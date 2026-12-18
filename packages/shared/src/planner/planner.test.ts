import { describe, expect, it } from 'vitest';
import { buildCandidates } from './candidates.js';
import { packWeek } from './pack.js';
import { scoreCandidate } from './score.js';
import { PLANNER_ALGORITHM_VERSION, type PlannerCandidate } from './types.js';

const now = Date.parse('2026-10-24T12:00:00.000Z');

describe('planner_v1 scoring', () => {
  it('ranks urgent exam above distant assignment', () => {
    const exam: PlannerCandidate = {
      id: 'exam',
      courseId: 'c1',
      title: 'Final',
      topic: null,
      effortMin: 60,
      deadlineAt: '2026-10-26T09:00:00.000Z',
      kind: 'exam_prep',
      weaknessScore: 0.5,
    };
    const asn: PlannerCandidate = {
      id: 'asn',
      courseId: 'c1',
      title: 'Essay',
      topic: null,
      effortMin: 60,
      deadlineAt: '2026-11-20T09:00:00.000Z',
      kind: 'assignment_work',
      weaknessScore: 0.35,
      assignmentPriority: 'medium',
    };
    expect(scoreCandidate(exam, now)).toBeGreaterThan(scoreCandidate(asn, now));
  });

  it('boosts overdue deadlines', () => {
    const overdue: PlannerCandidate = {
      id: 'o',
      courseId: null,
      title: 'Late',
      topic: null,
      effortMin: 30,
      deadlineAt: '2026-10-20T09:00:00.000Z',
      kind: 'assignment_work',
      weaknessScore: 0.2,
      assignmentPriority: 'low',
    };
    const future: PlannerCandidate = {
      ...overdue,
      id: 'f',
      deadlineAt: '2026-11-10T09:00:00.000Z',
    };
    expect(scoreCandidate(overdue, now)).toBeGreaterThan(scoreCandidate(future, now));
  });
});

describe('planner_v1 packing', () => {
  it('respects daily capacity and stamps version', () => {
    const candidates = buildCandidates({
      exams: [
        {
          id: 'e1',
          courseId: 'c1',
          title: 'Midterm',
          startsAt: '2026-10-28T15:00:00.000Z',
          prepMinutes: 120,
        },
      ],
      assignments: [
        {
          id: 'a1',
          courseId: 'c1',
          title: 'Lab',
          dueAt: '2026-10-30T23:59:00.000Z',
          estimatedMinutes: 90,
          priority: 'high',
          status: 'todo',
        },
      ],
      topics: [{ id: 't1', courseId: 'c1', topic: 'Trees', masteryPct: 40 }],
      weekEndIso: '2026-10-31T23:59:59.000Z',
      nowMs: now,
    });

    const packed = packWeek({
      candidates,
      weekStart: '2026-10-26',
      availableMinutesPerDay: 60,
      nowMs: now,
    });

    expect(packed.algorithmVersion).toBe(PLANNER_ALGORITHM_VERSION);
    expect(packed.sessions.length).toBeGreaterThan(0);
    const byDay = new Map<string, number>();
    for (const s of packed.sessions) {
      byDay.set(s.scheduledDate, (byDay.get(s.scheduledDate) ?? 0) + s.durationMinutes);
    }
    for (const mins of byDay.values()) {
      expect(mins).toBeLessThanOrEqual(60);
    }
  });

  it('returns ZERO_CAPACITY for empty availability', () => {
    const packed = packWeek({
      candidates: [
        {
          id: 'x',
          courseId: null,
          title: 'Work',
          topic: null,
          effortMin: 30,
          deadlineAt: null,
          kind: 'topic_review',
          weaknessScore: 0.8,
        },
      ],
      weekStart: '2026-10-26',
      availableMinutesPerDay: 0,
      nowMs: now,
    });
    expect(packed.reason).toBe('ZERO_CAPACITY');
    expect(packed.sessions).toHaveLength(0);
  });

  it('returns NO_CANDIDATES when empty', () => {
    const packed = packWeek({
      candidates: [],
      weekStart: '2026-10-26',
      availableMinutesPerDay: 90,
      nowMs: now,
    });
    expect(packed.reason).toBe('NO_CANDIDATES');
  });
});
