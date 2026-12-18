import {
  MIN_CHUNK_MINUTES,
  TOPIC_WEAKNESS_THRESHOLD,
  type AssignmentInput,
  type ExamInput,
  type PlannerCandidate,
  type TopicInput,
} from './types.js';

const DAY_MS = 24 * 60 * 60_000;

function splitEffort(total: number): number[] {
  if (total <= 0) return [];
  if (total <= MIN_CHUNK_MINUTES * 2) return [total];
  const chunks: number[] = [];
  let remaining = total;
  while (remaining > 0) {
    if (remaining <= MIN_CHUNK_MINUTES * 1.5) {
      chunks.push(remaining);
      break;
    }
    const chunk = Math.min(90, Math.max(MIN_CHUNK_MINUTES, Math.ceil(remaining / 2)));
    chunks.push(chunk);
    remaining -= chunk;
  }
  return chunks;
}

export function buildCandidates(input: {
  exams: ExamInput[];
  assignments: AssignmentInput[];
  topics: TopicInput[];
  weekEndIso: string;
  nowMs?: number;
}): PlannerCandidate[] {
  const nowMs = input.nowMs ?? Date.now();
  const candidates: PlannerCandidate[] = [];

  for (const exam of input.exams) {
    if (exam.startsAt > input.weekEndIso && Date.parse(exam.startsAt) - nowMs > 21 * DAY_MS) {
      continue;
    }
    const chunks = splitEffort(Math.max(exam.prepMinutes, MIN_CHUNK_MINUTES));
    chunks.forEach((effortMin, index) => {
      candidates.push({
        id: `exam:${exam.id}:${index}`,
        courseId: exam.courseId,
        title: `Prep: ${exam.title}${chunks.length > 1 ? ` (${index + 1}/${chunks.length})` : ''}`,
        topic: null,
        effortMin,
        deadlineAt: exam.startsAt,
        kind: 'exam_prep',
        weaknessScore: 0.5,
      });
    });
  }

  for (const a of input.assignments) {
    if (a.status === 'done' || a.status === 'cancelled') continue;
    candidates.push({
      id: `asn:${a.id}`,
      courseId: a.courseId,
      title: a.title,
      topic: null,
      effortMin: Math.max(a.estimatedMinutes, MIN_CHUNK_MINUTES),
      deadlineAt: a.dueAt,
      kind: 'assignment_work',
      weaknessScore: 0.35,
      assignmentPriority: a.priority,
    });
  }

  for (const t of input.topics) {
    if (t.masteryPct >= TOPIC_WEAKNESS_THRESHOLD) continue;
    candidates.push({
      id: `topic:${t.id}`,
      courseId: t.courseId,
      title: `Review: ${t.topic}`,
      topic: t.topic,
      effortMin: 40,
      deadlineAt: null,
      kind: 'topic_review',
      weaknessScore: 1 - t.masteryPct / 100,
    });
  }

  return candidates;
}
