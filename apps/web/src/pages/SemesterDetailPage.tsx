import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  DatePicker,
  EmptyState,
  Input,
  Label,
  Skeleton,
} from '../components/ui';
import {
  activateSemester,
  deleteSemester,
  getSemester,
  listCourses,
  updateSemester,
  type Course,
  type Semester,
} from '../lib/academic';
import { setPageMeta } from '../lib/meta';

export function SemesterDetailPage() {
  const { id = '' } = useParams();
  const { accessToken } = useAuth();
  const navigate = useNavigate();
  const [semester, setSemester] = useState<Semester | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [forceArchive, setForceArchive] = useState(false);

  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const reload = useCallback(async () => {
    if (!accessToken || !id) return;
    setError(null);
    try {
      const [{ semester: row }, courseData] = await Promise.all([
        getSemester(accessToken, id),
        listCourses(accessToken, id),
      ]);
      setSemester(row);
      setName(row.name);
      setStartDate(row.startDate.slice(0, 10));
      setEndDate(row.endDate.slice(0, 10));
      setCourses(courseData.courses);
      setPageMeta({ title: `${row.name} — STUDENTOS` });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load semester');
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
      await updateSemester(accessToken, id, { name, startDate, endDate });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setPending(false);
    }
  }

  async function onActivate() {
    if (!accessToken || !id) return;
    setPending(true);
    try {
      await activateSemester(accessToken, id);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Activate failed');
    } finally {
      setPending(false);
    }
  }

  async function onArchiveSoft() {
    if (!accessToken || !id) return;
    setPending(true);
    try {
      await updateSemester(accessToken, id, { status: 'archived' });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Archive failed');
    } finally {
      setPending(false);
    }
  }

  async function onDeleteConfirmed() {
    if (!accessToken || !id) return;
    setPending(true);
    setError(null);
    try {
      const result = await deleteSemester(accessToken, id, forceArchive);
      if (result.deleted) {
        navigate('/app/semesters');
        return;
      }
      setConfirmOpen(false);
      await reload();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Delete failed';
      if (message.includes('force')) {
        setForceArchive(true);
        setError('This semester has courses. Confirm again to archive courses and semester.');
      } else {
        setError(message);
      }
    } finally {
      setPending(false);
    }
  }

  if (!semester && !error) {
    return <Skeleton height={240} />;
  }

  if (!semester) {
    return (
      <Alert tone="danger" title="Not found">
        {error ?? 'Semester not found'}
      </Alert>
    );
  }

  return (
    <div className="section-stack">
      <header className="page-header">
        <div>
          <p className="muted" style={{ margin: 0 }}>
            <Link to="/app/semesters">Semesters</Link>
          </p>
          <h1 style={{ margin: '0.25rem 0 0' }}>{semester.name}</h1>
        </div>
        <div className="hero-actions">
          {semester.isActive ? <Badge tone="success">Active</Badge> : null}
          {semester.status === 'archived' ? <Badge tone="warning">Archived</Badge> : null}
        </div>
      </header>

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      <section className="panel narrow">
        <form className="form" onSubmit={onSave}>
          <div className="form-field">
            <Label htmlFor="edit-name">Name</Label>
            <Input
              id="edit-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Fall 2026"
              required
            />
          </div>
          <div className="form-row">
            <div className="form-field">
              <Label htmlFor="edit-start">Start</Label>
              <DatePicker
                id="edit-start"
                value={startDate}
                onChange={(next) => {
                  setStartDate(next);
                  if (endDate && next && endDate < next) setEndDate('');
                }}
                required
                placeholder="Start date"
              />
            </div>
            <div className="form-field">
              <Label htmlFor="edit-end">End</Label>
              <DatePicker
                id="edit-end"
                value={endDate}
                onChange={setEndDate}
                required
                min={startDate || undefined}
                placeholder="End date"
              />
            </div>
          </div>
          <div className="hero-actions">
            <Button type="submit" disabled={pending}>
              Save
            </Button>
            {!semester.isActive && semester.status !== 'archived' ? (
              <Button type="button" variant="secondary" disabled={pending} onClick={() => void onActivate()}>
                Set active
              </Button>
            ) : null}
            {semester.status !== 'archived' ? (
              <Button type="button" variant="ghost" disabled={pending} onClick={() => void onArchiveSoft()}>
                Archive
              </Button>
            ) : null}
            <Button
              type="button"
              variant="danger"
              disabled={pending}
              onClick={() => {
                setForceArchive(courses.length > 0);
                setConfirmOpen(true);
              }}
            >
              Delete
            </Button>
          </div>
        </form>
      </section>

      <section className="section-stack">
        <div className="page-header">
          <h2 style={{ margin: 0, fontSize: '1.15rem', fontFamily: 'var(--font-sans)' }}>Courses</h2>
          <Link className="btn btn-primary btn-sm" to={`/app/courses/new?semesterId=${semester.id}`}>
            Add course
          </Link>
        </div>
        {courses.length === 0 ? (
          <EmptyState
            title="No courses in this semester"
            description="Add a course to start tracking credits and later grades."
            action={
              <Link className="btn btn-secondary" to={`/app/courses/new?semesterId=${semester.id}`}>
                Add course
              </Link>
            }
          />
        ) : (
          <ul className="entity-list">
            {courses.map((course) => (
              <li key={course.id}>
                <Link className="entity-card" to={`/app/courses/${course.id}`}>
                  <div className="entity-card-main">
                    <strong>
                      <span
                        className="color-dot"
                        style={{ background: course.color ?? 'var(--primary)' }}
                        aria-hidden
                      />
                      {course.code}
                    </strong>
                    <span className="muted">{course.name}</span>
                  </div>
                  <div className="entity-card-meta">
                    <span className="mono">{course.credits} cr</span>
                    {course.status !== 'active' ? <Badge tone="warning">{course.status}</Badge> : null}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title={forceArchive ? 'Archive semester and courses?' : 'Delete semester?'}
        description={
          forceArchive
            ? 'This semester has courses. They will be archived and the semester marked archived. History is preserved.'
            : 'This empty semester will be permanently removed.'
        }
        confirmLabel={forceArchive ? 'Archive all' : 'Delete'}
        danger
        pending={pending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void onDeleteConfirmed()}
      />
    </div>
  );
}
