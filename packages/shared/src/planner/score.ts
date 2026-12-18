import type { PlannerCandidate } from './types.js';

const DAY_MS = 24 * 60 * 60_000;

export function daysUntil(iso: string, nowMs: number): number {
  return (Date.parse(iso) - nowMs) / DAY_MS;
}

/** Exam/deadline urgency: >14d low; 7–14 medium; <7 high; day-of / overdue max. */
export function urgencyFromDeadline(deadlineAt: string | null, nowMs: number): number {
  if (!deadlineAt) return 0.2;
  const days = daysUntil(deadlineAt, nowMs);
  if (days <= 0) return 1;
  if (days < 1) return 0.95;
  if (days < 7) return 0.85;
  if (days < 14) return 0.55;
  return 0.25;
}

export function deadlinePressure(deadlineAt: string | null, nowMs: number): number {
  if (!deadlineAt) return 0.15;
  const days = daysUntil(deadlineAt, nowMs);
  if (days < 0) return 1; // overdue boost
  if (days < 1) return 0.95;
  if (days < 3) return 0.8;
  if (days < 7) return 0.6;
  if (days < 14) return 0.4;
  return Math.max(0.1, 1 - days / 30);
}

export function assignmentPriorityScore(priority?: 'low' | 'medium' | 'high'): number {
  if (priority === 'high') return 1;
  if (priority === 'medium') return 0.6;
  if (priority === 'low') return 0.3;
  return 0.4;
}

/**
 * score = 0.35*urgency + 0.25*deadlinePressure + 0.25*weakness + 0.15*assignmentPriority
 */
export function scoreCandidate(candidate: PlannerCandidate, nowMs: number): number {
  const urgency = urgencyFromDeadline(candidate.deadlineAt, nowMs);
  const pressure = deadlinePressure(candidate.deadlineAt, nowMs);
  const weakness = Math.min(1, Math.max(0, candidate.weaknessScore));
  const ap = assignmentPriorityScore(candidate.assignmentPriority);
  return 0.35 * urgency + 0.25 * pressure + 0.25 * weakness + 0.15 * ap;
}
