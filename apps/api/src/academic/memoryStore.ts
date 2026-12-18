import { newId } from '../lib/crypto.js';
import type {
  AcademicStore,
  CreateAssessmentInput,
  CreateCourseInput,
  CreateSemesterInput,
  UpdateAssessmentInput,
  UpdateCourseInput,
  UpdateSemesterInput,
} from './store.js';
import type {
  AssessmentRecord,
  AssignmentRecord,
  AssignmentStatus,
  AttemptAnswerRecord,
  AttendanceRecordRow,
  AttendanceSessionRow,
  CourseRecord,
  ExaminationRecord,
  LectureNoteRecord,
  QuizAttemptRecord,
  QuizQuestionRecord,
  QuizRecord,
  SemesterRecord,
  RecommendationLogRecord,
  StudyPlanRecord,
  StudySessionRecord,
  TopicScoreRecord,
} from './types.js';
import type {
  CreateAssignmentInput,
  CreateExaminationInput,
  CreateLectureNoteInput,
  CreateQuizInput,
  CreateQuizQuestionInput,
  UpdateAssignmentInput,
  UpdateExaminationInput,
  UpdateLectureNoteInput,
} from './store.js';

export class MemoryAcademicStore implements AcademicStore {
  semesters = new Map<string, SemesterRecord>();
  courses = new Map<string, CourseRecord>();
  assessments = new Map<string, AssessmentRecord>();
  settings = new Map<string, { gradeScaleJson: unknown; gpaPolicyJson: unknown }>();
  attendanceByCourse = new Map<string, AttendanceRecordRow>();
  attendanceSessions = new Map<string, AttendanceSessionRow>();
  thresholds = new Map<string, number>();
  assignments = new Map<string, AssignmentRecord>();
  examinations = new Map<string, ExaminationRecord>();
  timezones = new Map<string, string>();
  dashboardPrefs = new Map<string, unknown>();
  lectureNotes = new Map<string, LectureNoteRecord>();
  quizzes = new Map<string, QuizRecord>();
  quizQuestions = new Map<string, QuizQuestionRecord>();
  quizAttempts = new Map<string, QuizAttemptRecord>();
  attemptAnswers = new Map<string, AttemptAnswerRecord>();
  topicScores = new Map<string, TopicScoreRecord>();
  studyHours = new Map<string, number>();
  studyPlans = new Map<string, StudyPlanRecord>();
  studySessions = new Map<string, StudySessionRecord>();
  recommendationLogs = new Map<string, RecommendationLogRecord>();

  clear(): void {
    this.semesters.clear();
    this.courses.clear();
    this.assessments.clear();
    this.settings.clear();
    this.attendanceByCourse.clear();
    this.attendanceSessions.clear();
    this.thresholds.clear();
    this.assignments.clear();
    this.examinations.clear();
    this.timezones.clear();
    this.dashboardPrefs.clear();
    this.lectureNotes.clear();
    this.quizzes.clear();
    this.quizQuestions.clear();
    this.quizAttempts.clear();
    this.attemptAnswers.clear();
    this.topicScores.clear();
    this.studyHours.clear();
    this.studyPlans.clear();
    this.studySessions.clear();
    this.recommendationLogs.clear();
  }

  private topicKey(userId: string, courseId: string | null, topic: string) {
    return `${userId}|${courseId ?? ''}|${topic}`;
  }

  async listSemesters(userId: string): Promise<SemesterRecord[]> {
    return [...this.semesters.values()]
      .filter((s) => s.userId === userId)
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
  }

  async getSemester(id: string): Promise<SemesterRecord | null> {
    return this.semesters.get(id) ?? null;
  }

  async createSemester(input: CreateSemesterInput): Promise<SemesterRecord> {
    const now = new Date();
    const row: SemesterRecord = {
      id: newId(),
      userId: input.userId,
      name: input.name,
      startDate: input.startDate,
      endDate: input.endDate,
      isActive: input.isActive,
      status: input.status,
      createdAt: now,
      updatedAt: now,
    };
    this.semesters.set(row.id, row);
    return { ...row };
  }

