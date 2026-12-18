import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sigma } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import { Alert, Badge, EmptyState, Skeleton, Select } from '../components/ui';
import {
  getCumulativeGpa,
  getSemesterGpa,
  listSemesters,
  type GpaPayload,
  type Semester,
} from '../lib/academic';
import { setPageMeta } from '../lib/meta';

export function GpaPage() {
  const { accessToken } = useAuth();
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [semesterId, setSemesterId] = useState('');
  const [semesterGpa, setSemesterGpa] = useState<(GpaPayload & { gpa: number | null }) | null>(
    null,
  );
  const [cgpa, setCgpa] = useState<(GpaPayload & { cgpa: number | null }) | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPageMeta({
      title: 'GPA — STUDENTOS',
      description: 'Deterministic semester GPA and CGPA from your grade configuration.',
    });
  }, []);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    setError(null);
    try {
      const semesterData = await listSemesters(accessToken);
      setSemesters(semesterData.semesters);
      const active =
        semesterData.semesters.find((s) => s.isActive) ?? semesterData.semesters[0] ?? null;
      const selected = semesterId || active?.id || '';
      if (!semesterId && selected) setSemesterId(selected);

      const cum = await getCumulativeGpa(accessToken);
      setCgpa(cum);

      if (selected) {
        const sem = await getSemesterGpa(accessToken, selected);
        setSemesterGpa(sem);
      } else {
        setSemesterGpa(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load GPA');
    }
  }, [accessToken, semesterId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (!cgpa && !error) return <Skeleton height={220} />;

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <Sigma size={14} aria-hidden />
            Deterministic math
          </>
        }
        title="GPA"
        accent="& CGPA"
        description="Computed in shared math — AI never overrides these numbers."
        actions={
          <Link className="btn btn-secondary btn-sm" to="/app/simulator">
            What-if simulator
          </Link>
        }
      />

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      {semesters.length === 0 ? (
        <EmptyState
          title="No semesters yet"
          description="Create a semester and log course grades to see GPA."
          action={
            <Link className="btn btn-primary" to="/app/semesters">
              Create semester
            </Link>
          }
        />
      ) : (
        <>
          <AppPageStage>
            <AppPageCard title="Select semester">
              <div className="form-field">
                <label className="label" htmlFor="gpa-semester">
                  Semester
                </label>
                <Select
                  id="gpa-semester"
                  value={semesterId}
                  onChange={(e) => setSemesterId(e.target.value)}
                >
                  {semesters.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                      {s.isActive ? ' (active)' : ''}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="stat-row" style={{ marginTop: '1.25rem' }}>
                <div className="stat-tile">
                  <p className="muted" style={{ margin: 0 }}>
                    Semester GPA
                  </p>
                  <p className="stat-value mono">
                    {semesterGpa?.gpa === null || semesterGpa?.gpa === undefined
                      ? '—'
                      : semesterGpa.gpa.toFixed(2)}
                  </p>
                  <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
                    {semesterGpa?.credits ?? 0} credits
                    {semesterGpa?.reason ? ` · ${semesterGpa.reason}` : ''}
                  </p>
                </div>
                <div className="stat-tile">
                  <p className="muted" style={{ margin: 0 }}>
                    CGPA
                  </p>
                  <p className="stat-value mono">
                    {cgpa?.cgpa === null || cgpa?.cgpa === undefined ? '—' : cgpa.cgpa.toFixed(2)}
                  </p>
                  <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
                    {cgpa?.credits ?? 0} credits
                    {cgpa?.reason ? ` · ${cgpa.reason}` : ''}
                  </p>
                </div>
              </div>
            </AppPageCard>

            <AppPageAside tone="amber">
              <p className="app-page-aside-eyebrow">How it works</p>
              <h3 className="app-page-aside-title">Facts only</h3>
              <p className="app-page-aside-body">
                Letter maps and weights come from your grade config. Projections live in the
                simulator — this page never invents scores.
              </p>
              <div className="app-page-aside-icon" aria-hidden>
                <Sigma size={30} strokeWidth={1.6} />
              </div>
            </AppPageAside>
          </AppPageStage>

          <section className="panel section-stack">
            <h2 style={{ margin: 0, fontSize: '1.1rem', fontFamily: 'var(--font-sans)' }}>
              Course contributions (semester)
            </h2>
            {!semesterGpa || semesterGpa.courses.length === 0 ? (
              <p className="muted">No courses in this semester.</p>
            ) : (
              <ul className="entity-list">
                {semesterGpa.courses.map((row) => (
                  <li key={row.courseId}>
                    <Link className="entity-card" to={`/app/courses/${row.courseId}`}>
                      <div className="entity-card-main">
                        <strong>{row.code}</strong>
                        <span className="muted">
                          {row.eligible
                            ? `${row.label ?? '—'} · ${row.points?.toFixed(2) ?? '—'} pts`
                            : (row.reason ?? 'Ineligible')}
                          {row.percent !== null && row.percent !== undefined
                            ? ` · ${row.percent}%`
                            : ''}
                        </span>
                      </div>
                      <div className="entity-card-meta">
                        <span className="mono">{row.credits} cr</span>
                        {row.eligible ? (
                          <Badge tone="success">In GPA</Badge>
                        ) : (
                          <Badge tone="warning">Excluded</Badge>
                        )}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </AppPage>
  );
}
