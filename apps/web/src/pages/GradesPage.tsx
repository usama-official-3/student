import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import { Alert, EmptyState, Skeleton } from '../components/ui';
import { listCourses, listSemesters, type Course, type Semester } from '../lib/academic';
import { setPageMeta } from '../lib/meta';

export function GradesPage() {
  const { accessToken } = useAuth();
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPageMeta({
      title: 'Grades — STUDENTOS',
      description: 'Manage course assessments and grades.',
    });
  }, []);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    try {
      const [c, s] = await Promise.all([listCourses(accessToken), listSemesters(accessToken)]);
      setCourses(c.courses);
      setSemesters(s.semesters);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    }
  }, [accessToken]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const semesterName = (id: string) => semesters.find((s) => s.id === id)?.name ?? 'Semester';
  const preview = (courses ?? []).slice(0, 4);

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <ClipboardList size={14} aria-hidden />
            Assessments
          </>
        }
        title="Course"
        accent="grades"
        description="Open a course to add assessments, letter grades, or weighted scores."
        actions={
          <div className="hero-actions">
            <Link className="btn btn-secondary btn-sm" to="/app/gpa">
              View GPA
            </Link>
            <Link className="btn btn-ghost btn-sm" to="/app/simulator">
              Simulator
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
        <AppPageCard title="Pick a course">
          {!courses ? (
            <Skeleton height={160} />
          ) : courses.length === 0 ? (
            <EmptyState
              title="No courses"
              description="Add courses before logging grades."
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
                        {course.code} — {course.name}
                      </strong>
                      <span className="muted">{semesterName(course.semesterId)}</span>
                    </div>
                    <span className="mono">{course.credits} cr</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </AppPageCard>

        <AppPageAside tone="rose">
          {preview.length === 0 ? (
            <>
              <p className="app-page-aside-eyebrow">Next</p>
              <h3 className="app-page-aside-title">Log scores</h3>
              <p className="app-page-aside-body">
                Grades feed GPA and the what-if simulator. Start with one course and build up.
              </p>
              <div className="app-page-aside-icon" aria-hidden>
                <ClipboardList size={30} strokeWidth={1.6} />
              </div>
            </>
          ) : (
            <>
              <p className="app-page-aside-eyebrow">Quick open</p>
              <h3 className="app-page-aside-title">Courses</h3>
              <ul className="app-page-aside-list">
                {preview.map((course) => (
                  <li key={course.id}>
                    <Link to={`/app/courses/${course.id}`}>
                      <strong>{course.code}</strong>
                      <span>{semesterName(course.semesterId)}</span>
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
