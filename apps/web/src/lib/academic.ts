import { apiFetch } from './api';

export type Semester = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  status: 'active' | 'archived';
  createdAt: string;
  updatedAt: string;
};

export type Course = {
  id: string;
  semesterId: string;
  code: string;
  name: string;
  credits: number;
  color: string | null;
  status: 'active' | 'archived' | 'dropped';
  gradingOverrideJson: unknown | null;
  createdAt: string;
  updatedAt: string;
};

export function listSemesters(accessToken: string) {
  return apiFetch<{ semesters: Semester[] }>('/semesters', { accessToken });
}

export function createSemester(
  accessToken: string,
  body: { name: string; startDate: string; endDate: string; activate?: boolean },
) {
  return apiFetch<{ semester: Semester }>('/semesters', {
    method: 'POST',
    accessToken,
    body: JSON.stringify(body),
  });
}

export function getSemester(accessToken: string, id: string) {
  return apiFetch<{ semester: Semester }>(`/semesters/${id}`, { accessToken });
}

export function updateSemester(
  accessToken: string,
  id: string,
  body: Partial<{ name: string; startDate: string; endDate: string; status: 'active' | 'archived' }>,
) {
  return apiFetch<{ semester: Semester }>(`/semesters/${id}`, {
    method: 'PATCH',
    accessToken,
    body: JSON.stringify(body),
  });
}

export function activateSemester(accessToken: string, id: string) {
  return apiFetch<{ semester: Semester }>(`/semesters/${id}/activate`, {
    method: 'POST',
    accessToken,
  });
}

export function deleteSemester(accessToken: string, id: string, force = false) {
  return apiFetch<{ archived: boolean; deleted: boolean }>(`/semesters/${id}`, {
    method: 'DELETE',
    accessToken,
    body: JSON.stringify({ force }),
  });
}

export function listCourses(accessToken: string, semesterId?: string) {
  const q = semesterId ? `?semesterId=${encodeURIComponent(semesterId)}` : '';
  return apiFetch<{ courses: Course[] }>(`/courses${q}`, { accessToken });
}

export function createCourse(
  accessToken: string,
  body: {
    semesterId: string;
    code: string;
    name: string;
    credits: number;
    color?: string | null;
  },
) {
  return apiFetch<{ course: Course }>('/courses', {
    method: 'POST',
    accessToken,
    body: JSON.stringify(body),
  });
}

export function getCourse(accessToken: string, id: string) {
  return apiFetch<{ course: Course }>(`/courses/${id}`, { accessToken });
}

export function updateCourse(
  accessToken: string,
  id: string,
  body: Partial<{
    semesterId: string;
    code: string;
    name: string;
    credits: number;
    color: string | null;
    status: 'active' | 'archived' | 'dropped';
  }>,
) {
  return apiFetch<{ course: Course }>(`/courses/${id}`, {
    method: 'PATCH',
    accessToken,
    body: JSON.stringify(body),
  });
}

export function deleteCourse(accessToken: string, id: string) {
  return apiFetch<void>(`/courses/${id}`, {
    method: 'DELETE',
    accessToken,
  });
}

export type Assessment = {
  id: string;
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
  createdAt: string;
  updatedAt: string;
};

export type GpaPayload = {
  gpa?: number | null;
  cgpa?: number | null;
  qualityPoints: number;
  credits: number;
  reason?: string;
  courses: Array<{
    courseId: string;
    code: string;
    credits: number;
    semesterId: string;
    eligible: boolean;
    reason?: string;
    points: number | null;
    label: string | null;
    percent: number | null;
  }>;
};

export function listAssessments(accessToken: string, courseId: string) {
  return apiFetch<{ assessments: Assessment[] }>(`/courses/${courseId}/assessments`, {
    accessToken,
  });
}

export function createAssessment(
  accessToken: string,
  courseId: string,
  body: {
    title: string;
    type: string;
    weightPct: number;
    maxScore: number;
    score?: number | null;
    gradeLabel?: string | null;
    gradePoints?: number | null;
    isExcluded?: boolean;
  },
) {
  return apiFetch<{ assessment: Assessment }>(`/courses/${courseId}/assessments`, {
    method: 'POST',
    accessToken,
    body: JSON.stringify(body),
  });
}

