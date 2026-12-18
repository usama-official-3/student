import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import { Alert, Badge, EmptyState, Select, Skeleton } from '../components/ui';
import { listCourses, listSemesters, type Course, type Semester } from '../lib/academic';
import { setPageMeta } from '../lib/meta';

export function CoursesPage() {
  const { accessToken } = useAuth();
  const [params, setParams] = useSearchParams();
  const semesterFilter = params.get('semesterId') ?? '';
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPageMeta({ title: 'Courses — STUDENTOS', description: 'Manage courses by semester.' });
  }, []);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    setError(null);
    try {
      const [courseData, semesterData] = await Promise.all([
        listCourses(accessToken, semesterFilter || undefined),
        listSemesters(accessToken),
      ]);
      setCourses(courseData.courses);
      setSemesters(semesterData.semesters);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load courses');
    }
  }, [accessToken, semesterFilter]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const semesterName = useMemo(() => {
    const map = new Map(semesters.map((s) => [s.id, s.name]));
    return (id: string) => map.get(id) ?? 'Unknown semester';
  }, [semesters]);

  const preview = (courses ?? []).slice(0, 4);

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <BookOpen size={14} aria-hidden />
            Catalog
          </>
        }
        title="Your"
        accent="courses"
        description="Codes, credits, and semester assignment — filter anytime."
        actions={
          <Link className="btn btn-primary btn-sm" to="/app/courses/new">
            Add course
          </Link>
        }
      />

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      <AppPageStage>
        <AppPageCard title="Browse & filter">
          <div className="form-field course-semester-filter">
            <label className="label" htmlFor="course-semester-filter">
              Filter by semester
            </label>
            <Select
              id="course-semester-filter"
              value={semesterFilter}
              onChange={(e) => {
                const next = new URLSearchParams(params);
                if (e.target.value) next.set('semesterId', e.target.value);
                else next.delete('semesterId');
                setParams(next);
              }}
            >
              <option value="">All semesters</option>
              {semesters.map((semester) => (
                <option key={semester.id} value={semester.id}>
                  {semester.name}
                  {semester.isActive ? ' (active)' : ''}
                </option>
              ))}
            </Select>
          </div>

          {!courses ? (
            <Skeleton height={120} />
          ) : courses.length === 0 ? (
            <EmptyState
              title="No courses yet"
              description="Create a semester first if needed, then add courses."
              action={
                <Link className="btn btn-primary" to="/app/courses/new">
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
                        {course.code} — {course.name}
                      </strong>
                      <span className="muted">{semesterName(course.semesterId)}</span>
                    </div>
                    <div className="entity-card-meta">
                      <span className="mono">{course.credits} cr</span>
                      {course.status !== 'active' ? (
                        <Badge tone="warning">{course.status}</Badge>
                      ) : null}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </AppPageCard>

        <AppPageAside tone="teal">
          {!courses ? (
            <Skeleton height={100} />
          ) : preview.length === 0 ? (
            <>
              <p className="app-page-aside-eyebrow">Start here</p>
              <h3 className="app-page-aside-title">Build your load</h3>
              <p className="app-page-aside-body">
                Add codes and credits so GPA, planner, and risks stay accurate.
              </p>
              <div className="app-page-aside-icon" aria-hidden>
                <BookOpen size={30} strokeWidth={1.6} />
              </div>
            </>
          ) : (
            <>
              <p className="app-page-aside-eyebrow">Snapshot</p>
              <h3 className="app-page-aside-title">{courses.length} course{courses.length === 1 ? '' : 's'}</h3>
              <ul className="app-page-aside-list">
                {preview.map((course) => (
                  <li key={course.id}>
                    <Link to={`/app/courses/${course.id}`}>
                      <strong>{course.code}</strong>
                      <span>
                        {course.credits} cr · {semesterName(course.semesterId)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </AppPageAside>
      </AppPageStage>
    </AppPage>
  );
}
