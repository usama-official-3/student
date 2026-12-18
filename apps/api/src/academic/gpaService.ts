import {
  computeCgpa,
  computeSemesterGpa,
  parseGpaPolicy,
  parseGradeScale,
  simulateGpa,
  type CourseGradeInput,
  type SimulateCourseOverride,
} from '@studentos/shared';
import { AcademicError, getAcademicStore, getGradeSettings } from './service.js';

async function loadCourseInputs(userId: string): Promise<CourseGradeInput[]> {
  const store = getAcademicStore();
  const [courses, semesters, assessments] = await Promise.all([
    store.listCourses(userId),
    store.listSemesters(userId),
    store.listAssessmentsForUser(userId),
  ]);
  const semesterEnd = new Map(semesters.map((s) => [s.id, s.endDate]));
  const byCourse = new Map<string, typeof assessments>();
  for (const a of assessments) {
    const list = byCourse.get(a.courseId) ?? [];
    list.push(a);
    byCourse.set(a.courseId, list);
  }

  return courses.map((course) => ({
    id: course.id,
    code: course.code,
    name: course.name,
    credits: course.credits,
    semesterId: course.semesterId,
    semesterEndDate: semesterEnd.get(course.semesterId),
    status: course.status,
    assessments: (byCourse.get(course.id) ?? []).map((a) => ({
      id: a.id,
      title: a.title,
      type: a.type,
      weightPct: a.weightPct,
      maxScore: a.maxScore,
      score: a.score,
      gradeLabel: a.gradeLabel,
      gradePoints: a.gradePoints,
      isExcluded: a.isExcluded,
    })),
  }));
}

async function loadScalePolicy(userId: string) {
  const settings = await getGradeSettings(userId);
  return {
    scale: parseGradeScale(settings.gradeScaleJson),
    policy: parseGpaPolicy(settings.gpaPolicyJson),
  };
}

export async function getSemesterGpa(userId: string, semesterId: string) {
  const store = getAcademicStore();
  const semester = await store.getSemester(semesterId);
  if (!semester || semester.userId !== userId) {
    throw new AcademicError('Resource not found', 'NOT_FOUND', 404);
  }
  const courses = await loadCourseInputs(userId);
  const { scale, policy } = await loadScalePolicy(userId);
  const result = computeSemesterGpa(courses, scale, policy, semesterId);
  return { semesterId, scale, policy, ...result };
}

export async function getCumulativeGpa(userId: string) {
  const courses = await loadCourseInputs(userId);
  const { scale, policy } = await loadScalePolicy(userId);
  const result = computeCgpa(courses, scale, policy);
  return { scale, policy, ...result };
}

export async function runGpaSimulation(
  userId: string,
  input: { semesterId: string; overrides: SimulateCourseOverride[] },
) {
  const store = getAcademicStore();
  const semester = await store.getSemester(input.semesterId);
  if (!semester || semester.userId !== userId) {
    throw new AcademicError('Resource not found', 'NOT_FOUND', 404);
  }
  for (const override of input.overrides) {
    const course = await store.getCourse(override.courseId);
    if (!course || course.userId !== userId) {
      throw new AcademicError('Resource not found', 'NOT_FOUND', 404);
    }
  }
  const courses = await loadCourseInputs(userId);
  const { scale, policy } = await loadScalePolicy(userId);
  return simulateGpa({
    courses,
    semesterId: input.semesterId,
    overrides: input.overrides,
    scale,
    policy,
  });
}
