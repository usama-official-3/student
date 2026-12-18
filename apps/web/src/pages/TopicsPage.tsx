import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Target } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import { Alert, Badge, EmptyState, Skeleton } from '../components/ui';
import { listTopics, type TopicScore } from '../lib/academic';
import { setPageMeta } from '../lib/meta';

export function TopicsPage() {
  const { accessToken } = useAuth();
  const [topics, setTopics] = useState<TopicScore[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPageMeta({
      title: 'Topics — STUDENTOS',
      description: 'Topic mastery from quiz attempts.',
    });
  }, []);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    try {
      const res = await listTopics(accessToken);
      setTopics(res.topics);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load topics');
    }
  }, [accessToken]);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (!topics && !error) return <Skeleton height={140} />;

  const weak = topics?.filter((t) => t.masteryPct < 70) ?? [];
  const strong = (topics ?? []).filter((t) => t.masteryPct >= 70).slice(0, 4);

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <Target size={14} aria-hidden />
            Mastery
          </>
        }
        title="Topic"
        accent="mastery"
        description="Built from graded quiz attempts only — no invented scores."
        actions={
          <Link className="btn btn-ghost btn-sm" to="/app/notes">
            Notes
          </Link>
        }
      />

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      {weak.length > 0 ? (
        <Alert tone="warning" title="Revise these topics">
          {weak.map((t) => t.topic).join(', ')}
        </Alert>
      ) : null}

      <AppPageStage>
        <AppPageCard title="All topics">
          {!topics || topics.length === 0 ? (
            <EmptyState
              title="No topic data yet"
              description="Complete a quiz attempt to populate mastery."
              action={
                <Link className="btn btn-primary" to="/app/quizzes">
                  Open quizzes
                </Link>
              }
            />
          ) : (
            <ul className="entity-list">
              {topics.map((topic) => (
                <li key={topic.id} className="entity-card">
                  <div className="entity-card-main">
                    <strong>{topic.topic}</strong>
                    <span className="muted">
                      {topic.correct}/{topic.attempts} correct
                    </span>
                  </div>
                  <Badge tone={topic.masteryPct >= 70 ? 'success' : 'warning'}>
                    {topic.masteryPct.toFixed(0)}%
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </AppPageCard>

        <AppPageAside tone="amber">
          {strong.length === 0 ? (
            <>
              <p className="app-page-aside-eyebrow">Practice</p>
              <h3 className="app-page-aside-title">Build coverage</h3>
              <p className="app-page-aside-body">
                Quizzes from notes unlock topic scores. Aim for 70%+ before moving on.
              </p>
              <div className="app-page-aside-icon" aria-hidden>
                <Target size={30} strokeWidth={1.6} />
              </div>
            </>
          ) : (
            <>
              <p className="app-page-aside-eyebrow">Strong</p>
              <h3 className="app-page-aside-title">On track</h3>
              <ul className="app-page-aside-list">
                {strong.map((topic) => (
                  <li key={topic.id}>
                    <strong>{topic.topic}</strong>
                    <span>{topic.masteryPct.toFixed(0)}% mastery</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </AppPageAside>
      </AppPageStage>
    </AppPage>
  );
}
