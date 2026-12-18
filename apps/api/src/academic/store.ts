import type {
  AssessmentRecord,
  AssignmentPriority,
  AssignmentRecord,
  AssignmentStatus,
  AttemptAnswerRecord,
  AttendanceRecordRow,
  AttendanceSessionRow,
  CourseRecord,
  CourseStatus,
  ExaminationRecord,
  LectureNoteRecord,
  PrepStatus,
  QuizAttemptRecord,
  QuizQuestionRecord,
  QuizRecord,
  SemesterRecord,
  SemesterStatus,
  RecommendationLogRecord,
  StudyPlanRecord,
  StudySessionRecord,
  TopicScoreRecord,
} from './types.js';

export type CreateSemesterInput = {
  userId: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  status: SemesterStatus;
};

export type UpdateSemesterInput = {
  name?: string;
  startDate?: string;
  endDate?: string;
  isActive?: boolean;
  status?: SemesterStatus;
};

export type CreateCourseInput = {
  userId: string;
  semesterId: string;
  code: string;
  name: string;
  credits: number;
  color: string | null;
  status: CourseStatus;
  gradingOverrideJson: unknown | null;
};

export type UpdateCourseInput = {
  semesterId?: string;
  code?: string;
  name?: string;
  credits?: number;
  color?: string | null;
  status?: CourseStatus;
  gradingOverrideJson?: unknown | null;
};

export interface AcademicStore {
  listSemesters(userId: string): Promise<SemesterRecord[]>;
  getSemester(id: string): Promise<SemesterRecord | null>;
  createSemester(input: CreateSemesterInput): Promise<SemesterRecord>;
  updateSemester(id: string, input: UpdateSemesterInput): Promise<SemesterRecord>;
  deactivateAllSemesters(userId: string): Promise<void>;
  countCoursesInSemester(semesterId: string): Promise<number>;
  archiveCoursesInSemester(semesterId: string): Promise<void>;
  deleteSemester(id: string): Promise<void>;

  listCourses(userId: string, semesterId?: string): Promise<CourseRecord[]>;
  getCourse(id: string): Promise<CourseRecord | null>;
  createCourse(input: CreateCourseInput): Promise<CourseRecord>;
  updateCourse(id: string, input: UpdateCourseInput): Promise<CourseRecord>;
  deleteCourse(id: string): Promise<void>;

  listAssessments(userId: string, courseId: string): Promise<AssessmentRecord[]>;
  listAssessmentsForUser(userId: string): Promise<AssessmentRecord[]>;
  getAssessment(id: string): Promise<AssessmentRecord | null>;
  createAssessment(input: CreateAssessmentInput): Promise<AssessmentRecord>;
  updateAssessment(id: string, input: UpdateAssessmentInput): Promise<AssessmentRecord>;
  deleteAssessment(id: string): Promise<void>;

  getUserGradeSettings(userId: string): Promise<{ gradeScaleJson: unknown; gpaPolicyJson: unknown }>;
  updateUserGradeSettings(
    userId: string,
    input: { gradeScaleJson?: unknown; gpaPolicyJson?: unknown },
  ): Promise<{ gradeScaleJson: unknown; gpaPolicyJson: unknown }>;

  getAttendanceRecord(courseId: string): Promise<AttendanceRecordRow | null>;
  upsertAttendanceRecord(input: {
    userId: string;
    courseId: string;
    classesHeld: number;
    classesAttended: number;
  }): Promise<AttendanceRecordRow>;
  listAttendanceRecords(userId: string): Promise<AttendanceRecordRow[]>;

  listAttendanceSessions(userId: string, courseId: string): Promise<AttendanceSessionRow[]>;
  createAttendanceSession(input: {
    userId: string;
    courseId: string;
    sessionDate: string;
    status: string;
    note: string | null;
  }): Promise<AttendanceSessionRow>;

  getAttendanceThreshold(userId: string): Promise<number>;
  setAttendanceThreshold(userId: string, thresholdPct: number): Promise<number>;

  listAssignments(
    userId: string,
    filters?: { status?: AssignmentStatus; dueBefore?: string; courseId?: string },
  ): Promise<AssignmentRecord[]>;
  getAssignment(id: string): Promise<AssignmentRecord | null>;
  createAssignment(input: CreateAssignmentInput): Promise<AssignmentRecord>;
  updateAssignment(id: string, input: UpdateAssignmentInput): Promise<AssignmentRecord>;
  deleteAssignment(id: string): Promise<void>;

  listExaminations(
    userId: string,
    filters?: { from?: string; to?: string; courseId?: string },
  ): Promise<ExaminationRecord[]>;
  getExamination(id: string): Promise<ExaminationRecord | null>;
  createExamination(input: CreateExaminationInput): Promise<ExaminationRecord>;
  updateExamination(id: string, input: UpdateExaminationInput): Promise<ExaminationRecord>;
  deleteExamination(id: string): Promise<void>;

  getUserTimezone(userId: string): Promise<string>;
  setUserTimezone(userId: string, timezone: string): Promise<string>;

  getDashboardPrefs(userId: string): Promise<unknown>;
  setDashboardPrefs(userId: string, prefs: unknown): Promise<unknown>;

  listLectureNotes(userId: string, courseId?: string): Promise<LectureNoteRecord[]>;
  getLectureNote(id: string): Promise<LectureNoteRecord | null>;
  createLectureNote(input: CreateLectureNoteInput): Promise<LectureNoteRecord>;
  updateLectureNote(id: string, input: UpdateLectureNoteInput): Promise<LectureNoteRecord>;
  deleteLectureNote(id: string): Promise<void>;

