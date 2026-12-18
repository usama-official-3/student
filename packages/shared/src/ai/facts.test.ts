import { describe, expect, it } from 'vitest';
import { buildFallbackRecommendations, type RecommendationFacts } from './facts.js';

const base: RecommendationFacts = {
  generatedAt: '2026-10-24T12:00:00.000Z',
  activeSemesterName: 'Fall',
  gpa: { cumulative: 3.2, semester: 2.8, credits: 12 },
  attendance: { thresholdPct: 75, critical: 1, watch: 0, safe: 2 },
  upcoming: {
    assignmentCount: 2,
    examCount: 1,
    nextDeadlineAt: '2026-10-28T00:00:00.000Z',
    nextExamAt: '2026-10-29T15:00:00.000Z',
  },
  topics: { weak: [{ topic: 'Trees', masteryPct: 40 }] },
  planner: { hasPlan: false, plannedSessions: 0 },
  availabilityMinutesPerDay: 120,
};

describe('buildFallbackRecommendations', () => {
  it('surfaces critical attendance and weak topics from facts only', () => {
    const items = buildFallbackRecommendations(base);
    expect(items.some((i) => i.actionRoute === '/app/risks')).toBe(true);
    expect(items.some((i) => i.title.includes('Trees'))).toBe(true);
    expect(items.every((i) => i.rationale.length > 0)).toBe(true);
  });
});