export function updateAssessment(
  accessToken: string,
  id: string,
  body: Partial<{
    title: string;
    type: string;
    weightPct: number;
    maxScore: number;
    score: number | null;
    gradeLabel: string | null;
    gradePoints: number | null;
    isExcluded: boolean;
  }>,
) {
  return apiFetch<{ assessment: Assessment }>(`/assessments/${id}`, {
    method: 'PATCH',
    accessToken,
    body: JSON.stringify(body),
  });
}

export function deleteAssessment(accessToken: string, id: string) {
  return apiFetch<void>(`/assessments/${id}`, { method: 'DELETE', accessToken });
}

export function getSemesterGpa(accessToken: string, semesterId: string) {
  return apiFetch<GpaPayload & { semesterId: string; gpa: number | null }>(
    `/gpa/semester/${semesterId}`,
    { accessToken },
  );
}

export function getCumulativeGpa(accessToken: string) {
  return apiFetch<GpaPayload & { cgpa: number | null }>('/gpa/cumulative', { accessToken });
}

export function simulateGpa(
  accessToken: string,
  body: {
    semesterId: string;
    overrides: Array<{
      courseId: string;
      gradeLabel?: string;
      gradePoints?: number;
      percent?: number;
    }>;
  },
) {
  return apiFetch<{
    current: { semesterGpa: GpaPayload & { gpa: number | null }; cgpa: GpaPayload & { cgpa: number | null } };
    projected: { semesterGpa: GpaPayload & { gpa: number | null }; cgpa: GpaPayload & { cgpa: number | null } };
    delta: { semesterGpa: number | null; cgpa: number | null };
  }>('/gpa/simulate', {
    method: 'POST',
    accessToken,
    body: JSON.stringify(body),
  });
}

export type AttendanceInsight = {
  percent: number | null;
  reason?: string;
  risk: 'safe' | 'watch' | 'critical' | 'unknown';
  thresholdPct: number;
  bunkBudget: number | null;
  bunkAssumption: string;
  recoveryNeed: number | null;
  recoveryStatus: string;
  recoveryExplanation: string;
  nextSteps: string[];
};

export type AttendanceRecord = {
  id: string;
  courseId: string;
  classesHeld: number;
  classesAttended: number;
  updatedAt: string;
};

export function getCourseAttendance(accessToken: string, courseId: string) {
  return apiFetch<{
    record: AttendanceRecord | null;
    insight: AttendanceInsight;
    thresholdPct: number;
  }>(`/courses/${courseId}/attendance`, { accessToken });
}

export function putCourseAttendance(
  accessToken: string,
  courseId: string,
  body: { classesHeld: number; classesAttended: number; remainingClasses?: number | null },
) {
  return apiFetch<{
    record: AttendanceRecord;
    insight: AttendanceInsight;
    thresholdPct: number;
  }>(`/courses/${courseId}/attendance`, {
    method: 'PUT',
    accessToken,
    body: JSON.stringify(body),
  });
}

export function addAttendanceSession(
  accessToken: string,
  courseId: string,
  body: { sessionDate: string; status: string; note?: string | null },
) {
  return apiFetch<{
    session: { id: string; sessionDate: string; status: string };
    record: AttendanceRecord | null;
    insight: AttendanceInsight;
  }>(`/courses/${courseId}/attendance/sessions`, {
    method: 'POST',
    accessToken,
    body: JSON.stringify(body),
  });
}

export function getAttendanceInsights(accessToken: string) {
  return apiFetch<{
    thresholdPct: number;
    summary: {
      total: number;
      critical: number;
      watch: number;
      safe: number;
      unknown: number;
    };
    insights: Array<{
      courseId: string;
      code: string;
      name: string;
      semesterId: string;
      record: AttendanceRecord | null;
      insight: AttendanceInsight;
    }>;
  }>('/attendance/insights', { accessToken });
}

export function updateAttendanceThreshold(accessToken: string, thresholdPct: number) {
  return apiFetch<{ thresholdPct: number }>('/attendance/threshold', {
    method: 'PATCH',
    accessToken,
    body: JSON.stringify({ thresholdPct }),
  });
}

export type Assignment = {
  id: string;
  courseId: string;
  title: string;
  description: string | null;
  dueAt: string;
  estimatedMinutes: number;
  priority: 'low' | 'medium' | 'high';
  status: 'todo' | 'in_progress' | 'done' | 'cancelled';
  completedAt: string | null;
};

