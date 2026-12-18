export type SemesterStatus = 'active' | 'archived';
export type CourseStatus = 'active' | 'archived' | 'dropped';
export type AssessmentType =
  | 'quiz'
  | 'midterm'
  | 'final'
  | 'assignment'
  | 'project'
  | 'exam'
  | 'other';

export type SemesterRecord = {
  id: string;
  userId: string;
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  isActive: boolean;
  status: SemesterStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type CourseRecord = {
  id: string;
  userId: string;
  semesterId: string;
  code: string;
  name: string;
  credits: number;
  color: string | null;
  status: CourseStatus;
  gradingOverrideJson: unknown | null;
  createdAt: Date;
  updatedAt: Date;
};

export type AssessmentRecord = {
  id: string;
  userId: string;
  courseId: string;
  title: string;
  type: AssessmentType | string;
  weightPct: number;
  maxScore: number;
  score: number | null;
  gradeLabel: string | null;
  gradePoints: number | null;
  isExcluded: boolean;
  dueAt: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type PublicSemester = Omit<SemesterRecord, 'userId'>;
export type PublicCourse = Omit<CourseRecord, 'userId'>;
export type PublicAssessment = Omit<AssessmentRecord, 'userId'>;

export type AttendanceRecordRow = {
  id: string;
  userId: string;
  courseId: string;
  classesHeld: number;
  classesAttended: number;
  updatedAt: Date;
};

export type AttendanceSessionRow = {
  id: string;
  userId: string;
  courseId: string;
  sessionDate: string;
  status: string;
  note: string | null;
  createdAt: Date;
};

export type PublicAttendanceRecord = Omit<AttendanceRecordRow, 'userId'>;
export type PublicAttendanceSession = Omit<AttendanceSessionRow, 'userId'>;

export type AssignmentPriority = 'low' | 'medium' | 'high';
export type AssignmentStatus = 'todo' | 'in_progress' | 'done' | 'cancelled';
export type PrepStatus = 'not_started' | 'in_progress' | 'ready';

export type AssignmentRecord = {
  id: string;
  userId: string;
  courseId: string;
  title: string;
  description: string | null;
  dueAt: string; // ISO
  estimatedMinutes: number;
  priority: AssignmentPriority;
  status: AssignmentStatus;
  completedAt: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ExaminationRecord = {
  id: string;
  userId: string;
  courseId: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
  location: string | null;
  prepMinutes: number;
  prepStatus: PrepStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type PublicAssignment = Omit<AssignmentRecord, 'userId'>;
export type PublicExamination = Omit<ExaminationRecord, 'userId'>;

export type LectureNoteRecord = {
  id: string;
  userId: string;
  courseId: string | null;
  title: string;
  contentText: string;
  topicTagsJson: unknown;
  createdAt: Date;
  updatedAt: Date;
};

export type QuizRecord = {
  id: string;
  userId: string;
  lectureNoteId: string;
  courseId: string | null;
  title: string;
  provider: string;
  model: string;
  promptVersion: string;
  status: 'ready' | 'failed' | string;
  createdAt: Date;
};

export type QuizQuestionRecord = {
  id: string;
  quizId: string;
  ordinal: number;
  topic: string;
  difficulty: string;
  stem: string;
  optionsJson: string[];
  correctIndex: number;
  explanation: string;
};

export type QuizAttemptRecord = {
  id: string;
  userId: string;
  quizId: string;
  startedAt: Date;
  completedAt: Date | null;
  scorePct: number | null;
  correctCount: number | null;
  totalCount: number | null;
};

export type AttemptAnswerRecord = {
  id: string;
  attemptId: string;
  questionId: string;
  selectedIndex: number | null;
  isCorrect: boolean;
};

export type TopicScoreRecord = {
  id: string;
  userId: string;
  courseId: string | null;
  topic: string;
  attempts: number;
  correct: number;
  masteryPct: number;
  updatedAt: Date;
};

export type PublicLectureNote = Omit<LectureNoteRecord, 'userId'>;
export type PublicQuiz = Omit<QuizRecord, 'userId'>;
export type PublicQuizAttempt = Omit<QuizAttemptRecord, 'userId'>;
export type PublicTopicScore = Omit<TopicScoreRecord, 'userId'>;

export type StudyPlanRecord = {
  id: string;
  userId: string;
  weekStart: string; // YYYY-MM-DD
  generatedAt: Date;
  algorithmVersion: string;
  userEdited: boolean;
};

export type StudySessionRecord = {
  id: string;
  planId: string;
  userId: string;
  courseId: string | null;
  title: string;
  topic: string | null;
  scheduledDate: string; // YYYY-MM-DD
  startMinute: number;
  durationMinutes: number;
  priorityScore: number;
  source: 'auto' | 'manual' | string;
  status: 'planned' | 'done' | 'skipped' | string;
  sortOrder: number;
};

export type PublicStudyPlan = Omit<StudyPlanRecord, 'userId'>;
export type PublicStudySession = Omit<StudySessionRecord, 'userId'>;

export type RecommendationLogRecord = {
  id: string;
  userId: string;
  factsJson: unknown;
  outputJson: unknown;
  provider: string;
  model: string;
  promptVersion: string;
  createdAt: Date;
};

export type PublicRecommendationLog = Omit<RecommendationLogRecord, 'userId'>;

export function toPublicSemester(row: SemesterRecord): PublicSemester {
  const { userId: _userId, ...rest } = row;
  return rest;
}

export function toPublicCourse(row: CourseRecord): PublicCourse {
  const { userId: _userId, ...rest } = row;
  return rest;
}

export function toPublicAssessment(row: AssessmentRecord): PublicAssessment {
  const { userId: _userId, ...rest } = row;
  return rest;
}

export function toPublicAttendanceRecord(row: AttendanceRecordRow): PublicAttendanceRecord {
  const { userId: _userId, ...rest } = row;
  return rest;
}

export function toPublicAttendanceSession(row: AttendanceSessionRow): PublicAttendanceSession {
  const { userId: _userId, ...rest } = row;
  return rest;
}

export function toPublicAssignment(row: AssignmentRecord): PublicAssignment {
  const { userId: _userId, ...rest } = row;
  return rest;
}

export function toPublicExamination(row: ExaminationRecord): PublicExamination {
  const { userId: _userId, ...rest } = row;
  return rest;
}

export function toPublicLectureNote(row: LectureNoteRecord): PublicLectureNote {
  const { userId: _userId, ...rest } = row;
  return rest;
}

export function toPublicQuiz(row: QuizRecord): PublicQuiz {
  const { userId: _userId, ...rest } = row;
  return rest;
}

export function toPublicQuizAttempt(row: QuizAttemptRecord): PublicQuizAttempt {
  const { userId: _userId, ...rest } = row;
  return rest;
}

export function toPublicTopicScore(row: TopicScoreRecord): PublicTopicScore {
  const { userId: _userId, ...rest } = row;
  return rest;
}

export function toPublicStudyPlan(row: StudyPlanRecord): PublicStudyPlan {
  const { userId: _userId, ...rest } = row;
  return rest;
}

export function toPublicStudySession(row: StudySessionRecord): PublicStudySession {
  const { userId: _userId, ...rest } = row;
  return rest;
}

export function toPublicRecommendationLog(row: RecommendationLogRecord): PublicRecommendationLog {
  const { userId: _userId, ...rest } = row;
  return rest;
}

export function toDateOnly(value: Date | string): string {
  if (typeof value === 'string') {
    return value.slice(0, 10);
  }
  return value.toISOString().slice(0, 10);
}
