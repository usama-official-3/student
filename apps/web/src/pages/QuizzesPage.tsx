import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Brain } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import { Alert, EmptyState, Skeleton } from '../components/ui';
import { listQuizAttempts, listQuizzes, type QuizAttempt, type QuizSummary } from '../lib/academic';
import { setPageMeta } from '../lib/meta';

export function QuizzesPage() {
  const { accessToken } = useAuth();
  const [quizzes, setQuizzes] = useState<QuizSummary[] | null>(null);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPageMeta({
      title: 'Quizzes — STUDENTOS',
      description: 'Practice quizzes and attempt history.',
    });
  }, []);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    try {
      const [q, a] = await Promise.all([listQuizzes(accessToken), listQuizAttempts(accessToken)]);
      setQuizzes(q.quizzes);
      setAttempts(a.attempts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load quizzes');
    }
  }, [accessToken]);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (!quizzes && !error) return <Skeleton height={160} />;

  const recentAttempts = attempts.slice(0, 4);

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <Brain size={14} aria-hidden />
            Practice
          </>
        }
        title="Your"
        accent="quizzes"
        description="Generated from your notes · scores are computed on the server."
        actions={
          <Link className="btn btn-secondary btn-sm" to="/app/notes">
            Notes
          </Link>
        }
      />

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      <AppPageStage>
        <AppPageCard title="Quiz library">
          {!quizzes || quizzes.length === 0 ? (
            <EmptyState
              title="No quizzes yet"
              description="Open a lecture note and generate a practice quiz."
              action={
                <Link className="btn btn-primary" to="/app/notes">
                  Go to notes
                </Link>
              }
            />
          ) : (
            <ul className="entity-list">
              {quizzes.map((quiz) => (
                <li key={quiz.id}>
                  <Link className="entity-card" to={`/app/quizzes/${quiz.id}`}>
                    <div className="entity-card-main">
                      <strong>{quiz.title}</strong>
                      <span className="muted">{new Date(quiz.createdAt).toLocaleString()}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </AppPageCard>

        <AppPageAside tone="violet">
          {recentAttempts.length === 0 ? (
            <>
              <p className="app-page-aside-eyebrow">Attempts</p>
              <h3 className="app-page-aside-title">Track progress</h3>
              <p className="app-page-aside-body">
                Take a quiz to see scores here and feed topic mastery.
              </p>
              <div className="app-page-aside-icon" aria-hidden>
                <Brain size={30} strokeWidth={1.6} />
              </div>
            </>
          ) : (
            <>
              <p className="app-page-aside-eyebrow">Recent attempts</p>
              <h3 className="app-page-aside-title">Scores</h3>
              <ul className="app-page-aside-list">
                {recentAttempts.map((attempt) => (
                  <li key={attempt.id}>
                    <strong>
                      {attempt.scorePct === null ? 'In progress' : `${attempt.scorePct}%`}
                    </strong>
                    <span>
                      {attempt.correctCount ?? '—'}/{attempt.totalCount ?? '—'} ·{' '}
                      {new Date(attempt.startedAt).toLocaleDateString()}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </AppPageAside>
      </AppPageStage>

      {attempts.length > 4 ? (
        <section className="section-stack">
          <h2 style={{ margin: 0, fontSize: '1.05rem', fontFamily: 'var(--font-sans)' }}>
            Full attempt history
          </h2>
          <ul className="entity-list">
            {attempts.map((attempt) => (
              <li key={attempt.id} className="entity-card">
                <div className="entity-card-main">
                  <strong>
                    {attempt.scorePct === null ? 'In progress' : `${attempt.scorePct}%`}
                  </strong>
                  <span className="muted">
                    {attempt.correctCount ?? '—'}/{attempt.totalCount ?? '—'} correct ·{' '}
                    {new Date(attempt.startedAt).toLocaleString()}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </AppPage>
  );
}
