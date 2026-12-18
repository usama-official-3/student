import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  Input,
  Label,
  Skeleton,
  Select,
} from '../components/ui';
import { CourseAssessmentsPanel } from '../components/CourseAssessmentsPanel';
import { CourseAttendancePanel } from '../components/CourseAttendancePanel';
import {
  deleteCourse,
  getCourse,
  listSemesters,
  updateCourse,
  type Course,
  type Semester,
} from '../lib/academic';
import { setPageMeta } from '../lib/meta';

export function CourseDetailPage() {
  const { id = '' } = useParams();
  const { accessToken } = useAuth();
  const navigate = useNavigate();
  const [course, setCourse] = useState<Course | null>(null);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [semesterId, setSemesterId] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [credits, setCredits] = useState('3');
  const [color, setColor] = useState('#0f766e');
  const [status, setStatus] = useState<Course['status']>('active');

  const reload = useCallback(async () => {
    if (!accessToken || !id) return;
    setError(null);
    try {
      const [{ course: row }, semesterData] = await Promise.all([
        getCourse(accessToken, id),
        listSemesters(accessToken),
      ]);
      setCourse(row);
      setSemesters(semesterData.semesters);
      setSemesterId(row.semesterId);
      setCode(row.code);
      setName(row.name);
      setCredits(String(row.credits));
      setColor(row.color ?? '#0f766e');
      setStatus(row.status);
      setPageMeta({ title: `${row.code} — STUDENTOS` });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load course');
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
      await updateCourse(accessToken, id, {
        semesterId,
        code,
        name,
        credits: Number(credits),
        color,
        status,
      });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setPending(false);
    }
  }

  async function onDelete() {
    if (!accessToken || !id) return;
    setPending(true);
    try {
      await deleteCourse(accessToken, id);
      navigate('/app/courses');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
      setPending(false);
    }
  }

  if (!course && !error) return <Skeleton height={240} />;
  if (!course) {
    return (
      <Alert tone="danger" title="Not found">
        {error ?? 'Course not found'}
      </Alert>
    );
  }

  return (
    <div className="section-stack">
      <header className="page-header">
        <div>
          <p className="muted" style={{ margin: 0 }}>
            <Link to="/app/courses">Courses</Link>
          </p>
          <h1 style={{ margin: '0.25rem 0 0' }}>
            <span
              className="color-dot"
              style={{ background: course.color ?? 'var(--primary)', marginRight: 8 }}
              aria-hidden
            />
            {course.code}
          </h1>
          <p className="muted" style={{ margin: '0.35rem 0 0' }}>
            {course.name}
          </p>
        </div>
        {course.status !== 'active' ? <Badge tone="warning">{course.status}</Badge> : null}
      </header>

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      <section className="panel narrow">
        <form className="form" onSubmit={onSave}>
          <div className="form-field">
            <Label htmlFor="edit-semester">Semester</Label>
            <Select
              id="edit-semester"
              
              value={semesterId}
              onChange={(e) => setSemesterId(e.target.value)}
            >
              {semesters.map((semester) => (
                <option key={semester.id} value={semester.id}>
                  {semester.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="form-field">
            <Label htmlFor="edit-code">Code</Label>
            <Input id="edit-code" value={code} onChange={(e) => setCode(e.target.value)} required />
          </div>
          <div className="form-field">
            <Label htmlFor="edit-cname">Name</Label>
            <Input id="edit-cname" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="form-row">
            <div className="form-field">
              <Label htmlFor="edit-credits">Credits</Label>
              <Input
                id="edit-credits"
                type="number"
                min={0.01}
                step={0.01}
                value={credits}
                onChange={(e) => setCredits(e.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <Label htmlFor="edit-color">Color</Label>
              <Input
                id="edit-color"
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
              />
            </div>
          </div>
          <div className="form-field">
            <Label htmlFor="edit-status">Status</Label>
            <Select
              id="edit-status"
              
              value={status}
              onChange={(e) => setStatus(e.target.value as Course['status'])}
            >
              <option value="active">Active</option>
              <option value="archived">Archived</option>
              <option value="dropped">Dropped</option>
            </Select>
          </div>
          <div className="hero-actions">
            <Button type="submit" disabled={pending}>
              Save
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={pending}
              onClick={() => setConfirmOpen(true)}
            >
              Delete
            </Button>
          </div>
        </form>
      </section>

      <CourseAttendancePanel courseId={course.id} />
      <CourseAssessmentsPanel courseId={course.id} />

      <ConfirmDialog
        open={confirmOpen}
        title="Delete course?"
        description="This permanently removes the course and its assessments. Prefer archive or dropped status if you want to keep history."
        confirmLabel="Delete permanently"
        danger
        pending={pending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void onDelete()}
      />
    </div>
  );
}