export type Examination = {
  id: string;
  courseId: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
  location: string | null;
  prepMinutes: number;
  prepStatus: 'not_started' | 'in_progress' | 'ready';
};

export type CalendarEvent = {
  id: string;
  type: 'assignment' | 'exam';
  title: string;
  courseId: string;
  courseCode: string | null;
  startsAt: string;
  endsAt: string | null;
  countdown: { msUntil: number; overdue: boolean; label: string };
  status?: string;
  priority?: string;
  location?: string | null;
  prepStatus?: string;
};

export function listAssignments(
  accessToken: string,
  filters?: { status?: string; dueBefore?: string; courseId?: string },
) {
  const params = new URLSearchParams();
  if (filters?.status) params.set('status', filters.status);
  if (filters?.dueBefore) params.set('dueBefore', filters.dueBefore);
  if (filters?.courseId) params.set('courseId', filters.courseId);
  const q = params.toString();
  return apiFetch<{ assignments: Assignment[] }>(`/assignments${q ? `?${q}` : ''}`, {
    accessToken,
  });
}

export function createAssignment(
  accessToken: string,
  body: {
    courseId: string;
    title: string;
    description?: string | null;
    dueAt: string;
    estimatedMinutes: number;
    priority?: string;
    status?: string;
  },
) {
  return apiFetch<{ assignment: Assignment }>('/assignments', {
    method: 'POST',
    accessToken,
    body: JSON.stringify(body),
  });
}

export function updateAssignment(
  accessToken: string,
  id: string,
  body: Partial<Assignment>,
) {
  return apiFetch<{ assignment: Assignment }>(`/assignments/${id}`, {
    method: 'PATCH',
    accessToken,
    body: JSON.stringify(body),
  });
}

export function deleteAssignment(accessToken: string, id: string) {
  return apiFetch<void>(`/assignments/${id}`, { method: 'DELETE', accessToken });
}

export function listExaminations(
  accessToken: string,
  filters?: { from?: string; to?: string; courseId?: string },
) {
  const params = new URLSearchParams();
  if (filters?.from) params.set('from', filters.from);
  if (filters?.to) params.set('to', filters.to);
  if (filters?.courseId) params.set('courseId', filters.courseId);
  const q = params.toString();
  return apiFetch<{ examinations: Examination[] }>(`/examinations${q ? `?${q}` : ''}`, {
    accessToken,
  });
}

export function createExamination(
  accessToken: string,
  body: {
    courseId: string;
    title: string;
    startsAt: string;
    endsAt?: string | null;
    location?: string | null;
    prepMinutes?: number;
    prepStatus?: string;
  },
) {
  return apiFetch<{ examination: Examination }>('/examinations', {
    method: 'POST',
    accessToken,
    body: JSON.stringify(body),
  });
}

export function updateExamination(
  accessToken: string,
  id: string,
  body: Partial<Examination>,
) {
  return apiFetch<{ examination: Examination }>(`/examinations/${id}`, {
    method: 'PATCH',
    accessToken,
    body: JSON.stringify(body),
  });
}

export function deleteExamination(accessToken: string, id: string) {
  return apiFetch<void>(`/examinations/${id}`, { method: 'DELETE', accessToken });
}

export function getCalendar(accessToken: string, from: string, to: string) {
  const q = new URLSearchParams({ from, to });
  return apiFetch<{ timezone: string; from: string; to: string; events: CalendarEvent[] }>(
    `/calendar?${q}`,
    { accessToken },
  );
}

export function updateCalendarTimezone(accessToken: string, timezone: string) {
  return apiFetch<{ timezone: string }>('/calendar/timezone', {
    method: 'PATCH',
    accessToken,
    body: JSON.stringify({ timezone }),
  });
}

export type DashboardPrefs = {
  showGpa: boolean;
  showAttendance: boolean;
  showDeadlines: boolean;
  showRisks: boolean;
  upcomingDays: number;
};