  listQuizzes(userId: string, lectureNoteId?: string): Promise<QuizRecord[]>;
  getQuiz(id: string): Promise<QuizRecord | null>;
  createQuizWithQuestions(
    quiz: CreateQuizInput,
    questions: CreateQuizQuestionInput[],
  ): Promise<{ quiz: QuizRecord; questions: QuizQuestionRecord[] }>;
  listQuizQuestions(quizId: string): Promise<QuizQuestionRecord[]>;

  createQuizAttempt(input: { userId: string; quizId: string }): Promise<QuizAttemptRecord>;
  getQuizAttempt(id: string): Promise<QuizAttemptRecord | null>;
  listQuizAttempts(userId: string): Promise<QuizAttemptRecord[]>;
  completeQuizAttempt(
    attemptId: string,
    result: {
      scorePct: number;
      correctCount: number;
      totalCount: number;
      answers: Array<{ questionId: string; selectedIndex: number | null; isCorrect: boolean }>;
    },
  ): Promise<{ attempt: QuizAttemptRecord; answers: AttemptAnswerRecord[] }>;
  listAttemptAnswers(attemptId: string): Promise<AttemptAnswerRecord[]>;

  listTopicScores(userId: string): Promise<TopicScoreRecord[]>;
  bumpTopicScore(input: {
    userId: string;
    courseId: string | null;
    topic: string;
    correct: boolean;
  }): Promise<TopicScoreRecord>;

  getStudyHoursPerDay(userId: string): Promise<number>;
  setStudyHoursPerDay(userId: string, hours: number): Promise<number>;

  getLatestStudyPlan(userId: string): Promise<StudyPlanRecord | null>;
  getStudyPlan(id: string): Promise<StudyPlanRecord | null>;
  getStudyPlanByWeek(userId: string, weekStart: string): Promise<StudyPlanRecord | null>;
  createStudyPlan(input: {
    userId: string;
    weekStart: string;
    algorithmVersion: string;
    userEdited?: boolean;
  }): Promise<StudyPlanRecord>;
  markStudyPlanEdited(planId: string): Promise<void>;
  deleteAutoSessionsForPlan(planId: string): Promise<void>;
  listStudySessions(planId: string): Promise<StudySessionRecord[]>;
  getStudySession(id: string): Promise<StudySessionRecord | null>;
  createStudySessions(
    sessions: Array<{
      planId: string;
      userId: string;
      courseId: string | null;
      title: string;
      topic: string | null;
      scheduledDate: string;
      startMinute: number;
      durationMinutes: number;
      priorityScore: number;
      source: string;
      status: string;
      sortOrder: number;
    }>,
  ): Promise<StudySessionRecord[]>;
  updateStudySession(
    id: string,
    input: Partial<{
      title: string;
      topic: string | null;
      scheduledDate: string;
      startMinute: number;
      durationMinutes: number;
      status: string;
      sortOrder: number;
      courseId: string | null;
    }>,
  ): Promise<StudySessionRecord>;

  createRecommendationLog(input: {
    userId: string;
    factsJson: unknown;
    outputJson: unknown;
    provider: string;
    model: string;
    promptVersion: string;
  }): Promise<RecommendationLogRecord>;
  getLatestRecommendationLog(userId: string): Promise<RecommendationLogRecord | null>;
}

export type CreateLectureNoteInput = {
  userId: string;
  courseId: string | null;
  title: string;
  contentText: string;
  topicTagsJson: unknown;
};

export type UpdateLectureNoteInput = Partial<{
  courseId: string | null;
  title: string;
  contentText: string;
  topicTagsJson: unknown;
}>;

export type CreateQuizInput = {
  userId: string;
  lectureNoteId: string;
  courseId: string | null;
  title: string;
  provider: string;
  model: string;
  promptVersion: string;
  status: string;
};

export type CreateQuizQuestionInput = {
  ordinal: number;
  topic: string;
  difficulty: string;
  stem: string;
  optionsJson: string[];
  correctIndex: number;
  explanation: string;
};

export type CreateAssignmentInput = {
  userId: string;
  courseId: string;
  title: string;
  description: string | null;
  dueAt: string;
  estimatedMinutes: number;
  priority: AssignmentPriority;
  status: AssignmentStatus;
  completedAt: string | null;
};

export type UpdateAssignmentInput = Partial<
  Omit<CreateAssignmentInput, 'userId'>
>;

export type CreateExaminationInput = {
  userId: string;
  courseId: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
  location: string | null;
  prepMinutes: number;
  prepStatus: PrepStatus;
};

export type UpdateExaminationInput = Partial<Omit<CreateExaminationInput, 'userId'>>;


export type CreateAssessmentInput = {
  userId: string;
  courseId: string;
  title: string;
  type: string;
  weightPct: number;
  maxScore: number;
  score: number | null;
  gradeLabel: string | null;
  gradePoints: number | null;
  isExcluded: boolean;
  dueAt: string | null;
};

export type UpdateAssessmentInput = {
  title?: string;
  type?: string;
  weightPct?: number;
  maxScore?: number;
  score?: number | null;
  gradeLabel?: string | null;
  gradePoints?: number | null;
  isExcluded?: boolean;
  dueAt?: string | null;
};
