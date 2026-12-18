import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileUp, PenLine } from 'lucide-react';
import { parseSosBoardFile } from '../boards/exportBoard';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import { Alert, Button, EmptyState, Input, Label, Select, Skeleton } from '../components/ui';
import { listAssignments, listCourses, type Assignment, type Course } from '../lib/academic';
import { createBoard, listBoards, type Board } from '../lib/boards';
import { setPageMeta } from '../lib/meta';

export function BoardsPage() {
  const { accessToken } = useAuth();
  const navigate = useNavigate();
  const [boards, setBoards] = useState<Board[] | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState('');
  const [assignmentId, setAssignmentId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [importing, setImporting] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPageMeta({
      title: 'Boards — STUDENTOS',
      description: 'Draw, annotate, and attach images or PDFs for study and presentations.',
    });
  }, []);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    setError(null);
    try {
      const [b, c, a] = await Promise.all([
        listBoards(accessToken),
        listCourses(accessToken),
        listAssignments(accessToken),
      ]);
      setBoards(b.boards);
      setCourses(c.courses);
      setAssignments(a.assignments);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load boards');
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
      const { board } = await createBoard(accessToken, {
        title: title.trim() || 'Untitled board',
        courseId: courseId || null,
        assignmentId: assignmentId || null,
      });
      navigate(`/app/boards/${board.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create board');
      setPending(false);
    }
  }

  async function onImportFile(file: File | null) {
    if (!file || !accessToken) return;
    setImporting(true);
    setError(null);
    try {
      const text = await file.text();
      const parsed = parseSosBoardFile(JSON.parse(text) as unknown);
      const { board } = await createBoard(accessToken, {
        title: parsed.title,
        documentJson: parsed.document,
        courseId: courseId || null,
        assignmentId: assignmentId || null,
      });
      navigate(`/app/boards/${board.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not import board file');
      setImporting(false);
    }
  }

  const recent = (boards ?? []).slice(0, 5);
  const scopedAssignments = assignmentId
    ? assignments
    : courseId
      ? assignments.filter((a) => a.courseId === courseId)
      : assignments;

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <PenLine size={14} aria-hidden />
            Visual study
          </>
        }
        title="Your"
        accent="boards"
        description="Draw, sticky-note, drop images or PDFs — built for presentations and assignment write-ups."
      />

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      <AppPageStage>
        <AppPageCard title="New board">
          <form className="form" onSubmit={onCreate}>
            <div className="form-field">
              <Label htmlFor="board-title">Title</Label>
              <Input
                id="board-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Midterm review canvas"
              />
            </div>
            <div className="form-row">
              <div className="form-field">
                <Label htmlFor="board-course">Course (optional)</Label>
                <Select
                  id="board-course"
                  value={courseId}
                  onChange={(e) => {
                    setCourseId(e.target.value);
                    setAssignmentId('');
                  }}
                >
                  <option value="">None</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} — {course.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="form-field">
                <Label htmlFor="board-assignment">Assignment (optional)</Label>
                <Select
                  id="board-assignment"
                  value={assignmentId}
                  onChange={(e) => setAssignmentId(e.target.value)}
                >
                  <option value="">None</option>
                  {scopedAssignments.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="form-actions-row">
              <Button type="submit" disabled={pending || importing} className="app-page-cta">
                {pending ? 'Creating…' : 'Open canvas'}
              </Button>
              <input
                ref={importInputRef}
                type="file"
                accept=".sosboard,application/json"
                hidden
                onChange={(e) => {
                  void onImportFile(e.target.files?.[0] ?? null);
                  e.target.value = '';
                }}
              />
              <Button
                type="button"
                variant="secondary"
                disabled={pending || importing}
                onClick={() => importInputRef.current?.click()}
              >
                <FileUp size={16} aria-hidden />
                {importing ? 'Importing…' : 'Import .sosboard'}
              </Button>
            </div>
          </form>
        </AppPageCard>

        <AppPageAside tone="violet">
          {!boards ? (
            <Skeleton height={100} />
          ) : recent.length === 0 ? (
            <>
              <p className="app-page-aside-eyebrow">Tip</p>
              <h3 className="app-page-aside-title">Sketch ideas</h3>
              <p className="app-page-aside-body">
                Use boards for lecture maps, presentation layouts, or handwritten-style assignment
                drafts. Images and PDFs upload to free local storage.
              </p>
              <div className="app-page-aside-icon" aria-hidden>
                <PenLine size={30} strokeWidth={1.6} />
              </div>
            </>
          ) : (
            <>
              <p className="app-page-aside-eyebrow">Recent</p>
              <h3 className="app-page-aside-title">Jump back in</h3>
              <ul className="app-page-aside-list">
                {recent.map((board) => (
                  <li key={board.id}>
                    <Link to={`/app/boards/${board.id}`}>
                      <strong>{board.title}</strong>
                      <span>
                        {new Date(board.updatedAt).toLocaleString()}
                        {board.assetCount ? ` · ${board.assetCount} files` : ''}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </AppPageAside>
      </AppPageStage>

      {boards && boards.length > 0 ? (
        <ul className="entity-list">
          {boards.map((board) => (
            <li key={board.id}>
              <Link className="entity-card" to={`/app/boards/${board.id}`}>
                <div className="entity-card-main">
                  <strong>{board.title}</strong>
                  <span className="muted">
                    Updated {new Date(board.updatedAt).toLocaleString()}
                  </span>
                </div>
                <span className="mono">{board.assetCount ?? 0} files</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      {boards && boards.length === 0 ? (
        <EmptyState
          title="No boards yet"
          description="Create a canvas to draw, annotate, and attach study materials."
        />
      ) : null}
    </AppPage>
  );
}