export type DashboardPayload = {
  generatedAt: string;
  timezone: string;
  prefs: DashboardPrefs;
  onboarding: {
    needsSemester: boolean;
    needsCourse: boolean;
    completed: boolean;
  };
  counts: {
    semesters: number;
    courses: number;
    activeCourses: number;
  };
  activeSemester: Semester | null;
  gpa: {
    cumulative: { cgpa: number | null; credits: number; reason: string | null };
    semester: {
      semesterId: string;
      gpa: number | null;
      credits: number;
      reason: string | null;
    } | null;
  };
  attendance: {
    thresholdPct: number;
    summary: {
      total: number;
      critical: number;
      watch: number;
      safe: number;
      unknown: number;
    };
    highlights: Array<{
      courseId: string;
      code: string;
      name: string;
      risk: string;
      percent: number | null;
      nextStep: string | null;
    }>;
  };
  upcoming: {
    from: string;
    to: string;
    events: CalendarEvent[];
  };
  comingSoon: {
    studyPlan: { available: boolean; phase: number; href?: string };
    recommendations: { available: boolean; phase: number; href?: string };
  };
};

export function getDashboard(accessToken: string) {
  return apiFetch<{ dashboard: DashboardPayload }>('/dashboard', { accessToken });
}

export function updateDashboardPrefs(accessToken: string, body: Partial<DashboardPrefs>) {
  return apiFetch<{ prefs: DashboardPrefs }>('/dashboard/prefs', {
    method: 'PATCH',
    accessToken,
    body: JSON.stringify(body),
  });
}

export type LectureNote = {
  id: string;
  courseId: string | null;
  title: string;
  contentText: string;
  topicTagsJson: unknown;
  createdAt: string;
  updatedAt: string;
};

export type QuizSummary = {
  id: string;
  lectureNoteId: string;
  courseId: string | null;
  title: string;
  provider: string;
  model: string;
  promptVersion: string;
  status: string;
  createdAt: string;
};

export type PlayableQuestion = {
  id: string;
  ordinal: number;
  topic: string;
  difficulty: string;
  stem: string;
  options: string[];
};

export type QuizAttempt = {
  id: string;
  quizId: string;
  startedAt: string;
  completedAt: string | null;
  scorePct: number | null;
  correctCount: number | null;
  totalCount: number | null;
};

export type TopicScore = {
  id: string;
  courseId: string | null;
  topic: string;
  attempts: number;
  correct: number;
  masteryPct: number;
  updatedAt: string;
};

export function listNotes(accessToken: string, courseId?: string) {
  const q = courseId ? `?courseId=${encodeURIComponent(courseId)}` : '';
  return apiFetch<{ notes: LectureNote[] }>(`/notes${q}`, { accessToken });
}

export function createNote(
  accessToken: string,
  body: { title: string; contentText: string; courseId?: string | null; topicTags?: string[] },
) {
  return apiFetch<{ note: LectureNote }>('/notes', {
    method: 'POST',
    accessToken,
    body: JSON.stringify(body),
  });
}

export function getNote(accessToken: string, id: string) {
  return apiFetch<{ note: LectureNote }>(`/notes/${id}`, { accessToken });
}

export function updateNote(
  accessToken: string,
  id: string,
  body: Partial<{ title: string; contentText: string; courseId: string | null; topicTags: string[] }>,
) {
  return apiFetch<{ note: LectureNote }>(`/notes/${id}`, {
    method: 'PATCH',
    accessToken,
    body: JSON.stringify(body),
  });
}

export function deleteNote(accessToken: string, id: string) {
  return apiFetch<void>(`/notes/${id}`, { method: 'DELETE', accessToken });
}

export function generateQuiz(
  accessToken: string,
  noteId: string,
  body: { questionCount?: number; difficulty?: string },
) {
  return apiFetch<{ quiz: QuizSummary; questionCount: number; truncated: boolean }>(
    `/notes/${noteId}/generate-quiz`,
    {
      method: 'POST',
      accessToken,
      body: JSON.stringify(body),
    },
  );
}

export function listQuizzes(accessToken: string, lectureNoteId?: string) {
  const q = lectureNoteId ? `?lectureNoteId=${encodeURIComponent(lectureNoteId)}` : '';
  return apiFetch<{ quizzes: QuizSummary[] }>(`/quizzes${q}`, { accessToken });
}

export function getQuiz(accessToken: string, id: string) {
  return apiFetch<{ quiz: QuizSummary; questions: PlayableQuestion[] }>(`/quizzes/${id}`, {
    accessToken,
  });
}

