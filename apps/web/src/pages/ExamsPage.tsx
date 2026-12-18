import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ScrollText } from 'lucide-react';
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
  createExamination,
  deleteExamination,
  listCourses,
  listExaminations,
  type Course,
  type Examination,
} from '../lib/academic';
import { setPageMeta } from '../lib/meta';

export function ExamsPage() {
  const { accessToken, user } = useAuth();
  const tz = user?.timezone ?? 'Asia/Dhaka';
  const [exams, setExams] = useState<Examination[] | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const [courseId, setCourseId] = useState('');
  const [title, setTitle] = useState('');
  const [startsLocal, setStartsLocal] = useState('');
  const [prepMinutes, setPrepMinutes] = useState('120');
  const [location, setLocation] = useState('');

  useEffect(() => {
    setPageMeta({ title: 'Exams — STUDENTOS', description: 'Examination schedule and prep estimates.' });
  }, []);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    try {
      const [e, c] = await Promise.all([listExaminations(accessToken), listCourses(accessToken)]);
      setExams(e.examinations);
      setCourses(c.courses.filter((x) => x.status === 'active'));
      if (!courseId && c.courses[0]) setCourseId(c.courses[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    }
  }, [accessToken, courseId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    if (!accessToken || !startsLocal) return;
    setPending(true);
    setError(null);
    try {
      await createExamination(accessToken, {
        courseId,
        title,
        startsAt: new Date(startsLocal).toISOString(),
        prepMinutes: Number(prepMinutes),
        location: location || null,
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
            <ScrollText size={14} aria-hidden />
            Exam prep
          </>
        }
        title="Upcoming"
        accent="exams"
        description={`Countdown to start time · timezone ${tz}`}
        actions={
          <Link className="btn btn-ghost btn-sm" to="/app/assignments">
            Assignments
          </Link>
        }
      />

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      <AppPageStage>
        <AppPageCard title="New exam">
          <form className="form" onSubmit={onCreate}>
            <div className="form-field">
              <Label htmlFor="ex-course">Course</Label>
              <Select
                id="ex-course"
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                required
              >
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
              <Label htmlFor="ex-title">Title</Label>
              <Input
                id="ex-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Midterm exam"
                required
              />
            </div>
            <div className="form-row">
              <div className="form-field">
                <Label htmlFor="ex-start">Starts</Label>
                <DateTimePicker
                  id="ex-start"
                  value={startsLocal}
                  onChange={setStartsLocal}
                  required
                  placeholder="Select start date & time"
                />
              </div>
              <div className="form-field">
                <Label htmlFor="ex-prep">Prep minutes</Label>
                <Input
                  id="ex-prep"
                  type="number"
                  min={0}
                  value={prepMinutes}
                  onChange={(e) => setPrepMinutes(e.target.value)}
                  placeholder="120"
                />
              </div>
            </div>
            <div className="form-field">
              <Label htmlFor="ex-loc">Location</Label>
              <Input
                id="ex-loc"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Room 204 / Online"
              />
            </div>
            <Button type="submit" disabled={pending || courses.length === 0} className="app-page-cta">
              {pending ? 'Saving…' : 'Add exam'}
            </Button>
          </form>
        </AppPageCard>

        <AppPageAside tone="rose">
          <p className="app-page-aside-eyebrow">Countdown</p>
          <h3 className="app-page-aside-title">Prep before the clock wins</h3>
          <p className="app-page-aside-body">
            Add start time and prep minutes — the planner will protect study blocks around exams.
          </p>
          <div className="app-page-aside-icon" aria-hidden>
            <ScrollText size={30} strokeWidth={1.6} />
          </div>
        </AppPageAside>
      </AppPageStage>

      {!exams ? (
        <Skeleton height={140} />
      ) : exams.length === 0 ? (
        <EmptyState title="No exams" description="Schedule an exam to track prep and countdown." />
      ) : (
        <ul className="entity-list">
          {exams.map((exam) => {
            const cd = countdown(exam.startsAt);
            return (
              <li key={exam.id} className="entity-card">
                <div className="entity-card-main">
                  <strong>
                    {exam.title} · {courseCode(exam.courseId)}
                  </strong>
                  <span className="muted">
                    {formatInTimeZone(exam.startsAt, tz)} · {cd.label}
                    {exam.location ? ` · ${exam.location}` : ''} · prep {exam.prepMinutes}m
                  </span>
                </div>
                <div className="entity-card-meta">
                  <Badge tone={cd.overdue ? 'danger' : 'warning'}>{exam.prepStatus}</Badge>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      if (!accessToken) return;
                      void deleteExamination(accessToken, exam.id).then(reload);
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
