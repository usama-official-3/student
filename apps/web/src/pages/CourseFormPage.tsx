import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BookPlus } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import { Alert, Button, Input, Label, Select } from '../components/ui';
import { createCourse, listSemesters, type Semester } from '../lib/academic';
import { setPageMeta } from '../lib/meta';

export function CourseFormPage() {
  const { accessToken } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [semesterId, setSemesterId] = useState(params.get('semesterId') ?? '');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [credits, setCredits] = useState('3');
  const [color, setColor] = useState('#0f766e');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setPageMeta({ title: 'New course — STUDENTOS' });
  }, []);

  useEffect(() => {
    if (!accessToken) return;
    void (async () => {
      try {
        const data = await listSemesters(accessToken);
        const usable = data.semesters.filter((s) => s.status !== 'archived');
        setSemesters(usable);
        setSemesterId((current) => {
          if (current) return current;
          const active = usable.find((s) => s.isActive) ?? usable[0];
          return active?.id ?? '';
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load semesters');
      }
    })();
  }, [accessToken]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!accessToken) return;
    setPending(true);
    setError(null);
    try {
      const { course } = await createCourse(accessToken, {
        semesterId,
        code,
        name,
        credits: Number(credits),
        color,
      });
      navigate(`/app/courses/${course.id}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create course');
    } finally {
      setPending(false);
    }
  }

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <BookPlus size={14} aria-hidden />
            New course
          </>
        }
        title="Add a"
        accent="course"
        description={
          <>
            <Link to="/app/courses">Courses</Link> · codes, credits, and color for the calendar.
          </>
        }
      />

      {semesters.length === 0 ? (
        <Alert tone="warning" title="Create a semester first">
          Courses must belong to a semester. <Link to="/app/semesters">Go to semesters</Link>
        </Alert>
      ) : (
        <AppPageStage>
          <AppPageCard title="Course details">
            <form className="form" onSubmit={onSubmit}>
              <div className="form-field">
                <Label htmlFor="course-semester">Semester</Label>
                <Select
                  id="course-semester"
                  required
                  value={semesterId}
                  onChange={(e) => setSemesterId(e.target.value)}
                >
                  {semesters.map((semester) => (
                    <option key={semester.id} value={semester.id}>
                      {semester.name}
                      {semester.isActive ? ' (active)' : ''}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="form-field">
                <Label htmlFor="course-code">Code</Label>
                <Input
                  id="course-code"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="CS101"
                />
              </div>
              <div className="form-field">
                <Label htmlFor="course-name">Name</Label>
                <Input
                  id="course-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Introduction to Computing"
                />
              </div>
              <div className="form-row">
                <div className="form-field">
                  <Label htmlFor="course-credits">Credits</Label>
                  <Input
                    id="course-credits"
                    type="number"
                    min={0.01}
                    step={0.01}
                    required
                    value={credits}
                    onChange={(e) => setCredits(e.target.value)}
                    placeholder="3"
                  />
                </div>
                <div className="form-field">
                  <Label htmlFor="course-color">Color</Label>
                  <Input
                    id="course-color"
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                  />
                </div>
              </div>
              {error ? (
                <Alert tone="danger" title="Could not create">
                  {error}
                </Alert>
              ) : null}
              <Button type="submit" disabled={pending || !semesterId} className="app-page-cta">
                {pending ? 'Creating…' : 'Create course'}
              </Button>
            </form>
          </AppPageCard>

          <AppPageAside tone="sky">
            <p className="app-page-aside-eyebrow">Tip</p>
            <h3 className="app-page-aside-title">Keep codes short</h3>
            <p className="app-page-aside-body">
              Use the catalog code you see on the syllabus. Color helps spot the course on planner
              and calendar.
            </p>
            <div className="app-page-aside-icon" aria-hidden>
              <BookPlus size={30} strokeWidth={1.6} />
            </div>
          </AppPageAside>
        </AppPageStage>
      )}
    </AppPage>
  );
}