export function startQuizAttempt(accessToken: string, quizId: string) {
  return apiFetch<{
    attempt: QuizAttempt;
    quiz: QuizSummary;
    questions: PlayableQuestion[];
  }>(`/quizzes/${quizId}/attempts`, { method: 'POST', accessToken });
}

export function submitQuizAttempt(
  accessToken: string,
  attemptId: string,
  answers: Array<{ questionId: string; selectedIndex: number | null }>,
) {
  return apiFetch<{
    attempt: QuizAttempt;
    results: Array<{
      questionId: string;
      selectedIndex: number | null;
      isCorrect: boolean;
      correctIndex: number;
      explanation: string;
      topic: string;
      stem: string;
      options: string[];
    }>;
  }>(`/quizzes/attempts/${attemptId}/submit`, {
    method: 'POST',
    accessToken,
    body: JSON.stringify({ answers }),
  });
}

export function listQuizAttempts(accessToken: string) {
  return apiFetch<{ attempts: QuizAttempt[] }>('/quizzes/attempts', { accessToken });
}

export function listTopics(accessToken: string) {
  return apiFetch<{ topics: TopicScore[] }>('/topics', { accessToken });
}

export type StudyPlan = {
  id: string;
  weekStart: string;
  generatedAt: string;
  algorithmVersion: string;
  userEdited: boolean;
};

export type StudySession = {
  id: string;
  planId: string;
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
};

export function getCurrentPlan(accessToken: string) {
  return apiFetch<{ plan: StudyPlan | null; sessions: StudySession[] }>('/planner/current', {
    accessToken,
  });
}

export function generatePlan(
  accessToken: string,
  body: { weekStart: string; availableMinutesPerDay?: number },
) {
  return apiFetch<{
    plan: StudyPlan;
    sessions: StudySession[];
    meta: {
      algorithmVersion: string;
      availableMinutesPerDay: number;
      candidateCount: number;
      unscheduled: Array<{ candidateId: string; title: string; remainingMinutes: number }>;
      reason: string | null;
      warnings: string[];
      conflictPolicy: string;
    };
  }>('/planner/generate', {
    method: 'POST',
    accessToken,
    body: JSON.stringify(body),
  });
}

export function updatePlanSession(
  accessToken: string,
  id: string,
  body: Partial<{
    title: string;
    scheduledDate: string;
    startMinute: number;
    durationMinutes: number;
    status: string;
    sortOrder: number;
  }>,
) {
  return apiFetch<{ session: StudySession; warnings: string[] }>(`/planner/sessions/${id}`, {
    method: 'PATCH',
    accessToken,
    body: JSON.stringify(body),
  });
}

export function createManualSession(
  accessToken: string,
  body: {
    title: string;
    scheduledDate: string;
    startMinute?: number;
    durationMinutes?: number;
    topic?: string | null;
  },
) {
  return apiFetch<{ session: StudySession }>('/planner/sessions', {
    method: 'POST',
    accessToken,
    body: JSON.stringify(body),
  });
}

export type RecommendationFacts = {
  generatedAt: string;
  activeSemesterName: string | null;
  gpa: { cumulative: number | null; semester: number | null; credits: number };
  attendance: { thresholdPct: number; critical: number; watch: number; safe: number };
  upcoming: {
    assignmentCount: number;
    examCount: number;
    nextDeadlineAt: string | null;
    nextExamAt: string | null;
  };
  topics: { weak: Array<{ topic: string; masteryPct: number }> };
  planner: { hasPlan: boolean; plannedSessions: number };
  availabilityMinutesPerDay: number;
};

export type RecommendationBundle = {
  id: string;
  createdAt: string;
  provider: string;
  model: string;
  promptVersion: string;
  source: 'ai' | 'fallback';
  aiError: { code: string; message: string } | null;
  facts: RecommendationFacts;
  items: Array<{
    title: string;
    rationale: string;
    actionRoute: string;
    priority: 'low' | 'medium' | 'high';
  }>;
};

export function getLatestRecommendations(accessToken: string) {
  return apiFetch<{ recommendations: RecommendationBundle | null }>('/recommendations/latest', {
    accessToken,
  });
}

export function generateRecommendations(accessToken: string) {
  return apiFetch<{ recommendations: RecommendationBundle }>('/recommendations/generate', {
    method: 'POST',
    accessToken,
  });
}
