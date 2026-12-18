import { getMe } from '../auth/service.js';
import { getAcademicStore } from './service.js';
import {
  toPublicAssessment,
  toPublicAssignment,
  toPublicAttendanceRecord,
  toPublicCourse,
  toPublicExamination,
  toPublicLectureNote,
  toPublicQuiz,
  toPublicQuizAttempt,
  toPublicRecommendationLog,
  toPublicSemester,
  toPublicStudyPlan,
  toPublicStudySession,
  toPublicTopicScore,
} from './types.js';

/** Full account export for the authenticated user (FR-AUTH-011). */
export async function exportAccountData(userId: string) {
  const store = getAcademicStore();
  const user = await getMe(userId);

  const [
    semesters,
    courses,
    assessments,
    attendance,
    assignments,
    examinations,
    notes,
    quizzes,
    attempts,
    topics,
    plan,
  ] = await Promise.all([
    store.listSemesters(userId),
    store.listCourses(userId),
    store.listAssessmentsForUser(userId),
    store.listAttendanceRecords(userId),
    store.listAssignments(userId),
    store.listExaminations(userId),
    store.listLectureNotes(userId),
    store.listQuizzes(userId),
    store.listQuizAttempts(userId),
    store.listTopicScores(userId),
    store.getLatestStudyPlan(userId),
  ]);

  const sessions = plan ? await store.listStudySessions(plan.id) : [];
  const rec = await store.getLatestRecommendationLog(userId);

  return {
    exportedAt: new Date().toISOString(),
    formatVersion: 'studentos_export_v1',
    user,
    semesters: semesters.map(toPublicSemester),
    courses: courses.map(toPublicCourse),
    assessments: assessments.map(toPublicAssessment),
    attendance: attendance.map(toPublicAttendanceRecord),
    assignments: assignments.map(toPublicAssignment),
    examinations: examinations.map(toPublicExamination),
    notes: notes.map(toPublicLectureNote),
    quizzes: quizzes.map(toPublicQuiz),
    quizAttempts: attempts.map(toPublicQuizAttempt),
    topics: topics.map(toPublicTopicScore),
    studyPlan: plan
      ? {
          plan: toPublicStudyPlan(plan),
          sessions: sessions.map(toPublicStudySession),
        }
      : null,
    latestRecommendation: rec ? toPublicRecommendationLog(rec) : null,
  };
}
