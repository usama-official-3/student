import { scoreCandidate } from './score.js';
import {
  MIN_CHUNK_MINUTES,
  PLANNER_ALGORITHM_VERSION,
  type PackResult,
  type PackedSession,
  type PlannerCandidate,
} from './types.js';

function dateOnlyPlusDays(weekStart: string, dayOffset: number): string {
  const [y, m, d] = weekStart.split('-').map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d! + dayOffset));
  return dt.toISOString().slice(0, 10);
}

function isExamBlocked(
  date: string,
  startMinute: number,
  duration: number,
  examBlocks: Array<{ date: string; minute: number }>,
): boolean {
  const end = startMinute + duration;
  return examBlocks.some((b) => {
    if (b.date !== date) return false;
    // Block a 2h window around exam start
    const blockStart = Math.max(0, b.minute - 30);
    const blockEnd = b.minute + 120;
    return startMinute < blockEnd && end > blockStart;
  });
}

/**
 * Pack scored candidates into a 7-day week with daily capacity.
 * Splits oversized work into ≥ MIN_CHUNK_MINUTES chunks across days.
 */
export function packWeek(input: {
  candidates: PlannerCandidate[];
  weekStart: string; // YYYY-MM-DD
  availableMinutesPerDay: number;
  examBlocks?: Array<{ date: string; minute: number }>;
  nowMs?: number;
}): PackResult {
  const nowMs = input.nowMs ?? Date.now();
  const capacity = Math.max(0, Math.floor(input.availableMinutesPerDay));
  const examBlocks = input.examBlocks ?? [];

  if (capacity <= 0) {
    return {
      algorithmVersion: PLANNER_ALGORITHM_VERSION,
      sessions: [],
      unscheduled: input.candidates.map((c) => ({
        candidateId: c.id,
        title: c.title,
        remainingMinutes: c.effortMin,
      })),
      reason: 'ZERO_CAPACITY',
    };
  }

  if (input.candidates.length === 0) {
    return {
      algorithmVersion: PLANNER_ALGORITHM_VERSION,
      sessions: [],
      unscheduled: [],
      reason: 'NO_CANDIDATES',
    };
  }

  const ranked = [...input.candidates]
    .map((c) => ({ candidate: c, score: scoreCandidate(c, nowMs) }))
    .sort((a, b) => b.score - a.score || a.candidate.id.localeCompare(b.candidate.id));

  const remainingCapacity = Array.from({ length: 7 }, () => capacity);
  const dayCursor = Array.from({ length: 7 }, () => 9 * 60); // start 09:00 local-as-UTC minutes
  const sessions: PackedSession[] = [];
  const remainingEffort = new Map(ranked.map((r) => [r.candidate.id, r.candidate.effortMin]));
  let sortOrder = 0;

  for (const { candidate, score } of ranked) {
    let left = remainingEffort.get(candidate.id) ?? 0;
    while (left > 0) {
      let placed = false;
      for (let day = 0; day < 7; day += 1) {
        const free = remainingCapacity[day]!;
        if (free < MIN_CHUNK_MINUTES && left >= MIN_CHUNK_MINUTES) continue;
        if (free <= 0) continue;

        let chunk = Math.min(left, free);
        if (left > free && free >= MIN_CHUNK_MINUTES) {
          chunk = free;
        } else if (left > free && free < MIN_CHUNK_MINUTES) {
          continue;
        }

        const date = dateOnlyPlusDays(input.weekStart, day);
        let startMinute = dayCursor[day]!;
        // Nudge past exam blocks
        let guard = 0;
        while (
          isExamBlocked(date, startMinute, chunk, examBlocks) &&
          startMinute + chunk < 22 * 60 &&
          guard < 20
        ) {
          startMinute += 30;
          guard += 1;
        }
        if (isExamBlocked(date, startMinute, chunk, examBlocks)) {
          continue;
        }

        sessions.push({
          candidateId: candidate.id,
          courseId: candidate.courseId,
          title: candidate.title,
          topic: candidate.topic,
          kind: candidate.kind,
          scheduledDate: date,
          startMinute,
          durationMinutes: chunk,
          priorityScore: Math.round(score * 10_000) / 10_000,
          sortOrder: sortOrder++,
        });
        remainingCapacity[day] = free - chunk;
        dayCursor[day] = startMinute + chunk + 10;
        left -= chunk;
        placed = true;
        break;
      }
      if (!placed) break;
    }
    remainingEffort.set(candidate.id, left);
  }

  const unscheduled = [...remainingEffort.entries()]
    .filter(([, mins]) => mins > 0)
    .map(([candidateId, remainingMinutes]) => {
      const c = ranked.find((r) => r.candidate.id === candidateId)!.candidate;
      return { candidateId, title: c.title, remainingMinutes };
    });

  return {
    algorithmVersion: PLANNER_ALGORITHM_VERSION,
    sessions,
    unscheduled,
  };
}
