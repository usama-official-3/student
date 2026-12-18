import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatInTimeZone } from '@studentos/shared';
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  LayoutDashboard,
  Lock,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import {
  Alert,
  Badge,
  Button,
  DatePicker,
  EmptyState,
  Input,
  Label,
  PageSkeleton,
} from '../components/ui';
import { Reveal } from '../motion/Reveal';
import {
  createCourse,
  createSemester,
  getDashboard,
  updateDashboardPrefs,
  type DashboardPayload,
} from '../lib/academic';
import { setPageMeta } from '../lib/meta';

function formatGpa(value: number | null): string {
  return value === null ? '—' : value.toFixed(2);
}

export function DashboardPage() {
  const { accessToken, user } = useAuth();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [prefsOpen, setPrefsOpen] = useState(false);

  useEffect(() => {
    setPageMeta({
      title: 'Dashboard — STUDENTOS',
      description: 'Action overview from your real academic data.',
    });
  }, []);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    setError(null);
    try {
      const res = await getDashboard(accessToken);
      setData(res.dashboard);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    }
  }, [accessToken]);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (!data && !error) return <PageSkeleton />;

  if (data?.onboarding.needsSemester) {
    return (
      <Reveal>
        <OnboardingWizard
          accessToken={accessToken!}
          error={error}
          onError={setError}
          onComplete={reload}
        />
      </Reveal>
    );
  }

  if (!data) {
    return (
      <Alert tone="danger" title="Error">
        {error}
      </Alert>
    );
  }

  const { prefs } = data;
  const tz = data.timezone;

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <LayoutDashboard size={14} aria-hidden />
            Overview
          </>
        }
        title="Your"
        accent="dashboard"
        description={
          <>
            {data.activeSemester ? (
              <>
                Active:{' '}
                <Link to={`/app/semesters/${data.activeSemester.id}`}>
                  {data.activeSemester.name}
                </Link>
              </>
            ) : (
              'No active semester'
            )}
            {' · '}
            {data.counts.semesters} semester{data.counts.semesters === 1 ? '' : 's'} ·{' '}
            {data.counts.activeCourses} course{data.counts.activeCourses === 1 ? '' : 's'}
          </>
        }
        actions={
          <div className="hero-actions">
            <Button type="button" variant="ghost" size="sm" onClick={() => setPrefsOpen((v) => !v)}>
              {prefsOpen ? 'Hide prefs' : 'Prefs'}
            </Button>
            <Badge tone={user?.emailVerified ? 'success' : 'warning'}>
              {user?.emailVerified ? 'Verified' : 'Unverified'}
            </Badge>
          </div>
        }
      />

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      {data.onboarding.needsCourse ? (
        <Alert tone="warning" title="Add a course">
          You have a semester but no active courses yet.{' '}
          <Link to="/app/courses/new">Create your first course</Link>
        </Alert>
      ) : null}

      {prefsOpen ? (
        <PrefsPanel
          accessToken={accessToken!}
          prefs={prefs}
          onSaved={async () => {
            await reload();
            setPrefsOpen(false);
          }}
          onError={setError}
        />
      ) : null}

      <AppPageStage>
        <AppPageCard title="At a glance">
          <div className="stat-row">
            {prefs.showGpa ? (
              <Link className="stat-tile dash-link-tile" to="/app/gpa">
                <span className="muted">Semester GPA</span>
                <p className="stat-value">{formatGpa(data.gpa.semester?.gpa ?? null)}</p>
                <span className="muted">CGPA {formatGpa(data.gpa.cumulative.cgpa)}</span>
              </Link>
            ) : null}
            {prefs.showAttendance ? (
              <Link className="stat-tile dash-link-tile" to="/app/attendance">
                <span className="muted">Attendance</span>
                <p className="stat-value">
                  {data.attendance.summary.critical + data.attendance.summary.watch}
                </p>
                <span className="muted">
                  at risk · threshold {data.attendance.thresholdPct}%
                </span>
              </Link>
            ) : null}
            {prefs.showDeadlines ? (
              <Link className="stat-tile dash-link-tile" to="/app/calendar">
                <span className="muted">Upcoming</span>
                <p className="stat-value">{data.upcoming.events.length}</p>
                <span className="muted">next {prefs.upcomingDays} days</span>
              </Link>
            ) : null}
            {prefs.showRisks ? (
              <Link className="stat-tile dash-link-tile" to="/app/risks">
                <span className="muted">Critical</span>
                <p className="stat-value">{data.attendance.summary.critical}</p>
                <span className="muted">{data.attendance.summary.watch} watch</span>
              </Link>
            ) : null}
          </div>

          {prefs.showDeadlines ? (
            <div style={{ marginTop: '1.5rem' }}>
              <div className="page-header" style={{ margin: '0 0 0.75rem' }}>
                <h3 style={{ margin: 0, fontSize: '1rem', fontFamily: 'var(--font-sans)' }}>
                  Deadlines & exams
                </h3>
                <Link className="btn btn-ghost btn-sm" to="/app/assignments">
                  Assignments
                </Link>
              </div>
              {data.upcoming.events.length === 0 ? (
                <EmptyState
                  title="Nothing due soon"
                  description={`No assignments or exams in the next ${prefs.upcomingDays} days.`}
                  action={
                    <Link className="btn btn-secondary btn-sm" to="/app/calendar">
                      Open calendar
                    </Link>
                  }
                />
              ) : (
                <ul className="entity-list">
                  {data.upcoming.events.map((event) => (
                    <li key={`${event.type}-${event.id}`} className="entity-card">
                      <div className="entity-card-main">
                        <strong>
                          {event.title}
                          {event.courseCode ? ` · ${event.courseCode}` : ''}
                        </strong>
                        <span className="muted">
                          {formatInTimeZone(event.startsAt, tz)} · {event.countdown.label}
                        </span>
                      </div>
                      <Badge tone={event.type === 'exam' ? 'warning' : 'neutral'}>
                        {event.type}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </AppPageCard>

        <AppPageAside tone="sky">
          {prefs.showRisks && data.attendance.highlights.length > 0 ? (
            <>
              <p className="app-page-aside-eyebrow">Watch</p>
              <h3 className="app-page-aside-title">Attendance risks</h3>
              <ul className="app-page-aside-list">
                {data.attendance.highlights.slice(0, 4).map((row) => (
                  <li key={row.courseId}>
                    <Link to="/app/attendance">
                      <strong>
                        {row.code} · {row.risk}
                      </strong>
                      <span>{row.nextStep}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link className="btn btn-ghost btn-sm" to="/app/risks" style={{ marginTop: '0.75rem' }}>
                All risks
              </Link>
            </>
          ) : (
            <>
              <p className="app-page-aside-eyebrow">Next</p>
              <h3 className="app-page-aside-title">Stay ahead</h3>
              <p className="app-page-aside-body">
                Check GPA, log attendance, and open planner when you need a weekly plan.
              </p>
              <div className="hero-actions" style={{ marginTop: '1rem', flexWrap: 'wrap' }}>
                {data.comingSoon.studyPlan.available ? (
                  <Link className="btn btn-secondary btn-sm" to="/app/planner">
                    Study planner
                  </Link>
                ) : null}
                {data.comingSoon.recommendations.available ? (
                  <Link className="btn btn-secondary btn-sm" to="/app/recommendations">
                    Recommendations
                  </Link>
                ) : null}
                <Link className="btn btn-ghost btn-sm" to="/app/gpa">
                  GPA
                </Link>
              </div>
              <div className="app-page-aside-icon" aria-hidden>
                <LayoutDashboard size={30} strokeWidth={1.6} />
              </div>
            </>
          )}
        </AppPageAside>
      </AppPageStage>
    </AppPage>
  );
}

function PrefsPanel({
  accessToken,
  prefs,
  onSaved,
  onError,
}: {
  accessToken: string;
  prefs: DashboardPayload['prefs'];
  onSaved: () => Promise<void>;
  onError: (msg: string | null) => void;
}) {
  const [showGpa, setShowGpa] = useState(prefs.showGpa);
  const [showAttendance, setShowAttendance] = useState(prefs.showAttendance);
  const [showDeadlines, setShowDeadlines] = useState(prefs.showDeadlines);
  const [showRisks, setShowRisks] = useState(prefs.showRisks);
  const [upcomingDays, setUpcomingDays] = useState(String(prefs.upcomingDays));
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    onError(null);
    try {
      await updateDashboardPrefs(accessToken, {
        showGpa,
        showAttendance,
        showDeadlines,
        showRisks,
        upcomingDays: Number(upcomingDays),
      });
      await onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not save prefs');
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="panel narrow form" onSubmit={onSubmit}>
      <h2 style={{ margin: 0, fontSize: '1.05rem', fontFamily: 'var(--font-sans)' }}>
        Dashboard preferences
      </h2>
      <label className="check-row">
        <input type="checkbox" checked={showGpa} onChange={(e) => setShowGpa(e.target.checked)} />
        Show GPA
      </label>
      <label className="check-row">
        <input
          type="checkbox"
          checked={showAttendance}
          onChange={(e) => setShowAttendance(e.target.checked)}
        />
        Show attendance summary
      </label>
      <label className="check-row">
        <input
          type="checkbox"
          checked={showDeadlines}
          onChange={(e) => setShowDeadlines(e.target.checked)}
        />
        Show deadlines
      </label>
      <label className="check-row">
        <input
          type="checkbox"
          checked={showRisks}
          onChange={(e) => setShowRisks(e.target.checked)}
        />
        Show risks
      </label>
      <div className="form-field">
        <Label htmlFor="dash-days">Upcoming window (days)</Label>
        <Input
          id="dash-days"
          type="number"
          min={1}
          max={60}
          value={upcomingDays}
          onChange={(e) => setUpcomingDays(e.target.value)}
        />
      </div>
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? 'Saving…' : 'Save preferences'}
      </Button>
    </form>
  );
}

function OnboardingWizard({
  accessToken,
  error,
  onError,
  onComplete,
}: {
  accessToken: string;
  error: string | null;
  onError: (msg: string | null) => void;
  onComplete: () => Promise<void>;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const [semesterId, setSemesterId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [code, setCode] = useState('');
  const [courseName, setCourseName] = useState('');
  const [credits, setCredits] = useState('3');

  async function createFirstSemester(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    onError(null);
    try {
      const res = await createSemester(accessToken, {
        name,
        startDate,
        endDate,
        activate: true,
      });
      setSemesterId(res.semester.id);
      setStep(2);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not create semester');
    } finally {
      setPending(false);
    }
  }

  async function createFirstCourse(event: FormEvent) {
    event.preventDefault();
    if (!semesterId) return;
    setPending(true);
    onError(null);
    try {
      await createCourse(accessToken, {
        semesterId,
        code,
        name: courseName,
        credits: Number(credits),
      });
      await onComplete();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not create course');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="onboarding-wrap">
      <header className="onboarding-hero">
        <span className="onboarding-pill">
          <Sparkles size={14} aria-hidden />
          Welcome back, Student!
        </span>
        <h1 className="onboarding-title">
          Get <span>started</span>
        </h1>
        <p className="muted onboarding-sub">
          Step {step} of 2 — real data only, no demo stats.
        </p>
      </header>

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      {step === 1 ? (
        <section className="onboarding-stage">
          <div className="onboarding-card">
            <form className="form" onSubmit={createFirstSemester}>
              <h2 className="onboarding-card-title">Create your first semester</h2>
              <div className="form-field">
                <Label htmlFor="ob-name">Name</Label>
                <Input
                  id="ob-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Fall 2026"
                  required
                />
              </div>
              <div className="form-row">
                <div className="form-field">
                  <Label htmlFor="ob-start">Start Date</Label>
                  <DatePicker
                    id="ob-start"
                    value={startDate}
                    onChange={(next) => {
                      setStartDate(next);
                      if (endDate && next && endDate < next) setEndDate('');
                    }}
                    required
                    placeholder="Start date"
                  />
                </div>
                <div className="form-field">
                  <Label htmlFor="ob-end">End Date</Label>
                  <DatePicker
                    id="ob-end"
                    value={endDate}
                    onChange={setEndDate}
                    required
                    min={startDate || undefined}
                    placeholder="End date"
                  />
                </div>
              </div>
              <Button type="submit" disabled={pending} className="onboarding-cta">
                {pending ? 'Saving…' : 'Continue'}
                {!pending ? <ArrowRight size={18} aria-hidden /> : null}
              </Button>
            </form>
          </div>
          <aside className="onboarding-visual" aria-hidden>
            <p className="onboarding-script">Better Learning, Brighter Future</p>
            <div className="onboarding-orb onboarding-orb-a" />
            <div className="onboarding-orb onboarding-orb-b" />
            <div className="onboarding-stack">
              <span className="onboarding-stack-icon">
                <BookOpen size={28} strokeWidth={1.6} />
              </span>
              <span className="onboarding-stack-icon accent">
                <GraduationCap size={34} strokeWidth={1.5} />
              </span>
            </div>
          </aside>
        </section>
      ) : (
        <section className="onboarding-stage single">
          <div className="onboarding-card">
            <form className="form" onSubmit={createFirstCourse}>
              <h2 className="onboarding-card-title">Add a course (optional)</h2>
              <div className="form-row">
                <div className="form-field">
                  <Label htmlFor="ob-code">Code</Label>
                  <Input
                    id="ob-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="CS101"
                    required
                  />
                </div>
                <div className="form-field">
                  <Label htmlFor="ob-credits">Credits</Label>
                  <Input
                    id="ob-credits"
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={credits}
                    onChange={(e) => setCredits(e.target.value)}
                    placeholder="3"
                    required
                  />
                </div>
              </div>
              <div className="form-field">
                <Label htmlFor="ob-course">Course name</Label>
                <Input
                  id="ob-course"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  placeholder="Introduction to Computing"
                  required
                />
              </div>
              <div className="hero-actions">
                <Button type="submit" disabled={pending} className="onboarding-cta">
                  {pending ? 'Saving…' : 'Finish'}
                  {!pending ? <ArrowRight size={18} aria-hidden /> : null}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={pending}
                  onClick={() => {
                    void onComplete();
                  }}
                >
                  Skip for now
                </Button>
              </div>
            </form>
          </div>
        </section>
      )}

      <div className="onboarding-features">
        <article className="onboarding-feature">
          <span className="onboarding-feature-icon teal">
            <Sparkles size={18} aria-hidden />
          </span>
          <div>
            <h3>Easy to Use</h3>
            <p>Clean screens that stay out of your way.</p>
          </div>
        </article>
        <article className="onboarding-feature">
          <span className="onboarding-feature-icon blue">
            <Lock size={18} aria-hidden />
          </span>
          <div>
            <h3>Secure</h3>
            <p>Your academic data stays private.</p>
          </div>
        </article>
        <article className="onboarding-feature">
          <span className="onboarding-feature-icon sky">
            <Zap size={18} aria-hidden />
          </span>
          <div>
            <h3>Fast</h3>
            <p>Built for quick weekly check-ins.</p>
          </div>
        </article>
        <article className="onboarding-feature">
          <span className="onboarding-feature-icon mint">
            <GraduationCap size={18} aria-hidden />
          </span>
          <div>
            <h3>Built for Students</h3>
            <p>Semesters, GPA, and study in one place.</p>
          </div>
        </article>
      </div>
    </div>
  );
}