  async updateSemester(id: string, input: UpdateSemesterInput): Promise<SemesterRecord> {
    const row = this.semesters.get(id);
    if (!row) throw new Error('Semester not found');
    Object.assign(row, input, { updatedAt: new Date() });
    return { ...row };
  }

  async deactivateAllSemesters(userId: string): Promise<void> {
    for (const row of this.semesters.values()) {
      if (row.userId === userId && row.isActive) {
        row.isActive = false;
        row.updatedAt = new Date();
      }
    }
  }

  async countCoursesInSemester(semesterId: string): Promise<number> {
    let count = 0;
    for (const course of this.courses.values()) {
      if (course.semesterId === semesterId) count += 1;
    }
    return count;
  }

  async archiveCoursesInSemester(semesterId: string): Promise<void> {
    for (const course of this.courses.values()) {
      if (course.semesterId === semesterId && course.status === 'active') {
        course.status = 'archived';
        course.updatedAt = new Date();
      }
    }
  }

  async deleteSemester(id: string): Promise<void> {
    this.semesters.delete(id);
  }

  async listCourses(userId: string, semesterId?: string): Promise<CourseRecord[]> {
    return [...this.courses.values()]
      .filter((c) => c.userId === userId && (!semesterId || c.semesterId === semesterId))
      .sort((a, b) => a.code.localeCompare(b.code));
  }

  async getCourse(id: string): Promise<CourseRecord | null> {
    return this.courses.get(id) ?? null;
  }

  async createCourse(input: CreateCourseInput): Promise<CourseRecord> {
    const now = new Date();
    const row: CourseRecord = {
      id: newId(),
      userId: input.userId,
      semesterId: input.semesterId,
      code: input.code,
      name: input.name,
      credits: input.credits,
      color: input.color,
      status: input.status,
      gradingOverrideJson: input.gradingOverrideJson,
      createdAt: now,
      updatedAt: now,
    };
    this.courses.set(row.id, row);
    return { ...row };
  }

  async updateCourse(id: string, input: UpdateCourseInput): Promise<CourseRecord> {
    const row = this.courses.get(id);
    if (!row) throw new Error('Course not found');
    Object.assign(row, input, { updatedAt: new Date() });
    return { ...row };
  }

  async deleteCourse(id: string): Promise<void> {
    for (const [aid, assessment] of this.assessments) {
      if (assessment.courseId === id) this.assessments.delete(aid);
    }
    this.courses.delete(id);
  }

