import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { NotebookPen } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import { Alert, Button, EmptyState, Input, Label, Skeleton } from '../components/ui';
import { createNote, listNotes, type LectureNote } from '../lib/academic';
import { setPageMeta } from '../lib/meta';

export function NotesPage() {
  const { accessToken } = useAuth();
  const [notes, setNotes] = useState<LectureNote[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [contentText, setContentText] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setPageMeta({ title: 'Notes — STUDENTOS', description: 'Lecture notes and quiz generation.' });
  }, []);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    try {
      const res = await listNotes(accessToken);
      setNotes(res.notes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notes');
    }
  }, [accessToken]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    if (!accessToken) return;
    setPending(true);
    setError(null);
    try {
      await createNote(accessToken, { title, contentText });
      setTitle('');
      setContentText('');
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create failed');
    } finally {
      setPending(false);
    }
  }

  const recent = (notes ?? []).slice(0, 5);

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <NotebookPen size={14} aria-hidden />
            Study capture
          </>
        }
        title="Lecture"
        accent="notes"
        description="Notes stay usable even when AI quiz generation is unavailable."
        actions={
          <div className="hero-actions">
            <Link className="btn btn-ghost btn-sm" to="/app/quizzes">
              Quizzes
            </Link>
            <Link className="btn btn-ghost btn-sm" to="/app/topics">
              Topics
            </Link>
          </div>
        }
      />

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      <AppPageStage>
        <AppPageCard title="New note">
          <form className="form" onSubmit={onCreate}>
            <div className="form-field">
              <Label htmlFor="note-title">Title</Label>
              <Input
                id="note-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Week 3 lecture notes"
                required
              />
            </div>
            <div className="form-field">
              <Label htmlFor="note-body">Content</Label>
              <textarea
                id="note-body"
                className="input"
                rows={7}
                value={contentText}
                onChange={(e) => setContentText(e.target.value)}
                placeholder="Paste or write your notes here…"
                required
              />
            </div>
            <Button type="submit" disabled={pending} className="app-page-cta">
              {pending ? 'Saving…' : 'Save note'}
            </Button>
          </form>
        </AppPageCard>

        <AppPageAside tone="violet">
          {!notes ? (
            <Skeleton height={120} />
          ) : recent.length === 0 ? (
            <>
              <p className="app-page-aside-eyebrow">Workflow</p>
              <h3 className="app-page-aside-title">Write once, practice later</h3>
              <p className="app-page-aside-body">
                Save a lecture note, then turn it into quizzes when you are ready to revise.
              </p>
              <div className="app-page-aside-icon" aria-hidden>
                <NotebookPen size={30} strokeWidth={1.6} />
              </div>
            </>
          ) : (
            <>
              <p className="app-page-aside-eyebrow">Library</p>
              <h3 className="app-page-aside-title">Recent notes</h3>
              <ul className="app-page-aside-list">
                {recent.map((note) => (
                  <li key={note.id}>
                    <Link to={`/app/notes/${note.id}`}>
                      <strong>{note.title}</strong>
                      <span>
                        {note.contentText.length > 80
                          ? `${note.contentText.slice(0, 80)}…`
                          : note.contentText}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </AppPageAside>
      </AppPageStage>

      {notes && notes.length === 0 ? (
        <EmptyState title="No notes yet" description="Capture a lecture to generate practice quizzes." />
      ) : null}
    </AppPage>
  );
}
