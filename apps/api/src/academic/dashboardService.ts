import { parseDashboardPrefs, type DashboardPrefs } from '@studentos/shared';
import { getAttendanceInsights } from './attendanceService.js';
import { getCalendarFeed } from './calendarService.js';
import { getCumulativeGpa, getSemesterGpa } from './gpaService.js';
import { getAcademicStore } from './service.js';
import { toPublicSemester } from './types.js';

function addDaysIso(fromMs: number, days: number): string {
  return new Date(fromMs + days * 24 * 60 * 60_000).toISOString();
}

export async function getDashboard(userId: string) {
  const store = getAcademicStore();
  const [semesters, courses, rawPrefs] = await Promise.all([
    store.listSemesters(userId),
    store.listCourses(userId),
    store.getDashboardPrefs(userId),
  ]);
  const prefs = parseDashboardPrefs(rawPrefs);
  const active = semesters.find((s) => s.isActive) ?? null;
  const activeCourses = courses.filter((c) => c.status === 'active');

  const onboarding = {
    needsSemester: semesters.length === 0,
    needsCourse: semesters.length > 0 && activeCourses.length === 0,
    completed: semesters.length > 0 && activeCourses.length > 0,
  };

  const now = Date.now();
  const from = new Date(now).toISOString();
  const to = addDaysIso(now, prefs.upcomingDays);

  const [cgpaResult, semesterGpa, attendance, calendar] = await Promise.all([
    getCumulativeGpa(userId),
    active ? getSemesterGpa(userId, active.id) : Promise.resolve(null),
    getAttendanceInsights(userId),
    getCalendarFeed(userId, { from, to }),
  ]);

  const upcoming = calendar.events
    .filter((e) => !e.countdown.overdue || e.type === 'exam')
    .slice(0, 8);

  const riskHighlights = attendance.insights
    .filter((i) => i.insight.risk === 'critical' || i.insight.risk === 'watch')
    .slice(0, 5)
    .map((i) => ({
      courseId: i.courseId,
      code: i.code,
      name: i.name,
      risk: i.insight.risk,
      percent: i.insight.percent,
      nextStep: i.insight.nextSteps[0] ?? null,
    }));

  return {
    generatedAt: new Date().toISOString(),
    timezone: calendar.timezone,
    prefs,
    onboarding,
    counts: {
      semesters: semesters.length,
      courses: courses.length,
      activeCourses: activeCourses.length,
    },
    activeSemester: active ? toPublicSemester(active) : null,
    gpa: {
      cumulative: {
        cgpa: cgpaResult.cgpa,
        credits: cgpaResult.credits,
        reason: cgpaResult.reason ?? null,
      },
      semester: semesterGpa
        ? {
            semesterId: semesterGpa.semesterId,
            gpa: semesterGpa.gpa,
            credits: semesterGpa.credits,
            reason: semesterGpa.reason ?? null,
          }
        : null,
    },
    attendance: {
      thresholdPct: attendance.thresholdPct,
      summary: attendance.summary,
      highlights: riskHighlights,
    },
    upcoming: {
      from,
      to,
      events: upcoming,
    },
    /** Honest placeholders — no fabricated stats (FR-DASH-004). */
    comingSoon: {
      studyPlan: { available: true, phase: 11, href: '/app/planner' },
      recommendations: { available: true, phase: 12, href: '/app/recommendations' },
    },
  };
}

export async function getDashboardPrefsForUser(userId: string): Promise<{ prefs: DashboardPrefs }> {
  const raw = await getAcademicStore().getDashboardPrefs(userId);
  return { prefs: parseDashboardPrefs(raw) };
}

export async function updateDashboardPrefsForUser(
  userId: string,
  patch: Partial<DashboardPrefs>,
): Promise<{ prefs: DashboardPrefs }> {
  const store = getAcademicStore();
  const current = parseDashboardPrefs(await store.getDashboardPrefs(userId));
  const next = parseDashboardPrefs({ ...current, ...patch });
  await store.setDashboardPrefs(userId, next);
  return { prefs: next };
}
