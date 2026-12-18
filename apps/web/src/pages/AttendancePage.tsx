import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import { Alert, Badge, Button, EmptyState, Input, Label, Skeleton } from '../components/ui';
import {
  getAttendanceInsights,
  putCourseAttendance,
  updateAttendanceThreshold,
  type AttendanceInsight,
} from '../lib/academic';
import { setPageMeta } from '../lib/meta';

function riskTone(risk: AttendanceInsight['risk']): 'success' | 'warning' | 'danger' | 'neutral' {
  if (risk === 'safe') return 'success';
  if (risk === 'watch') return 'warning';
  if (risk === 'critical') return 'danger';
  return 'neutral';
}

export function AttendancePage() {
  const { accessToken } = useAuth();
  const [data, setData] = useState<Awaited<ReturnType<typeof getAttendanceInsights>> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [threshold, setThreshold] = useState('75');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [held, setHeld] = useState('0');
  const [attended, setAttended] = useState('0');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setPageMeta({
      title: 'Attendance — STUDENTOS',
      description: 'Attendance percent, risk, bunk budget, and recovery estimates.',
    });
  }, []);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    setError(null);
    try {
      const insights = await getAttendanceInsights(accessToken);
      setData(insights);
      setThreshold(String(insights.thresholdPct));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attendance');
    }
  }, [accessToken]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function onSaveThreshold(event: FormEvent) {
    event.preventDefault();
    if (!accessToken) return;
    setPending(true);
    try {
      await updateAttendanceThreshold(accessToken, Number(threshold));
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update threshold');
    } finally {
      setPending(false);
    }
  }

  async function onSaveCourse(courseId: string) {
    if (!accessToken) return;
    setPending(true);
    setError(null);
    try {
      await putCourseAttendance(accessToken, courseId, {
        classesHeld: Number(held),
        classesAttended: Number(attended),
      });
      setEditingId(null);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save attendance');
    } finally {
      setPending(false);
    }
  }

  if (!data && !error) return <Skeleton height={220} />;

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <ClipboardCheck size={14} aria-hidden />
            Risk guard
          </>
        }
        title="Attendance"
        accent="& risk"
        description="Deterministic % / bunk / recovery — estimates are not guarantees."
        actions={
          <Link className="btn btn-ghost btn-sm" to="/app/risks">
            Risk summary
          </Link>
        }
      />

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      <AppPageStage>
        <AppPageCard title="Threshold">
          <form className="form" onSubmit={onSaveThreshold}>
            <div className="form-field">
              <Label htmlFor="att-threshold">Attendance threshold %</Label>
              <Input
                id="att-threshold"
                type="number"
                min={1}
                max={99.99}
                step={0.01}
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                placeholder="e.g. 75"
              />
            </div>
            <Button type="submit" disabled={pending} className="app-page-cta">
              Save threshold
            </Button>
          </form>
        </AppPageCard>

        <AppPageAside tone="sky">
          {data ? (
            <>
              <p className="app-page-aside-eyebrow">Snapshot</p>
              <h3 className="app-page-aside-title">
                {data.summary.critical} critical · {data.summary.watch} watch
              </h3>
              <p className="app-page-aside-body">
                Safe courses: {data.summary.safe}. Keep logging held/attended to stay accurate.
              </p>
              <div className="app-page-aside-icon" aria-hidden>
                <ClipboardCheck size={30} strokeWidth={1.6} />
              </div>
            </>
          ) : (
            <Skeleton height={100} />
          )}
        </AppPageAside>
      </AppPageStage>

      {data ? (
        <div className="stat-row">
          <div className="stat-tile">
            <p className="muted" style={{ margin: 0 }}>
              Critical
            </p>
            <p className="stat-value mono">{data.summary.critical}</p>
          </div>
          <div className="stat-tile">
            <p className="muted" style={{ margin: 0 }}>
              Watch
            </p>
            <p className="stat-value mono">{data.summary.watch}</p>
          </div>
          <div className="stat-tile">
            <p className="muted" style={{ margin: 0 }}>
              Safe
            </p>
            <p className="stat-value mono">{data.summary.safe}</p>
          </div>
        </div>
      ) : null}

      {!data || data.insights.length === 0 ? (
        <EmptyState
          title="No active courses"
          description="Add courses to track attendance risk."
          action={
            <Link className="btn btn-primary" to="/app/courses/new">
              Add course
            </Link>
          }
        />
      ) : (
        <ul className="entity-list">
          {data.insights.map((row) => (
            <li key={row.courseId} className="panel section-stack">
              <div className="page-header">
                <div>
                  <Link to={`/app/courses/${row.courseId}`}>
                    <strong>
                      {row.code} — {row.name}
                    </strong>
                  </Link>
                  <p className="muted" style={{ margin: '0.25rem 0 0' }}>
                    {row.insight.percent === null
                      ? row.insight.reason ?? 'No classes'
                      : `${row.insight.percent}% · held ${row.record?.classesHeld ?? 0} · attended ${row.record?.classesAttended ?? 0}`}
                  </p>
                </div>
                <Badge tone={riskTone(row.insight.risk)}>{row.insight.risk}</Badge>
              </div>

              {row.insight.bunkBudget !== null ? (
                <p className="muted" style={{ margin: 0 }}>
                  Bunk budget: <strong className="mono">{row.insight.bunkBudget}</strong> —{' '}
                  {row.insight.bunkAssumption}
                </p>
              ) : null}
              <p className="muted" style={{ margin: 0 }}>
                Recovery: {row.insight.recoveryExplanation}
              </p>
              <ul className="feature-list">
                {row.insight.nextSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>

              {editingId === row.courseId ? (
                <div className="form-row">
                  <div className="form-field">
                    <Label htmlFor={`held-${row.courseId}`}>Held</Label>
                    <Input
                      id={`held-${row.courseId}`}
                      type="number"
                      min={0}
                      value={held}
                      onChange={(e) => setHeld(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <Label htmlFor={`att-${row.courseId}`}>Attended</Label>
                    <Input
                      id={`att-${row.courseId}`}
                      type="number"
                      min={0}
                      value={attended}
                      onChange={(e) => setAttended(e.target.value)}
                    />
                  </div>
                  <div className="hero-actions" style={{ alignItems: 'end' }}>
                    <Button
                      type="button"
                      size="sm"
                      disabled={pending}
                      onClick={() => void onSaveCourse(row.courseId)}
                    >
                      Save
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setEditingId(row.courseId);
                    setHeld(String(row.record?.classesHeld ?? 0));
                    setAttended(String(row.record?.classesAttended ?? 0));
                  }}
                >
                  Update totals
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </AppPage>
  );
}