  async listAssessments(userId: string, courseId: string): Promise<AssessmentRecord[]> {
    return [...this.assessments.values()]
      .filter((a) => a.userId === userId && a.courseId === courseId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  async listAssessmentsForUser(userId: string): Promise<AssessmentRecord[]> {
    return [...this.assessments.values()].filter((a) => a.userId === userId);
  }

  async getAssessment(id: string): Promise<AssessmentRecord | null> {
    return this.assessments.get(id) ?? null;
  }

  async createAssessment(input: CreateAssessmentInput): Promise<AssessmentRecord> {
    const now = new Date();
    const row: AssessmentRecord = {
      id: newId(),
      userId: input.userId,
      courseId: input.courseId,
      title: input.title,
      type: input.type,
      weightPct: input.weightPct,
      maxScore: input.maxScore,
      score: input.score,
      gradeLabel: input.gradeLabel,
      gradePoints: input.gradePoints,
      isExcluded: input.isExcluded,
      dueAt: input.dueAt,
      createdAt: now,
      updatedAt: now,
    };
    this.assessments.set(row.id, row);
    return { ...row };
  }

  async updateAssessment(id: string, input: UpdateAssessmentInput): Promise<AssessmentRecord> {
    const row = this.assessments.get(id);
    if (!row) throw new Error('Assessment not found');
    Object.assign(row, input, { updatedAt: new Date() });
    return { ...row };
  }

  async deleteAssessment(id: string): Promise<void> {
    this.assessments.delete(id);
  }

  async getUserGradeSettings(userId: string) {
    return this.settings.get(userId) ?? { gradeScaleJson: {}, gpaPolicyJson: {} };
  }

  async updateUserGradeSettings(
    userId: string,
    input: { gradeScaleJson?: unknown; gpaPolicyJson?: unknown },
  ) {
    const current = await this.getUserGradeSettings(userId);
    const next = {
      gradeScaleJson: input.gradeScaleJson ?? current.gradeScaleJson,
      gpaPolicyJson: input.gpaPolicyJson ?? current.gpaPolicyJson,
    };
    this.settings.set(userId, next);
    return next;
  }

  async getAttendanceRecord(courseId: string): Promise<AttendanceRecordRow | null> {
    return this.attendanceByCourse.get(courseId) ?? null;
  }

  async upsertAttendanceRecord(input: {
    userId: string;
    courseId: string;
    classesHeld: number;
    classesAttended: number;
  }): Promise<AttendanceRecordRow> {
    const existing = this.attendanceByCourse.get(input.courseId);
    const row: AttendanceRecordRow = {
      id: existing?.id ?? newId(),
      userId: input.userId,
      courseId: input.courseId,
      classesHeld: input.classesHeld,
      classesAttended: input.classesAttended,
      updatedAt: new Date(),
    };
    this.attendanceByCourse.set(input.courseId, row);
    return { ...row };
  }

  async listAttendanceRecords(userId: string): Promise<AttendanceRecordRow[]> {
    return [...this.attendanceByCourse.values()].filter((r) => r.userId === userId);
  }

  async listAttendanceSessions(userId: string, courseId: string): Promise<AttendanceSessionRow[]> {
    return [...this.attendanceSessions.values()]
      .filter((s) => s.userId === userId && s.courseId === courseId)
      .sort((a, b) => b.sessionDate.localeCompare(a.sessionDate));
  }

  async createAttendanceSession(input: {
    userId: string;
    courseId: string;
    sessionDate: string;
    status: string;
    note: string | null;
  }): Promise<AttendanceSessionRow> {
    const row: AttendanceSessionRow = {
      id: newId(),
      userId: input.userId,
      courseId: input.courseId,
      sessionDate: input.sessionDate,
      status: input.status,
      note: input.note,
      createdAt: new Date(),
    };
    this.attendanceSessions.set(row.id, row);
    return { ...row };
  }

  async getAttendanceThreshold(userId: string): Promise<number> {
    return this.thresholds.get(userId) ?? 75;
  }

  async setAttendanceThreshold(userId: string, thresholdPct: number): Promise<number> {
    this.thresholds.set(userId, thresholdPct);
    return thresholdPct;
  }

  async listAssignments(
    userId: string,
    filters?: { status?: AssignmentStatus; dueBefore?: string; courseId?: string },
  ): Promise<AssignmentRecord[]> {
    return [...this.assignments.values()]
      .filter((a) => a.userId === userId)
      .filter((a) => (filters?.status ? a.status === filters.status : true))
      .filter((a) => (filters?.courseId ? a.courseId === filters.courseId : true))
      .filter((a) => (filters?.dueBefore ? a.dueAt <= filters.dueBefore : true))
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  }

  async getAssignment(id: string): Promise<AssignmentRecord | null> {
    return this.assignments.get(id) ?? null;
  }

  async createAssignment(input: CreateAssignmentInput): Promise<AssignmentRecord> {
    const now = new Date();
    const row: AssignmentRecord = {
      id: newId(),
      userId: input.userId,
      courseId: input.courseId,
      title: input.title,
      description: input.description,
      dueAt: input.dueAt,
      estimatedMinutes: input.estimatedMinutes,
      priority: input.priority,
      status: input.status,
      completedAt: input.completedAt,
      createdAt: now,
      updatedAt: now,
    };
    this.assignments.set(row.id, row);
    return { ...row };
  }

  async updateAssignment(id: string, input: UpdateAssignmentInput): Promise<AssignmentRecord> {
    const row = this.assignments.get(id);
    if (!row) throw new Error('Assignment not found');
    Object.assign(row, input, { updatedAt: new Date() });
    return { ...row };
  }

  async deleteAssignment(id: string): Promise<void> {
    this.assignments.delete(id);
  }

  async listExaminations(
    userId: string,
    filters?: { from?: string; to?: string; courseId?: string },
  ): Promise<ExaminationRecord[]> {
    return [...this.examinations.values()]
      .filter((e) => e.userId === userId)
      .filter((e) => (filters?.courseId ? e.courseId === filters.courseId : true))
      .filter((e) => (filters?.from ? e.startsAt >= filters.from : true))
      .filter((e) => (filters?.to ? e.startsAt <= filters.to : true))
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  }

  async getExamination(id: string): Promise<ExaminationRecord | null> {
    return this.examinations.get(id) ?? null;
  }

  async createExamination(input: CreateExaminationInput): Promise<ExaminationRecord> {
    const now = new Date();
    const row: ExaminationRecord = {
      id: newId(),
      userId: input.userId,
      courseId: input.courseId,
      title: input.title,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      location: input.location,
      prepMinutes: input.prepMinutes,
      prepStatus: input.prepStatus,
      createdAt: now,
      updatedAt: now,
    };
    this.examinations.set(row.id, row);
    return { ...row };
  }

  async updateExamination(id: string, input: UpdateExaminationInput): Promise<ExaminationRecord> {
    const row = this.examinations.get(id);
    if (!row) throw new Error('Examination not found');
    Object.assign(row, input, { updatedAt: new Date() });
    return { ...row };
  }

  async deleteExamination(id: string): Promise<void> {
    this.examinations.delete(id);
  }

  async getUserTimezone(userId: string): Promise<string> {
    return this.timezones.get(userId) ?? 'Asia/Dhaka';
  }

  async setUserTimezone(userId: string, timezone: string): Promise<string> {
    this.timezones.set(userId, timezone);
    return timezone;
  }

  async getDashboardPrefs(userId: string): Promise<unknown> {
    return this.dashboardPrefs.get(userId) ?? null;
  }

  async setDashboardPrefs(userId: string, prefs: unknown): Promise<unknown> {
    this.dashboardPrefs.set(userId, prefs);
    return prefs;
  }

  async listLectureNotes(userId: string, courseId?: string): Promise<LectureNoteRecord[]> {
    return [...this.lectureNotes.values()]
      .filter((n) => n.userId === userId)
      .filter((n) => (courseId ? n.courseId === courseId : true))
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  async getLectureNote(id: string): Promise<LectureNoteRecord | null> {
    return this.lectureNotes.get(id) ?? null;
  }

  async createLectureNote(input: CreateLectureNoteInput): Promise<LectureNoteRecord> {
    const now = new Date();
    const row: LectureNoteRecord = {
      id: newId(),
      userId: input.userId,
      courseId: input.courseId,
      title: input.title,
      contentText: input.contentText,
      topicTagsJson: input.topicTagsJson,
      createdAt: now,
      updatedAt: now,
    };
    this.lectureNotes.set(row.id, row);
    return { ...row };
  }

  async updateLectureNote(id: string, input: UpdateLectureNoteInput): Promise<LectureNoteRecord> {
    const row = this.lectureNotes.get(id);
    if (!row) throw new Error('Lecture note not found');
    Object.assign(row, input, { updatedAt: new Date() });
    return { ...row };
  }

  async deleteLectureNote(id: string): Promise<void> {
    this.lectureNotes.delete(id);
    for (const [qid, quiz] of this.quizzes) {
      if (quiz.lectureNoteId === id) {
        this.quizzes.delete(qid);
        for (const [qqid, q] of this.quizQuestions) {
          if (q.quizId === qid) this.quizQuestions.delete(qqid);
        }
      }
    }
  }

  async listQuizzes(userId: string, lectureNoteId?: string): Promise<QuizRecord[]> {
    return [...this.quizzes.values()]
      .filter((q) => q.userId === userId)
      .filter((q) => (lectureNoteId ? q.lectureNoteId === lectureNoteId : true))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getQuiz(id: string): Promise<QuizRecord | null> {
    return this.quizzes.get(id) ?? null;
  }

  async createQuizWithQuestions(
    quizInput: CreateQuizInput,
    questions: CreateQuizQuestionInput[],
  ): Promise<{ quiz: QuizRecord; questions: QuizQuestionRecord[] }> {
    const quiz: QuizRecord = {
      id: newId(),
      ...quizInput,
      createdAt: new Date(),
    };
    this.quizzes.set(quiz.id, quiz);
    const created = questions.map((q) => {
      const row: QuizQuestionRecord = { id: newId(), quizId: quiz.id, ...q };
      this.quizQuestions.set(row.id, row);
      return { ...row };
    });
    return { quiz: { ...quiz }, questions: created };
  }

  async listQuizQuestions(quizId: string): Promise<QuizQuestionRecord[]> {
    return [...this.quizQuestions.values()]
      .filter((q) => q.quizId === quizId)
      .sort((a, b) => a.ordinal - b.ordinal);
  }

  async createQuizAttempt(input: { userId: string; quizId: string }): Promise<QuizAttemptRecord> {
    const row: QuizAttemptRecord = {
      id: newId(),
      userId: input.userId,
      quizId: input.quizId,
      startedAt: new Date(),
      completedAt: null,
      scorePct: null,
      correctCount: null,
      totalCount: null,
    };
    this.quizAttempts.set(row.id, row);
    return { ...row };
  }

  async getQuizAttempt(id: string): Promise<QuizAttemptRecord | null> {
    return this.quizAttempts.get(id) ?? null;
  }

  async listQuizAttempts(userId: string): Promise<QuizAttemptRecord[]> {
    return [...this.quizAttempts.values()]
      .filter((a) => a.userId === userId)
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
  }

  async completeQuizAttempt(
    attemptId: string,
    result: {
      scorePct: number;
      correctCount: number;
      totalCount: number;
      answers: Array<{ questionId: string; selectedIndex: number | null; isCorrect: boolean }>;
    },
  ): Promise<{ attempt: QuizAttemptRecord; answers: AttemptAnswerRecord[] }> {
    const attempt = this.quizAttempts.get(attemptId);
    if (!attempt) throw new Error('Attempt not found');
    attempt.completedAt = new Date();
    attempt.scorePct = result.scorePct;
    attempt.correctCount = result.correctCount;
    attempt.totalCount = result.totalCount;
    const answers = result.answers.map((a) => {
      const row: AttemptAnswerRecord = {
        id: newId(),
        attemptId,
        questionId: a.questionId,
        selectedIndex: a.selectedIndex,
        isCorrect: a.isCorrect,
      };
      this.attemptAnswers.set(row.id, row);
      return { ...row };
    });
    return { attempt: { ...attempt }, answers };
  }

  async listAttemptAnswers(attemptId: string): Promise<AttemptAnswerRecord[]> {
    return [...this.attemptAnswers.values()].filter((a) => a.attemptId === attemptId);
  }

  async listTopicScores(userId: string): Promise<TopicScoreRecord[]> {
    return [...this.topicScores.values()]
      .filter((t) => t.userId === userId)
      .sort((a, b) => a.masteryPct - b.masteryPct);
  }

  async bumpTopicScore(input: {
    userId: string;
    courseId: string | null;
    topic: string;
    correct: boolean;
  }): Promise<TopicScoreRecord> {
    const key = this.topicKey(input.userId, input.courseId, input.topic);
    const existing = this.topicScores.get(key);
    if (existing) {
      existing.attempts += 1;
      if (input.correct) existing.correct += 1;
      existing.masteryPct = (existing.correct / existing.attempts) * 100;
      existing.updatedAt = new Date();
      return { ...existing };
    }
    const row: TopicScoreRecord = {
      id: newId(),
      userId: input.userId,
      courseId: input.courseId,
      topic: input.topic,
      attempts: 1,
      correct: input.correct ? 1 : 0,
      masteryPct: input.correct ? 100 : 0,
      updatedAt: new Date(),
    };
    this.topicScores.set(key, row);
    return { ...row };
  }

  async getStudyHoursPerDay(userId: string): Promise<number> {
    return this.studyHours.get(userId) ?? 2;
  }

  async setStudyHoursPerDay(userId: string, hours: number): Promise<number> {
    this.studyHours.set(userId, hours);
    return hours;
  }

  async getLatestStudyPlan(userId: string): Promise<StudyPlanRecord | null> {
    return (
      [...this.studyPlans.values()]
        .filter((p) => p.userId === userId)
        .sort((a, b) => b.weekStart.localeCompare(a.weekStart) || b.generatedAt.getTime() - a.generatedAt.getTime())[0] ??
      null
    );
  }

  async getStudyPlan(id: string): Promise<StudyPlanRecord | null> {
    return this.studyPlans.get(id) ?? null;
  }

  async getStudyPlanByWeek(userId: string, weekStart: string): Promise<StudyPlanRecord | null> {
    return (
      [...this.studyPlans.values()].find((p) => p.userId === userId && p.weekStart === weekStart) ??
      null
    );
  }

  async createStudyPlan(input: {
    userId: string;
    weekStart: string;
    algorithmVersion: string;
    userEdited?: boolean;
  }): Promise<StudyPlanRecord> {
    const row: StudyPlanRecord = {
      id: newId(),
      userId: input.userId,
      weekStart: input.weekStart,
      generatedAt: new Date(),
      algorithmVersion: input.algorithmVersion,
      userEdited: input.userEdited ?? false,
    };
    this.studyPlans.set(row.id, row);
    return { ...row };
  }

  async markStudyPlanEdited(planId: string): Promise<void> {
    const plan = this.studyPlans.get(planId);
    if (plan) plan.userEdited = true;
  }

  async deleteAutoSessionsForPlan(planId: string): Promise<void> {
    for (const [id, s] of this.studySessions) {
      if (s.planId === planId && s.source === 'auto') this.studySessions.delete(id);
    }
  }

  async listStudySessions(planId: string): Promise<StudySessionRecord[]> {
    return [...this.studySessions.values()]
      .filter((s) => s.planId === planId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async getStudySession(id: string): Promise<StudySessionRecord | null> {
    return this.studySessions.get(id) ?? null;
  }

  async createStudySessions(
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
  ): Promise<StudySessionRecord[]> {
    return sessions.map((input) => {
      const row: StudySessionRecord = { id: newId(), ...input };
      this.studySessions.set(row.id, row);
      return { ...row };
    });
  }

  async updateStudySession(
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
  ): Promise<StudySessionRecord> {
    const row = this.studySessions.get(id);
    if (!row) throw new Error('Session not found');
    Object.assign(row, input);
    return { ...row };
  }

  async createRecommendationLog(input: {
    userId: string;
    factsJson: unknown;
    outputJson: unknown;
    provider: string;
    model: string;
    promptVersion: string;
  }): Promise<RecommendationLogRecord> {
    const row: RecommendationLogRecord = {
      id: newId(),
      userId: input.userId,
      factsJson: input.factsJson,
      outputJson: input.outputJson,
      provider: input.provider,
      model: input.model,
      promptVersion: input.promptVersion,
      createdAt: new Date(),
    };
    this.recommendationLogs.set(row.id, row);
    return { ...row };
  }

  async getLatestRecommendationLog(userId: string): Promise<RecommendationLogRecord | null> {
    return (
      [...this.recommendationLogs.values()]
        .filter((r) => r.userId === userId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0] ?? null
    );
  }
}
