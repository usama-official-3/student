import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TriangleAlert } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import { Alert, Badge, EmptyState, Skeleton } from '../components/ui';
import { getAttendanceInsights } from '../lib/academic';
import { setPageMeta } from '../lib/meta';

export function RisksPage() {
  const { accessToken } = useAuth();
  const [data, setData] = useState<Awaited<ReturnType<typeof getAttendanceInsights>> | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPageMeta({
      title: 'Risks — STUDENTOS',
      description: 'Attendance risk overview with next-step guidance.',
    });
  }, []);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    try {
      setData(await getAttendanceInsights(accessToken));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load risks');
    }
  }, [accessToken]);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (!data && !error) return <Skeleton height={180} />;

  const actionable =
    data?.insights.filter((i) => i.insight.risk === 'critical' || i.insight.risk === 'watch') ??
    [];
  const okCount =
    data?.insights.filter((i) => i.insight.risk !== 'critical' && i.insight.risk !== 'watch')
      .length ?? 0;

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <TriangleAlert size={14} aria-hidden />
            Watch list
          </>
        }
        title="Progress"
        accent="risks"
        description="Focus list for attendance thresholds (GPA risk expands in later phases)."
        actions={
          <Link className="btn btn-secondary btn-sm" to="/app/attendance">
            Manage attendance
          </Link>
        }
      />

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      <AppPageStage>
        <AppPageCard title="Needs attention">
          {actionable.length === 0 ? (
            <EmptyState
              title="No watch/critical courses"
              description="Keep logging attendance after each class to stay accurate."
            />
          ) : (
            <ul className="entity-list">
              {actionable.map((row) => (
                <li key={row.courseId}>
                  <Link className="entity-card" to="/app/attendance">
                    <div className="entity-card-main">
                      <strong>
                        {row.code} — {row.name}
                      </strong>
                      <span className="muted">{row.insight.nextSteps[0]}</span>
                    </div>
                    <Badge tone={row.insight.risk === 'critical' ? 'danger' : 'warning'}>
                      {row.insight.risk}
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </AppPageCard>

        <AppPageAside tone="rose">
          <p className="app-page-aside-eyebrow">Status</p>
          <h3 className="app-page-aside-title">
            {actionable.length === 0 ? 'Looking clear' : `${actionable.length} on watch`}
          </h3>
          <p className="app-page-aside-body">
            {okCount} course{okCount === 1 ? '' : 's'} above threshold. Log every session so this
            list stays honest.
          </p>
          <div className="app-page-aside-icon" aria-hidden>
            <TriangleAlert size={30} strokeWidth={1.6} />
          </div>
        </AppPageAside>
      </AppPageStage>
    </AppPage>
  );
}
