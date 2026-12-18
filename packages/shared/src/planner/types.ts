export const PLANNER_ALGORITHM_VERSION = 'planner_v1';
export const TOPIC_WEAKNESS_THRESHOLD = 70;
export const MIN_CHUNK_MINUTES = 25;

export type PlannerCandidateKind = 'exam_prep' | 'assignment_work' | 'topic_review';

export type PlannerCandidate = {
  id: string;
  courseId: string | null;
  title: string;
  topic: string | null;
  effortMin: number;
  deadlineAt: string | null; // ISO
  kind: PlannerCandidateKind;
  weaknessScore: number; // 0–1
  assignmentPriority?: 'low' | 'medium' | 'high';
};

export type ExamInput = {
  id: string;
  courseId: string;
  title: string;
  startsAt: string;
  prepMinutes: number;
};

export type AssignmentInput = {
  id: string;
  courseId: string;
  title: string;
  dueAt: string;
  estimatedMinutes: number;
  priority: 'low' | 'medium' | 'high';
  status: string;
};

export type TopicInput = {
  id: string;
  courseId: string | null;
  topic: string;
  masteryPct: number;
};

export type PackedSession = {
  candidateId: string;
  courseId: string | null;
  title: string;
  topic: string | null;
  kind: PlannerCandidateKind;
  scheduledDate: string; // YYYY-MM-DD
  startMinute: number;
  durationMinutes: number;
  priorityScore: number;
  sortOrder: number;
};

export type PackResult = {
  algorithmVersion: typeof PLANNER_ALGORITHM_VERSION;
  sessions: PackedSession[];
  unscheduled: Array<{ candidateId: string; title: string; remainingMinutes: number }>;
  reason?: 'ZERO_CAPACITY' | 'NO_CANDIDATES';
};
