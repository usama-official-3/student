import { Prisma } from '@prisma/client';
import { getPrisma } from '../db.js';
import type {
  AcademicStore,
  CreateAssessmentInput,
  CreateAssignmentInput,
  CreateCourseInput,
  CreateExaminationInput,
  CreateLectureNoteInput,
  CreateQuizInput,
  CreateQuizQuestionInput,
  CreateSemesterInput,
  UpdateAssessmentInput,
  UpdateAssignmentInput,
  UpdateCourseInput,
  UpdateExaminationInput,
  UpdateLectureNoteInput,
  UpdateSemesterInput,
} from './store.js';
import {
  toDateOnly,
  type AssessmentRecord,
  type AssignmentRecord,
  type AssignmentStatus,
  type AttemptAnswerRecord,
  type AttendanceRecordRow,
  type AttendanceSessionRow,
  type CourseRecord,
  type CourseStatus,
  type ExaminationRecord,
  type LectureNoteRecord,
  type PrepStatus,
  type QuizAttemptRecord,
  type QuizQuestionRecord,
  type QuizRecord,
  type RecommendationLogRecord,
  type SemesterRecord,
  type SemesterStatus,
  type StudyPlanRecord,
  type StudySessionRecord,
  type TopicScoreRecord,
} from './types.js';

