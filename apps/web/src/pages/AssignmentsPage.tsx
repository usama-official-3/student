import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { countdown, formatInTimeZone } from '@studentos/shared';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import { Alert, Badge, Button, DateTimePicker, EmptyState, Input, Label, Skeleton, Select } from '../components/ui';
import {
  createAssignment,
  deleteAssignment,
  listAssignments,
  listCourses,
  updateAssignment,
  type Assignment,
  type Course,
} from '../lib/academic';
import { setPageMeta } from '../lib/meta';

export function AssignmentsPage() {
  const { accessToken, user } = useAuth();
  const tz = user?.timezone ?? 'Asia/Dhaka';
  const [assignments, setAssignments] = useState<Assignment[] | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [statusFilter, setStatusFilter] = useState('todo');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const [courseId, setCourseId] = useState('');
  const [title, setTitle] = useState('');
  const [dueLocal, setDueLocal] = useState('');
  const [minutes, setMinutes] = useState('60');
  const [priority, setPriority] = useState('medium');

  useEffect(() => {
    setPageMeta({ title: 'Assignments — STUDENTOS', description: 'Deadlines, effort, and status.' });
  }, []);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    setError(null);
    try {
      const [a, c] = await Promise.all([
        listAssignments(accessToken, statusFilter ? { status: statusFilter } : undefined),
        listCourses(accessToken),
      ]);
      setAssignments(a.assignments);
      setCourses(c.courses.filter((x) => x.status === 'active'));
      if (!courseId && c.courses[0]) setCourseId(c.courses[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    }
  }, [accessToken, statusFilter, courseId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    if (!accessToken || !dueLocal) return;
    setPending(true);
    setError(null);
    try {
      await createAssignment(accessToken, {
        courseId,
        title,
        dueAt: new Date(dueLocal).toISOString(),
        estimatedMinutes: Number(minutes),
        priority,
      });
      setTitle('');
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create failed');
    } finally {
      setPending(false);
    }
  }

  const courseCode = (id: string) => courses.find((c) => c.id === id)?.code ?? 'Course';

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <FileText size={14} aria-hidden />
            Deadlines
          </>
        }
        title="Your"
        accent="assignments"
        description={`Times shown in ${tz}. Countdowns use your device clock.`}
        actions={
          <Link className="btn btn-ghost btn-sm" to="/app/calendar">
            Calendar
          </Link>
        }
      />

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      <div className="form-field" style={{ maxWidth: 260 }}>
        <Label htmlFor="asn-filter">Status filter</Label>
        <Select id="asn-filter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All</option>
          <option value="todo">Todo</option>
          <option value="in_progress">In progress</option>
          <option value="done">Done</option>
          <option value="cancelled">Cancelled</option>
        </Select>
      </div>

      <AppPageStage>
        <AppPageCard title="New assignment">
          <form className="form" onSubmit={onCreate}>
            <div className="form-field">
              <Label htmlFor="asn-course">Course</Label>
              <Select id="asn-course" value={courseId} onChange={(e) => setCourseId(e.target.value)} required>
                <option value="" disabled>
                  Select a course
                </option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code}
                  </option>
                ))}
              </Select>
            </div>
            <div className="form-field">
              <Label htmlFor="asn-title">Title</Label>
              <Input
                id="asn-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Problem set 4"
                required
              />
            </div>
            <div className="form-row">
              <div className="form-field">
                <Label htmlFor="asn-due">Due</Label>
                <DateTimePicker
                  id="asn-due"
                  value={dueLocal}
                  onChange={setDueLocal}
                  required
                  placeholder="Select due date & time"
                />
              </div>
              <div className="form-field">
                <Label htmlFor="asn-min">Minutes</Label>
                <Input
                  id="asn-min"
                  type="number"
                  min={1}
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  placeholder="60"
                  required
                />
              </div>
            </div>
            <div className="form-field">
              <Label htmlFor="asn-pri">Priority</Label>
              <Select id="asn-pri" value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
            </div>
            <Button type="submit" disabled={pending || courses.length === 0} className="app-page-cta">
              {pending ? 'Saving…' : 'Add assignment'}
            </Button>
          </form>
        </AppPageCard>

        <AppPageAside tone="amber">
          <p className="app-page-aside-eyebrow">Focus</p>
          <h3 className="app-page-aside-title">Plan the next due date</h3>
          <p className="app-page-aside-body">
            High-priority work surfaces first in your planner. Keep estimates honest.
          </p>
          <div className="app-page-aside-icon" aria-hidden>
            <FileText size={30} strokeWidth={1.6} />
          </div>
        </AppPageAside>
      </AppPageStage>

      {!assignments ? (
        <Skeleton height={140} />
      ) : assignments.length === 0 ? (
        <EmptyState title="No assignments" description="Add a deadline to see countdowns here." />
      ) : (
        <ul className="entity-list">
          {assignments.map((a) => {
            const cd = countdown(a.dueAt);
            return (
              <li key={a.id} className="entity-card">
                <div className="entity-card-main">
                  <strong>
                    {a.title} · {courseCode(a.courseId)}
                  </strong>
                  <span className="muted">
                    {formatInTimeZone(a.dueAt, tz)} · {cd.label} · {a.estimatedMinutes}m
                  </span>
                </div>
                <div className="entity-card-meta">
                  <Badge tone={cd.overdue ? 'danger' : a.priority === 'high' ? 'warning' : 'neutral'}>
                    {a.priority}
                  </Badge>
                  {a.status !== 'done' ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        if (!accessToken) return;
                        void updateAssignment(accessToken, a.id, { status: 'done' }).then(reload);
                      }}
                    >
                      Done
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      if (!accessToken) return;
                      void deleteAssignment(accessToken, a.id).then(reload);
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </AppPage>
  );
}
