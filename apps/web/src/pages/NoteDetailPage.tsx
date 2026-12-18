import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Alert, Button, Input, Label, Skeleton } from '../components/ui';
import {
  deleteNote,
  generateQuiz,
  getNote,
  listQuizzes,
  updateNote,
  type LectureNote,
  type QuizSummary,
} from '../lib/academic';
import { setPageMeta } from '../lib/meta';

export function NoteDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { accessToken, user } = useAuth();
  const [note, setNote] = useState<LectureNote | null>(null);
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);
  const [title, setTitle] = useState('');
  const [contentText, setContentText] = useState('');
  const [questionCount, setQuestionCount] = useState('5');
  const [error, setError] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    setPageMeta({ title: 'Note — STUDENTOS', description: 'Edit lecture note and generate quizzes.' });
  }, []);

  const reload = useCallback(async () => {
    if (!accessToken || !id) return;
    setError(null);
    try {
      const [n, q] = await Promise.all([getNote(accessToken, id), listQuizzes(accessToken, id)]);
      setNote(n.note);
      setTitle(n.note.title);
      setContentText(n.note.contentText);
      setQuizzes(q.quizzes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load note');
    }
  }, [accessToken, id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function onSave(event: FormEvent) {
    event.preventDefault();
    if (!accessToken || !id) return;
    setPending(true);
    setError(null);
    try {
      await updateNote(accessToken, id, { title, contentText });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setPending(false);
    }
  }

  async function onGenerate() {
    if (!accessToken || !id) return;
    setGenerating(true);
    setAiError(null);
    try {
      const res = await generateQuiz(accessToken, id, {
        questionCount: Number(questionCount) || 5,
      });
      navigate(`/app/quizzes/${res.quiz.id}`);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Quiz generation failed. Your note is still saved — try again later.',
      );
    } finally {
      setGenerating(false);
    }
  }

  if (!note && !error) return <Skeleton height={200} />;

  return (
    <div className="section-stack">
      <header className="page-header">
        <div>
          <p className="muted" style={{ margin: 0 }}>
            <Link to="/app/notes">Notes</Link>
          </p>
          <h1 style={{ margin: '0.25rem 0 0' }}>{note?.title ?? 'Note'}</h1>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            if (!accessToken || !id) return;
            void deleteNote(accessToken, id).then(() => navigate('/app/notes'));
          }}
        >
          Delete
        </Button>
      </header>

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      {note ? (
        <form className="panel form" onSubmit={onSave}>
          <div className="form-field">
            <Label htmlFor="edit-title">Title</Label>
            <Input
              id="edit-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note title"
              required
            />
          </div>
          <div className="form-field">
            <Label htmlFor="edit-body">Content</Label>
            <textarea
              id="edit-body"
              className="input"
              rows={10}
              value={contentText}
              onChange={(e) => setContentText(e.target.value)}
              placeholder="Write or paste your notes…"
              required
            />
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? 'Saving…' : 'Save changes'}
          </Button>
        </form>
      ) : null}

      <section className="panel section-stack">
        <h2 style={{ margin: 0, fontSize: '1.05rem', fontFamily: 'var(--font-sans)' }}>
          Generate practice quiz
        </h2>
        {!user?.emailVerified ? (
          <Alert tone="warning" title="Verify email required">
            Quiz generation needs a verified email. Notes remain fully editable.
          </Alert>
        ) : null}
        {aiError ? (
          <Alert tone="danger" title="AI unavailable">
            {aiError}{' '}
            <Button type="button" size="sm" variant="secondary" onClick={() => void onGenerate()}>
              Retry
            </Button>
          </Alert>
        ) : null}
        <div className="form-row">
          <div className="form-field">
            <Label htmlFor="q-count">Questions</Label>
            <Input
              id="q-count"
              type="number"
              min={1}
              max={15}
              value={questionCount}
              onChange={(e) => setQuestionCount(e.target.value)}
            />
          </div>
        </div>
        <Button
          type="button"
          disabled={generating || !user?.emailVerified}
          onClick={() => void onGenerate()}
        >
          {generating ? 'Generating…' : 'Generate quiz'}
        </Button>
      </section>

      {quizzes.length > 0 ? (
        <section className="section-stack">
          <h2 style={{ margin: 0, fontSize: '1.05rem', fontFamily: 'var(--font-sans)' }}>
            Quizzes from this note
          </h2>
          <ul className="entity-list">
            {quizzes.map((quiz) => (
              <li key={quiz.id}>
                <Link className="entity-card" to={`/app/quizzes/${quiz.id}`}>
                  <div className="entity-card-main">
                    <strong>{quiz.title}</strong>
                    <span className="muted">
                      {quiz.provider}/{quiz.model} · {quiz.promptVersion}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