function mapSemester(row: {
  id: string;
  userId: string;
  name: string;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}): SemesterRecord {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    startDate: toDateOnly(row.startDate),
    endDate: toDateOnly(row.endDate),
    isActive: row.isActive,
    status: row.status as SemesterStatus,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapCourse(row: {
  id: string;
  userId: string;
  semesterId: string;
  code: string;
  name: string;
  credits: Prisma.Decimal | number;
  color: string | null;
  status: string;
  gradingOverrideJson: Prisma.JsonValue | null;
  createdAt: Date;
  updatedAt: Date;
}): CourseRecord {
  return {
    id: row.id,
    userId: row.userId,
    semesterId: row.semesterId,
    code: row.code,
    name: row.name,
    credits: Number(row.credits),
    color: row.color,
    status: row.status as CourseStatus,
    gradingOverrideJson: row.gradingOverrideJson,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export class PrismaAcademicStore implements AcademicStore {
  private client() {
    const prisma = getPrisma();
    if (!prisma) {
      throw new Error('DATABASE_URL is required for prisma academic store');
    }
    return prisma;
  }

  async listSemesters(userId: string): Promise<SemesterRecord[]> {
    const rows = await this.client().semester.findMany({
      where: { userId },
      orderBy: { startDate: 'desc' },
    });
    return rows.map(mapSemester);
  }

  async getSemester(id: string): Promise<SemesterRecord | null> {
    const row = await this.client().semester.findUnique({ where: { id } });
    return row ? mapSemester(row) : null;
  }

  async createSemester(input: CreateSemesterInput): Promise<SemesterRecord> {
    const row = await this.client().semester.create({
      data: {
        userId: input.userId,
        name: input.name,
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
        isActive: input.isActive,
        status: input.status,
      },
    });
    return mapSemester(row);
  }

  async updateSemester(id: string, input: UpdateSemesterInput): Promise<SemesterRecord> {
    const row = await this.client().semester.update({
      where: { id },
      data: {
        name: input.name,
        startDate: input.startDate ? new Date(input.startDate) : undefined,
        endDate: input.endDate ? new Date(input.endDate) : undefined,
        isActive: input.isActive,
        status: input.status,
      },
    });
    return mapSemester(row);
  }

  async deactivateAllSemesters(userId: string): Promise<void> {
    await this.client().semester.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false },
    });
  }

  async countCoursesInSemester(semesterId: string): Promise<number> {
    return this.client().course.count({ where: { semesterId } });
  }

  async archiveCoursesInSemester(semesterId: string): Promise<void> {
    await this.client().course.updateMany({
      where: { semesterId, status: 'active' },
      data: { status: 'archived' },
    });
  }

  async deleteSemester(id: string): Promise<void> {
    await this.client().semester.delete({ where: { id } });
  }

  async listCourses(userId: string, semesterId?: string): Promise<CourseRecord[]> {
    const rows = await this.client().course.findMany({
      where: { userId, ...(semesterId ? { semesterId } : {}) },
      orderBy: { code: 'asc' },
    });
    return rows.map(mapCourse);
  }

  async getCourse(id: string): Promise<CourseRecord | null> {
    const row = await this.client().course.findUnique({ where: { id } });
    return row ? mapCourse(row) : null;
  }

  async createCourse(input: CreateCourseInput): Promise<CourseRecord> {
    const row = await this.client().course.create({
      data: {
        userId: input.userId,
        semesterId: input.semesterId,
        code: input.code,
        name: input.name,
        credits: input.credits,
        color: input.color,
        status: input.status,
        gradingOverrideJson:
          input.gradingOverrideJson === null
            ? Prisma.JsonNull
            : (input.gradingOverrideJson as Prisma.InputJsonValue | undefined),
      },
    });
    return mapCourse(row);
  }

  async updateCourse(id: string, input: UpdateCourseInput): Promise<CourseRecord> {
    const row = await this.client().course.update({
      where: { id },
      data: {
        semesterId: input.semesterId,
        code: input.code,
        name: input.name,
        credits: input.credits,
        color: input.color === undefined ? undefined : input.color,
        status: input.status,
        gradingOverrideJson:
          input.gradingOverrideJson === undefined
            ? undefined
            : input.gradingOverrideJson === null
              ? Prisma.JsonNull
              : (input.gradingOverrideJson as Prisma.InputJsonValue),
      },
    });
    return mapCourse(row);
  }

  async deleteCourse(id: string): Promise<void> {
    await this.client().course.delete({ where: { id } });
  }

  private mapAssessment(row: {
    id: string;
    userId: string;
    courseId: string;
    title: string;
    type: string;
    weightPct: Prisma.Decimal | number;
    maxScore: Prisma.Decimal | number;
    score: Prisma.Decimal | number | null;
    gradeLabel: string | null;
    gradePoints: Prisma.Decimal | number | null;
    isExcluded: boolean;
    dueAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }): AssessmentRecord {
    return {
      id: row.id,
      userId: row.userId,
      courseId: row.courseId,
      title: row.title,
      type: row.type,
      weightPct: Number(row.weightPct),
      maxScore: Number(row.maxScore),
      score: row.score === null ? null : Number(row.score),
      gradeLabel: row.gradeLabel,
      gradePoints: row.gradePoints === null ? null : Number(row.gradePoints),
      isExcluded: row.isExcluded,
      dueAt: row.dueAt ? row.dueAt.toISOString() : null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async listAssessments(userId: string, courseId: string): Promise<AssessmentRecord[]> {
    const rows = await this.client().assessment.findMany({
      where: { userId, courseId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((r) => this.mapAssessment(r));
  }

  async listAssessmentsForUser(userId: string): Promise<AssessmentRecord[]> {
    const rows = await this.client().assessment.findMany({ where: { userId } });
    return rows.map((r) => this.mapAssessment(r));
  }

  async getAssessment(id: string): Promise<AssessmentRecord | null> {
    const row = await this.client().assessment.findUnique({ where: { id } });
    return row ? this.mapAssessment(row) : null;
  }

  async createAssessment(input: CreateAssessmentInput): Promise<AssessmentRecord> {
    const row = await this.client().assessment.create({
      data: {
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
        dueAt: input.dueAt ? new Date(input.dueAt) : null,
      },
    });
    return this.mapAssessment(row);
  }

  async updateAssessment(id: string, input: UpdateAssessmentInput): Promise<AssessmentRecord> {
    const row = await this.client().assessment.update({
      where: { id },
      data: {
        title: input.title,
        type: input.type,
        weightPct: input.weightPct,
        maxScore: input.maxScore,
        score: input.score === undefined ? undefined : input.score,
        gradeLabel: input.gradeLabel === undefined ? undefined : input.gradeLabel,
        gradePoints: input.gradePoints === undefined ? undefined : input.gradePoints,
        isExcluded: input.isExcluded,
        dueAt:
          input.dueAt === undefined ? undefined : input.dueAt ? new Date(input.dueAt) : null,
      },
    });
    return this.mapAssessment(row);
  }

  async deleteAssessment(id: string): Promise<void> {
    await this.client().assessment.delete({ where: { id } });
  }

  async getUserGradeSettings(userId: string) {
    const settings = await this.client().userSettings.findUnique({ where: { userId } });
    return {
      gradeScaleJson: settings?.gradeScaleJson ?? {},
      gpaPolicyJson: settings?.gpaPolicyJson ?? {},
    };
  }

  async updateUserGradeSettings(
    userId: string,
    input: { gradeScaleJson?: unknown; gpaPolicyJson?: unknown },
  ) {
    const row = await this.client().userSettings.upsert({
      where: { userId },
      create: {
        userId,
        gradeScaleJson: (input.gradeScaleJson ?? {}) as Prisma.InputJsonValue,
        gpaPolicyJson: (input.gpaPolicyJson ?? {}) as Prisma.InputJsonValue,
      },
      update: {
        gradeScaleJson:
          input.gradeScaleJson === undefined
            ? undefined
            : (input.gradeScaleJson as Prisma.InputJsonValue),
        gpaPolicyJson:
          input.gpaPolicyJson === undefined
            ? undefined
            : (input.gpaPolicyJson as Prisma.InputJsonValue),
      },
    });
    return {
      gradeScaleJson: row.gradeScaleJson,
      gpaPolicyJson: row.gpaPolicyJson,
    };
  }

  private mapAttendance(row: {
    id: string;
    userId: string;
    courseId: string;
    classesHeld: number;
    classesAttended: number;
    updatedAt: Date;
  }): AttendanceRecordRow {
    return row;
  }

  private mapSession(row: {
    id: string;
    userId: string;
    courseId: string;
    sessionDate: Date;
    status: string;
    note: string | null;
    createdAt: Date;
  }): AttendanceSessionRow {
    return {
      id: row.id,
      userId: row.userId,
      courseId: row.courseId,
      sessionDate: toDateOnly(row.sessionDate),
      status: row.status,
      note: row.note,
      createdAt: row.createdAt,
    };
  }

  async getAttendanceRecord(courseId: string): Promise<AttendanceRecordRow | null> {
    const row = await this.client().attendanceRecord.findUnique({ where: { courseId } });
    return row ? this.mapAttendance(row) : null;
  }

  async upsertAttendanceRecord(input: {
    userId: string;
    courseId: string;
    classesHeld: number;
    classesAttended: number;
  }): Promise<AttendanceRecordRow> {
    const row = await this.client().attendanceRecord.upsert({
      where: { courseId: input.courseId },
      create: {
        userId: input.userId,
        courseId: input.courseId,
        classesHeld: input.classesHeld,
        classesAttended: input.classesAttended,
      },
      update: {
        classesHeld: input.classesHeld,
        classesAttended: input.classesAttended,
      },
    });
    return this.mapAttendance(row);
  }

  async listAttendanceRecords(userId: string): Promise<AttendanceRecordRow[]> {
    const rows = await this.client().attendanceRecord.findMany({ where: { userId } });
    return rows.map((r) => this.mapAttendance(r));
  }

  async listAttendanceSessions(userId: string, courseId: string): Promise<AttendanceSessionRow[]> {
    const rows = await this.client().attendanceSession.findMany({
      where: { userId, courseId },
      orderBy: { sessionDate: 'desc' },
    });
    return rows.map((r) => this.mapSession(r));
  }

  async createAttendanceSession(input: {
    userId: string;
    courseId: string;
    sessionDate: string;
    status: string;
    note: string | null;
  }): Promise<AttendanceSessionRow> {
    const row = await this.client().attendanceSession.create({
      data: {
        userId: input.userId,
        courseId: input.courseId,
        sessionDate: new Date(input.sessionDate),
        status: input.status,
        note: input.note,
      },
    });
    return this.mapSession(row);
  }

  async getAttendanceThreshold(userId: string): Promise<number> {
    const settings = await this.client().userSettings.findUnique({ where: { userId } });
    return settings ? Number(settings.attendanceThresholdPct) : 75;
  }

  async setAttendanceThreshold(userId: string, thresholdPct: number): Promise<number> {
    const row = await this.client().userSettings.upsert({
      where: { userId },
      create: {
        userId,
        gradeScaleJson: {},
        gpaPolicyJson: {},
        attendanceThresholdPct: thresholdPct,
      },
      update: { attendanceThresholdPct: thresholdPct },
    });
    return Number(row.attendanceThresholdPct);
  }

  private mapAssignment(row: {
    id: string;
    userId: string;
    courseId: string;
    title: string;
    description: string | null;
    dueAt: Date;
    estimatedMinutes: number;
    priority: string;
    status: string;
    completedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }): AssignmentRecord {
    return {
      id: row.id,
      userId: row.userId,
      courseId: row.courseId,
      title: row.title,
      description: row.description,
      dueAt: row.dueAt.toISOString(),
      estimatedMinutes: row.estimatedMinutes,
      priority: row.priority as AssignmentRecord['priority'],
      status: row.status as AssignmentStatus,
      completedAt: row.completedAt ? row.completedAt.toISOString() : null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private mapExamination(row: {
    id: string;
    userId: string;
    courseId: string;
    title: string;
    startsAt: Date;
    endsAt: Date | null;
    location: string | null;
    prepMinutes: number;
    prepStatus: string;
    createdAt: Date;
    updatedAt: Date;
  }): ExaminationRecord {
    return {
      id: row.id,
      userId: row.userId,
      courseId: row.courseId,
      title: row.title,
      startsAt: row.startsAt.toISOString(),
      endsAt: row.endsAt ? row.endsAt.toISOString() : null,
      location: row.location,
      prepMinutes: row.prepMinutes,
      prepStatus: row.prepStatus as PrepStatus,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async listAssignments(
    userId: string,
    filters?: { status?: AssignmentStatus; dueBefore?: string; courseId?: string },
  ): Promise<AssignmentRecord[]> {
    const rows = await this.client().assignment.findMany({
      where: {
        userId,
        ...(filters?.status ? { status: filters.status } : {}),
        ...(filters?.courseId ? { courseId: filters.courseId } : {}),
        ...(filters?.dueBefore ? { dueAt: { lte: new Date(filters.dueBefore) } } : {}),
      },
      orderBy: { dueAt: 'asc' },
    });
    return rows.map((r) => this.mapAssignment(r));
  }

  async getAssignment(id: string): Promise<AssignmentRecord | null> {
    const row = await this.client().assignment.findUnique({ where: { id } });
    return row ? this.mapAssignment(row) : null;
  }

  async createAssignment(input: CreateAssignmentInput): Promise<AssignmentRecord> {
    const row = await this.client().assignment.create({
      data: {
        userId: input.userId,
        courseId: input.courseId,
        title: input.title,
        description: input.description,
        dueAt: new Date(input.dueAt),
        estimatedMinutes: input.estimatedMinutes,
        priority: input.priority,
        status: input.status,
        completedAt: input.completedAt ? new Date(input.completedAt) : null,
      },
    });
    return this.mapAssignment(row);
  }

  async updateAssignment(id: string, input: UpdateAssignmentInput): Promise<AssignmentRecord> {
    const row = await this.client().assignment.update({
      where: { id },
      data: {
        courseId: input.courseId,
        title: input.title,
        description: input.description,
        dueAt: input.dueAt ? new Date(input.dueAt) : undefined,
        estimatedMinutes: input.estimatedMinutes,
        priority: input.priority,
        status: input.status,
        completedAt:
          input.completedAt === undefined
            ? undefined
            : input.completedAt
              ? new Date(input.completedAt)
              : null,
      },
    });
    return this.mapAssignment(row);
  }

  async deleteAssignment(id: string): Promise<void> {
    await this.client().assignment.delete({ where: { id } });
  }

  async listExaminations(
    userId: string,
    filters?: { from?: string; to?: string; courseId?: string },
  ): Promise<ExaminationRecord[]> {
    const rows = await this.client().examination.findMany({
      where: {
        userId,
        ...(filters?.courseId ? { courseId: filters.courseId } : {}),
        ...(filters?.from || filters?.to
          ? {
              startsAt: {
                ...(filters.from ? { gte: new Date(filters.from) } : {}),
                ...(filters.to ? { lte: new Date(filters.to) } : {}),
              },
            }
          : {}),
      },
      orderBy: { startsAt: 'asc' },
    });
    return rows.map((r) => this.mapExamination(r));
  }

  async getExamination(id: string): Promise<ExaminationRecord | null> {
    const row = await this.client().examination.findUnique({ where: { id } });
    return row ? this.mapExamination(row) : null;
  }

  async createExamination(input: CreateExaminationInput): Promise<ExaminationRecord> {
    const row = await this.client().examination.create({
      data: {
        userId: input.userId,
        courseId: input.courseId,
        title: input.title,
        startsAt: new Date(input.startsAt),
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
        location: input.location,
        prepMinutes: input.prepMinutes,
        prepStatus: input.prepStatus,
      },
    });
    return this.mapExamination(row);
  }

  async updateExamination(id: string, input: UpdateExaminationInput): Promise<ExaminationRecord> {
    const row = await this.client().examination.update({
      where: { id },
      data: {
        courseId: input.courseId,
        title: input.title,
        startsAt: input.startsAt ? new Date(input.startsAt) : undefined,
        endsAt:
          input.endsAt === undefined ? undefined : input.endsAt ? new Date(input.endsAt) : null,
        location: input.location,
        prepMinutes: input.prepMinutes,
        prepStatus: input.prepStatus,
      },
    });
    return this.mapExamination(row);
  }

  async deleteExamination(id: string): Promise<void> {
    await this.client().examination.delete({ where: { id } });
  }

  async getUserTimezone(userId: string): Promise<string> {
    const user = await this.client().user.findUnique({ where: { id: userId } });
    return user?.timezone ?? 'Asia/Dhaka';
  }

  async setUserTimezone(userId: string, timezone: string): Promise<string> {
    const user = await this.client().user.update({
      where: { id: userId },
      data: { timezone },
    });
    return user.timezone;
  }

  async getDashboardPrefs(userId: string): Promise<unknown> {
    const settings = await this.client().userSettings.findUnique({ where: { userId } });
    return settings?.dashboardPrefsJson ?? null;
  }

  async setDashboardPrefs(userId: string, prefs: unknown): Promise<unknown> {
    const row = await this.client().userSettings.upsert({
      where: { userId },
      create: {
        userId,
        dashboardPrefsJson: prefs as Prisma.InputJsonValue,
      },
      update: {
        dashboardPrefsJson: prefs as Prisma.InputJsonValue,
      },
    });
    return row.dashboardPrefsJson;
  }

  private mapNote(row: {
    id: string;
    userId: string;
    courseId: string | null;
    title: string;
    contentText: string;
    topicTagsJson: Prisma.JsonValue;
    createdAt: Date;
    updatedAt: Date;
  }): LectureNoteRecord {
    return {
      id: row.id,
      userId: row.userId,
      courseId: row.courseId,
      title: row.title,
      contentText: row.contentText,
      topicTagsJson: row.topicTagsJson,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private mapQuiz(row: {
    id: string;
    userId: string;
    lectureNoteId: string;
    courseId: string | null;
    title: string;
    provider: string;
    model: string;
    promptVersion: string;
    status: string;
    createdAt: Date;
  }): QuizRecord {
    return { ...row };
  }

  private mapQuestion(row: {
    id: string;
    quizId: string;
    ordinal: number;
    topic: string;
    difficulty: string;
    stem: string;
    optionsJson: Prisma.JsonValue;
    correctIndex: number;
    explanation: string;
  }): QuizQuestionRecord {
    return {
      id: row.id,
      quizId: row.quizId,
      ordinal: row.ordinal,
      topic: row.topic,
      difficulty: row.difficulty,
      stem: row.stem,
      optionsJson: Array.isArray(row.optionsJson)
        ? (row.optionsJson as string[])
        : [],
      correctIndex: row.correctIndex,
      explanation: row.explanation,
    };
  }

  private mapAttempt(row: {
    id: string;
    userId: string;
    quizId: string;
    startedAt: Date;
    completedAt: Date | null;
    scorePct: Prisma.Decimal | null;
    correctCount: number | null;
    totalCount: number | null;
  }): QuizAttemptRecord {
    return {
      id: row.id,
      userId: row.userId,
      quizId: row.quizId,
      startedAt: row.startedAt,
      completedAt: row.completedAt,
      scorePct: row.scorePct === null ? null : Number(row.scorePct),
      correctCount: row.correctCount,
      totalCount: row.totalCount,
    };
  }

  async listLectureNotes(userId: string, courseId?: string): Promise<LectureNoteRecord[]> {
    const rows = await this.client().lectureNote.findMany({
      where: { userId, ...(courseId ? { courseId } : {}) },
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map((r) => this.mapNote(r));
  }

  async getLectureNote(id: string): Promise<LectureNoteRecord | null> {
    const row = await this.client().lectureNote.findUnique({ where: { id } });
    return row ? this.mapNote(row) : null;
  }

  async createLectureNote(input: CreateLectureNoteInput): Promise<LectureNoteRecord> {
    const row = await this.client().lectureNote.create({
      data: {
        userId: input.userId,
        courseId: input.courseId,
        title: input.title,
        contentText: input.contentText,
        topicTagsJson: input.topicTagsJson as Prisma.InputJsonValue,
      },
    });
    return this.mapNote(row);
  }

  async updateLectureNote(id: string, input: UpdateLectureNoteInput): Promise<LectureNoteRecord> {
    const row = await this.client().lectureNote.update({
      where: { id },
      data: {
        courseId: input.courseId,
        title: input.title,
        contentText: input.contentText,
        topicTagsJson:
          input.topicTagsJson === undefined
            ? undefined
            : (input.topicTagsJson as Prisma.InputJsonValue),
      },
    });
    return this.mapNote(row);
  }

  async deleteLectureNote(id: string): Promise<void> {
    await this.client().lectureNote.delete({ where: { id } });
  }

  async listQuizzes(userId: string, lectureNoteId?: string): Promise<QuizRecord[]> {
    const rows = await this.client().quiz.findMany({
      where: { userId, ...(lectureNoteId ? { lectureNoteId } : {}) },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => this.mapQuiz(r));
  }

  async getQuiz(id: string): Promise<QuizRecord | null> {
    const row = await this.client().quiz.findUnique({ where: { id } });
    return row ? this.mapQuiz(row) : null;
  }

  async createQuizWithQuestions(
    quizInput: CreateQuizInput,
    questions: CreateQuizQuestionInput[],
  ): Promise<{ quiz: QuizRecord; questions: QuizQuestionRecord[] }> {
    const row = await this.client().quiz.create({
      data: {
        userId: quizInput.userId,
        lectureNoteId: quizInput.lectureNoteId,
        courseId: quizInput.courseId,
        title: quizInput.title,
        provider: quizInput.provider,
        model: quizInput.model,
        promptVersion: quizInput.promptVersion,
        status: quizInput.status,
        questions: {
          create: questions.map((q) => ({
            ordinal: q.ordinal,
            topic: q.topic,
            difficulty: q.difficulty,
            stem: q.stem,
            optionsJson: q.optionsJson,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
          })),
        },
      },
      include: { questions: { orderBy: { ordinal: 'asc' } } },
    });
    return {
      quiz: this.mapQuiz(row),
      questions: row.questions.map((q) => this.mapQuestion(q)),
    };
  }

  async listQuizQuestions(quizId: string): Promise<QuizQuestionRecord[]> {
    const rows = await this.client().quizQuestion.findMany({
      where: { quizId },
      orderBy: { ordinal: 'asc' },
    });
    return rows.map((r) => this.mapQuestion(r));
  }

  async createQuizAttempt(input: { userId: string; quizId: string }): Promise<QuizAttemptRecord> {
    const row = await this.client().quizAttempt.create({
      data: { userId: input.userId, quizId: input.quizId },
    });
    return this.mapAttempt(row);
  }

  async getQuizAttempt(id: string): Promise<QuizAttemptRecord | null> {
    const row = await this.client().quizAttempt.findUnique({ where: { id } });
    return row ? this.mapAttempt(row) : null;
  }

  async listQuizAttempts(userId: string): Promise<QuizAttemptRecord[]> {
    const rows = await this.client().quizAttempt.findMany({
      where: { userId },
      orderBy: { startedAt: 'desc' },
    });
    return rows.map((r) => this.mapAttempt(r));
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
    const [attempt] = await this.client().$transaction([
      this.client().quizAttempt.update({
        where: { id: attemptId },
        data: {
          completedAt: new Date(),
          scorePct: result.scorePct,
          correctCount: result.correctCount,
          totalCount: result.totalCount,
        },
      }),
      this.client().attemptAnswer.createMany({
        data: result.answers.map((a) => ({
          attemptId,
          questionId: a.questionId,
          selectedIndex: a.selectedIndex,
          isCorrect: a.isCorrect,
        })),
      }),
    ]);
    const answers = await this.listAttemptAnswers(attemptId);
    return { attempt: this.mapAttempt(attempt), answers };
  }

  async listAttemptAnswers(attemptId: string): Promise<AttemptAnswerRecord[]> {
    const rows = await this.client().attemptAnswer.findMany({ where: { attemptId } });
    return rows.map((r) => ({
      id: r.id,
      attemptId: r.attemptId,
      questionId: r.questionId,
      selectedIndex: r.selectedIndex,
      isCorrect: r.isCorrect,
    }));
  }

  async listTopicScores(userId: string): Promise<TopicScoreRecord[]> {
    const rows = await this.client().topicScore.findMany({
      where: { userId },
      orderBy: { masteryPct: 'asc' },
    });
    return rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      courseId: r.courseId,
      topic: r.topic,
      attempts: r.attempts,
      correct: r.correct,
      masteryPct: Number(r.masteryPct),
      updatedAt: r.updatedAt,
    }));
  }

  async bumpTopicScore(input: {
    userId: string;
    courseId: string | null;
    topic: string;
    correct: boolean;
  }): Promise<TopicScoreRecord> {
    const existing = await this.client().topicScore.findFirst({
      where: {
        userId: input.userId,
        topic: input.topic,
        courseId: input.courseId,
      },
    });
    if (existing) {
      const attempts = existing.attempts + 1;
      const correct = existing.correct + (input.correct ? 1 : 0);
      const row = await this.client().topicScore.update({
        where: { id: existing.id },
        data: {
          attempts,
          correct,
          masteryPct: (correct / attempts) * 100,
        },
      });
      return {
        id: row.id,
        userId: row.userId,
        courseId: row.courseId,
        topic: row.topic,
        attempts: row.attempts,
        correct: row.correct,
        masteryPct: Number(row.masteryPct),
        updatedAt: row.updatedAt,
      };
    }
    const row = await this.client().topicScore.create({
      data: {
        userId: input.userId,
        courseId: input.courseId,
        topic: input.topic,
        attempts: 1,
        correct: input.correct ? 1 : 0,
        masteryPct: input.correct ? 100 : 0,
      },
    });
    return {
      id: row.id,
      userId: row.userId,
      courseId: row.courseId,
      topic: row.topic,
      attempts: row.attempts,
      correct: row.correct,
      masteryPct: Number(row.masteryPct),
      updatedAt: row.updatedAt,
    };
  }

  private mapPlan(row: {
    id: string;
    userId: string;
    weekStart: Date;
    generatedAt: Date;
    algorithmVersion: string;
    userEdited: boolean;
  }): StudyPlanRecord {
    return {
      id: row.id,
      userId: row.userId,
      weekStart: toDateOnly(row.weekStart),
      generatedAt: row.generatedAt,
      algorithmVersion: row.algorithmVersion,
      userEdited: row.userEdited,
    };
  }

  private mapStudySession(row: {
    id: string;
    planId: string;
    userId: string;
    courseId: string | null;
    title: string;
    topic: string | null;
    scheduledDate: Date;
    startMinute: number;
    durationMinutes: number;
    priorityScore: Prisma.Decimal;
    source: string;
    status: string;
    sortOrder: number;
  }): StudySessionRecord {
    return {
      id: row.id,
      planId: row.planId,
      userId: row.userId,
      courseId: row.courseId,
      title: row.title,
      topic: row.topic,
      scheduledDate: toDateOnly(row.scheduledDate),
      startMinute: row.startMinute,
      durationMinutes: row.durationMinutes,
      priorityScore: Number(row.priorityScore),
      source: row.source,
      status: row.status,
      sortOrder: row.sortOrder,
    };
  }

  async getStudyHoursPerDay(userId: string): Promise<number> {
    const settings = await this.client().userSettings.findUnique({ where: { userId } });
    return settings ? Number(settings.studyHoursPerDay) : 2;
  }

  async setStudyHoursPerDay(userId: string, hours: number): Promise<number> {
    const row = await this.client().userSettings.upsert({
      where: { userId },
      create: { userId, studyHoursPerDay: hours },
      update: { studyHoursPerDay: hours },
    });
    return Number(row.studyHoursPerDay);
  }

  async getLatestStudyPlan(userId: string): Promise<StudyPlanRecord | null> {
    const row = await this.client().studyPlan.findFirst({
      where: { userId },
      orderBy: [{ weekStart: 'desc' }, { generatedAt: 'desc' }],
    });
    return row ? this.mapPlan(row) : null;
  }

  async getStudyPlan(id: string): Promise<StudyPlanRecord | null> {
    const row = await this.client().studyPlan.findUnique({ where: { id } });
    return row ? this.mapPlan(row) : null;
  }

  async getStudyPlanByWeek(userId: string, weekStart: string): Promise<StudyPlanRecord | null> {
    const row = await this.client().studyPlan.findFirst({
      where: { userId, weekStart: new Date(`${weekStart}T00:00:00.000Z`) },
    });
    return row ? this.mapPlan(row) : null;
  }

  async createStudyPlan(input: {
    userId: string;
    weekStart: string;
    algorithmVersion: string;
    userEdited?: boolean;
  }): Promise<StudyPlanRecord> {
    const row = await this.client().studyPlan.create({
      data: {
        userId: input.userId,
        weekStart: new Date(`${input.weekStart}T00:00:00.000Z`),
        algorithmVersion: input.algorithmVersion,
        userEdited: input.userEdited ?? false,
      },
    });
    return this.mapPlan(row);
  }

  async markStudyPlanEdited(planId: string): Promise<void> {
    await this.client().studyPlan.update({
      where: { id: planId },
      data: { userEdited: true },
    });
  }

  async deleteAutoSessionsForPlan(planId: string): Promise<void> {
    await this.client().studySession.deleteMany({
      where: { planId, source: 'auto' },
    });
  }

  async listStudySessions(planId: string): Promise<StudySessionRecord[]> {
    const rows = await this.client().studySession.findMany({
      where: { planId },
      orderBy: { sortOrder: 'asc' },
    });
    return rows.map((r) => this.mapStudySession(r));
  }

  async getStudySession(id: string): Promise<StudySessionRecord | null> {
    const row = await this.client().studySession.findUnique({ where: { id } });
    return row ? this.mapStudySession(row) : null;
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
    if (sessions.length === 0) return [];
    await this.client().studySession.createMany({
      data: sessions.map((s) => ({
        planId: s.planId,
        userId: s.userId,
        courseId: s.courseId,
        title: s.title,
        topic: s.topic,
        scheduledDate: new Date(`${s.scheduledDate}T00:00:00.000Z`),
        startMinute: s.startMinute,
        durationMinutes: s.durationMinutes,
        priorityScore: s.priorityScore,
        source: s.source,
        status: s.status,
        sortOrder: s.sortOrder,
      })),
    });
    return this.listStudySessions(sessions[0]!.planId);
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
    const row = await this.client().studySession.update({
      where: { id },
      data: {
        title: input.title,
        topic: input.topic,
        scheduledDate: input.scheduledDate
          ? new Date(`${input.scheduledDate}T00:00:00.000Z`)
          : undefined,
        startMinute: input.startMinute,
        durationMinutes: input.durationMinutes,
        status: input.status,
        sortOrder: input.sortOrder,
        courseId: input.courseId,
      },
    });
    return this.mapStudySession(row);
  }

  async createRecommendationLog(input: {
    userId: string;
    factsJson: unknown;
    outputJson: unknown;
    provider: string;
    model: string;
    promptVersion: string;
  }): Promise<RecommendationLogRecord> {
    const row = await this.client().recommendationLog.create({
      data: {
        userId: input.userId,
        factsJson: input.factsJson as Prisma.InputJsonValue,
        outputJson: input.outputJson as Prisma.InputJsonValue,
        provider: input.provider,
        model: input.model,
        promptVersion: input.promptVersion,
      },
    });
    return {
      id: row.id,
      userId: row.userId,
      factsJson: row.factsJson,
      outputJson: row.outputJson,
      provider: row.provider,
      model: row.model,
      promptVersion: row.promptVersion,
      createdAt: row.createdAt,
    };
  }

  async getLatestRecommendationLog(userId: string): Promise<RecommendationLogRecord | null> {
    const row = await this.client().recommendationLog.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    if (!row) return null;
    return {
      id: row.id,
      userId: row.userId,
      factsJson: row.factsJson,
      outputJson: row.outputJson,
      provider: row.provider,
      model: row.model,
      promptVersion: row.promptVersion,
      createdAt: row.createdAt,
    };
  }
}
