import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import { Alert, Badge, Button, EmptyState, Skeleton } from '../components/ui';
import {
  generateRecommendations,
  getLatestRecommendations,
  type RecommendationBundle,
} from '../lib/academic';
import { setPageMeta } from '../lib/meta';

function formatGpa(value: number | null): string {
  return value === null ? '—' : value.toFixed(2);
}

export function RecommendationsPage() {
  const { accessToken, user } = useAuth();
  const [data, setData] = useState<RecommendationBundle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setPageMeta({
      title: 'Recommendations — STUDENTOS',
      description: 'AI suggestions from computed academic facts.',
    });
  }, []);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    try {
      const res = await getLatestRecommendations(accessToken);
      setData(res.recommendations);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load recommendations');
    } finally {
      setLoaded(true);
    }
  }, [accessToken]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function onGenerate() {
    if (!accessToken) return;
    setPending(true);
    setError(null);
    try {
      const res = await generateRecommendations(accessToken);
      setData(res.recommendations);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not generate recommendations. Core academic tools remain available.',
      );
    } finally {
      setPending(false);
    }
  }

  if (!loaded) return <Skeleton height={200} />;

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <Sparkles size={14} aria-hidden />
            Guided next steps
          </>
        }
        title="Your"
        accent="recommendations"
        description="Phrased from server-computed facts only — GPA and attendance numbers stay authoritative."
        actions={
          <Button
            type="button"
            size="sm"
            disabled={pending || !user?.emailVerified}
            onClick={() => void onGenerate()}
          >
            {pending ? 'Generating…' : 'Generate'}
          </Button>
        }
      />

      {!user?.emailVerified ? (
        <Alert tone="warning" title="Verify email required">
          Recommendation generation uses AI quota. Verify your email to unlock this action.
        </Alert>
      ) : null}

      {error ? (
        <Alert tone="danger" title="Error">
          {error}{' '}
          <Button type="button" size="sm" variant="secondary" onClick={() => void onGenerate()}>
            Retry
          </Button>
        </Alert>
      ) : null}

      {data?.source === 'fallback' ? (
        <Alert tone="warning" title="AI unavailable — deterministic fallback">
          {data.aiError?.message ??
            'Showing rule-based suggestions from facts. Retry when the AI provider recovers.'}
        </Alert>
      ) : null}

      <AppPageStage>
        <AppPageCard title={data ? 'Suggestions' : 'Get started'}>
          {!data ? (
            <EmptyState
              title="No recommendations yet"
              description="Generate suggestions from your GPA, attendance risks, deadlines, and quiz topics."
            />
          ) : (
            <ul className="entity-list">
              {data.items.map((item) => (
                <li key={`${item.title}-${item.actionRoute}`}>
                  <Link className="entity-card" to={item.actionRoute}>
                    <div className="entity-card-main">
                      <strong>{item.title}</strong>
                      <span className="muted">{item.rationale}</span>
                    </div>
                    <Badge
                      tone={
                        item.priority === 'high'
                          ? 'danger'
                          : item.priority === 'medium'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {item.priority}
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </AppPageCard>

        <AppPageAside tone="teal">
          {data ? (
            <>
              <p className="app-page-aside-eyebrow">Computed facts</p>
              <h3 className="app-page-aside-title">
                GPA {formatGpa(data.facts.gpa.semester)}
              </h3>
              <p className="app-page-aside-body">
                CGPA {formatGpa(data.facts.gpa.cumulative)} · {data.facts.attendance.critical}{' '}
                critical attendance · {data.facts.upcoming.assignmentCount} assignments /{' '}
                {data.facts.upcoming.examCount} exams (14d)
              </p>
              <p className="app-page-aside-body" style={{ marginTop: '0.75rem', opacity: 0.85 }}>
                {data.provider}/{data.model} · {new Date(data.createdAt).toLocaleString()}
              </p>
            </>
          ) : (
            <>
              <p className="app-page-aside-eyebrow">How it works</p>
              <h3 className="app-page-aside-title">Facts first</h3>
              <p className="app-page-aside-body">
                Suggestions are phrased from GPA, attendance, and deadlines you already logged —
                never invented numbers.
              </p>
              <div className="app-page-aside-icon" aria-hidden>
                <Sparkles size={30} strokeWidth={1.6} />
              </div>
            </>
          )}
        </AppPageAside>
      </AppPageStage>
    </AppPage>
  );
}
