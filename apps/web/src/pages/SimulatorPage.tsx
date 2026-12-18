import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import { Alert, Button, EmptyState, Label, Skeleton, Select } from '../components/ui';
import {
  listCourses,
  listSemesters,
  simulateGpa,
  type Course,
  type Semester,
} from '../lib/academic';
import { setPageMeta } from '../lib/meta';

type OverrideRow = { courseId: string; gradePoints: string };

export function SimulatorPage() {
  const { accessToken } = useAuth();
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [semesterId, setSemesterId] = useState('');
  const [overrides, setOverrides] = useState<OverrideRow[]>([]);
  const [result, setResult] = useState<Awaited<ReturnType<typeof simulateGpa>> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPageMeta({
      title: 'GPA simulator — STUDENTOS',
      description: 'Non-destructive what-if GPA projections.',
    });
  }, []);

  const bootstrap = useCallback(async () => {
    if (!accessToken) return;
    try {
      const [s, c] = await Promise.all([listSemesters(accessToken), listCourses(accessToken)]);
      setSemesters(s.semesters);
      setCourses(c.courses);
      const active = s.semesters.find((x) => x.isActive) ?? s.semesters[0];
      if (active) setSemesterId(active.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setReady(true);
    }
  }, [accessToken]);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    const scoped = courses.filter((c) => c.semesterId === semesterId && c.status === 'active');
    setOverrides(scoped.map((c) => ({ courseId: c.id, gradePoints: '' })));
    setResult(null);
  }, [semesterId, courses]);

  async function onRun(event: FormEvent) {
    event.preventDefault();
    if (!accessToken || !semesterId) return;
    setPending(true);
    setError(null);
    try {
      const payload = await simulateGpa(accessToken, {
        semesterId,
        overrides: overrides
          .filter((o) => o.gradePoints !== '')
          .map((o) => ({ courseId: o.courseId, gradePoints: Number(o.gradePoints) })),
      });
      setResult(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Simulation failed');
    } finally {
      setPending(false);
    }
  }

  if (!ready && !error) return <Skeleton height={200} />;

  if (!semesters.length && !error) {
    return (
      <AppPage>
        <AppPageHero
          pill={
            <>
              <FlaskConical size={14} aria-hidden />
              What-if
            </>
          }
          title="GPA"
          accent="simulator"
          description="Projections never write to the database until you save real assessments."
        />
        <EmptyState
          title="Nothing to simulate"
          description="Add a semester and courses first."
          action={
            <Link className="btn btn-primary" to="/app/semesters">
              Semesters
            </Link>
          }
        />
      </AppPage>
    );
  }

  const scopedCourses = courses.filter((c) => c.semesterId === semesterId);

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <FlaskConical size={14} aria-hidden />
            What-if
          </>
        }
        title="GPA"
        accent="simulator"
        description="Projections never write to the database until you save real assessments."
        actions={
          <Link className="btn btn-ghost btn-sm" to="/app/gpa">
            Back to GPA
          </Link>
        }
      />

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      <AppPageStage>
        <AppPageCard title="Hypothetical points">
          <form className="form" onSubmit={onRun}>
            <div className="form-field">
              <Label htmlFor="sim-semester">Semester</Label>
              <Select
                id="sim-semester"
                value={semesterId}
                onChange={(e) => setSemesterId(e.target.value)}
              >
                {semesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>

            {scopedCourses.length === 0 ? (
              <p className="muted">No courses in this semester.</p>
            ) : (
              <div className="section-stack">
                {scopedCourses.map((course) => {
                  const row = overrides.find((o) => o.courseId === course.id);
                  return (
                    <div className="form-row" key={course.id}>
                      <div>
                        <strong>
                          {course.code} — {course.name}
                        </strong>
                        <p className="muted" style={{ margin: 0 }}>
                          {course.credits} credits · leave blank to keep current grade
                        </p>
                      </div>
                      <div className="form-field">
                        <Label htmlFor={`pts-${course.id}`}>Hypothetical points</Label>
                        <input
                          id={`pts-${course.id}`}
                          className="input"
                          type="number"
                          min={0}
                          max={4.5}
                          step={0.01}
                          placeholder="e.g. 4.0"
                          value={row?.gradePoints ?? ''}
                          onChange={(e) =>
                            setOverrides((prev) =>
                              prev.map((o) =>
                                o.courseId === course.id
                                  ? { ...o, gradePoints: e.target.value }
                                  : o,
                              ),
                            )
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <Button type="submit" disabled={pending || !semesterId} className="app-page-cta">
              {pending ? 'Running…' : 'Run simulation'}
            </Button>
          </form>
        </AppPageCard>

        <AppPageAside tone="violet">
          {result ? (
            <>
              <p className="app-page-aside-eyebrow">Projected</p>
              <h3 className="app-page-aside-title">
                {result.projected.semesterGpa.gpa?.toFixed(2) ?? '—'} semester
              </h3>
              <p className="app-page-aside-body">
                CGPA {result.projected.cgpa.cgpa?.toFixed(2) ?? '—'} · Δ semester{' '}
                {result.delta.semesterGpa === null ? '—' : result.delta.semesterGpa.toFixed(2)}
              </p>
            </>
          ) : (
            <>
              <p className="app-page-aside-eyebrow">Safe sandbox</p>
              <h3 className="app-page-aside-title">Try scenarios</h3>
              <p className="app-page-aside-body">
                Enter hypothetical grade points, run the sim, then compare — nothing is saved.
              </p>
              <div className="app-page-aside-icon" aria-hidden>
                <FlaskConical size={30} strokeWidth={1.6} />
              </div>
            </>
          )}
        </AppPageAside>
      </AppPageStage>

      {pending && !result ? <Skeleton height={120} /> : null}

      {result ? (
        <section className="panel section-stack">
          <h2 style={{ margin: 0, fontSize: '1.1rem', fontFamily: 'var(--font-sans)' }}>
            Results
          </h2>
          <div className="stat-row">
            <div className="stat-tile">
              <p className="muted" style={{ margin: 0 }}>
                Current semester GPA
              </p>
              <p className="stat-value mono">
                {result.current.semesterGpa.gpa?.toFixed(2) ?? '—'}
              </p>
            </div>
            <div className="stat-tile">
              <p className="muted" style={{ margin: 0 }}>
                Projected semester GPA
              </p>
              <p className="stat-value mono">
                {result.projected.semesterGpa.gpa?.toFixed(2) ?? '—'}
              </p>
              <p className="muted" style={{ margin: 0 }}>
                Δ {result.delta.semesterGpa === null ? '—' : result.delta.semesterGpa.toFixed(2)}
              </p>
            </div>
            <div className="stat-tile">
              <p className="muted" style={{ margin: 0 }}>
                Projected CGPA
              </p>
              <p className="stat-value mono">{result.projected.cgpa.cgpa?.toFixed(2) ?? '—'}</p>
              <p className="muted" style={{ margin: 0 }}>
                Δ {result.delta.cgpa === null ? '—' : result.delta.cgpa.toFixed(2)}
              </p>
            </div>
          </div>
        </section>
      ) : null}
    </AppPage>
  );
}
