import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Alert, Badge, Button, Skeleton } from '../components/ui';
import {
  getQuiz,
  startQuizAttempt,
  submitQuizAttempt,
  type PlayableQuestion,
  type QuizSummary,
} from '../lib/academic';
import { setPageMeta } from '../lib/meta';

type ResultRow = {
  questionId: string;
  selectedIndex: number | null;
  isCorrect: boolean;
  correctIndex: number;
  explanation: string;
  topic: string;
  stem: string;
  options: string[];
};

export function QuizTakePage() {
  const { id = '' } = useParams();
  const { accessToken } = useAuth();
  const [quiz, setQuiz] = useState<QuizSummary | null>(null);
  const [questions, setQuestions] = useState<PlayableQuestion[]>([]);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [selections, setSelections] = useState<Record<string, number | null>>({});
  const [results, setResults] = useState<ResultRow[] | null>(null);
  const [scorePct, setScorePct] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setPageMeta({ title: 'Take quiz — STUDENTOS', description: 'Practice quiz attempt.' });
  }, []);

  const boot = useCallback(async () => {
    if (!accessToken || !id) return;
    try {
      const started = await startQuizAttempt(accessToken, id);
      setQuiz(started.quiz);
      setQuestions(started.questions);
      setAttemptId(started.attempt.id);
      setSelections(Object.fromEntries(started.questions.map((q) => [q.id, null])));
    } catch {
      try {
        const fallback = await getQuiz(accessToken, id);
        setQuiz(fallback.quiz);
        setQuestions(fallback.questions);
        setError('Could not start a new attempt automatically. Refresh to retry.');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load quiz');
      }
    }
  }, [accessToken, id]);

  useEffect(() => {
    void boot();
  }, [boot]);

  async function onSubmit() {
    if (!accessToken || !attemptId) return;
    setPending(true);
    setError(null);
    try {
      const answers = questions.map((q) => ({
        questionId: q.id,
        selectedIndex: selections[q.id] ?? null,
      }));
      const res = await submitQuizAttempt(accessToken, attemptId, answers);
      setResults(res.results);
      setScorePct(res.attempt.scorePct);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submit failed');
    } finally {
      setPending(false);
    }
  }

  if (!quiz && !error) return <Skeleton height={200} />;

  return (
    <div className="section-stack">
      <header className="page-header">
        <div>
          <p className="muted" style={{ margin: 0 }}>
            <Link to="/app/quizzes">Quizzes</Link>
          </p>
          <h1 style={{ margin: '0.25rem 0 0' }}>{quiz?.title ?? 'Quiz'}</h1>
        </div>
        {scorePct !== null ? <Badge tone="success">{scorePct}%</Badge> : null}
      </header>

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      {results ? (
        <ul className="entity-list">
          {results.map((row) => (
            <li key={row.questionId} className="entity-card" style={{ display: 'block' }}>
              <div className="entity-card-main">
                <strong>{row.stem}</strong>
                <Badge tone={row.isCorrect ? 'success' : 'danger'}>
                  {row.isCorrect ? 'Correct' : 'Incorrect'}
                </Badge>
                <span className="muted">{row.explanation}</span>
                <span className="muted">Topic: {row.topic}</span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <ul className="entity-list">
            {questions.map((q) => (
              <li key={q.id} className="panel" style={{ listStyle: 'none' }}>
                <p style={{ marginTop: 0 }}>
                  <strong>
                    {q.ordinal}. {q.stem}
                  </strong>
                </p>
                <div className="form" style={{ gap: '0.5rem' }}>
                  {q.options.map((opt, index) => (
                    <label key={opt} className="check-row">
                      <input
                        type="radio"
                        name={q.id}
                        checked={selections[q.id] === index}
                        onChange={() => setSelections((prev) => ({ ...prev, [q.id]: index }))}
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <Button type="button" disabled={pending || !attemptId} onClick={() => void onSubmit()}>
            {pending ? 'Scoring…' : 'Submit answers'}
          </Button>
        </>
      )}

      {results ? (
        <Link className="btn btn-secondary" to="/app/topics">
          View topic mastery
        </Link>
      ) : null}
    </div>
  );
}
