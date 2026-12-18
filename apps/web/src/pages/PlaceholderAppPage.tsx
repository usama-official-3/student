import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Badge, Button, EmptyState, Skeleton } from '../components/ui';
import { listCourses, listSemesters, type Course, type Semester } from '../lib/academic';
import { setPageMeta } from '../lib/meta';

export function PlaceholderAppPage() {
  const { user, accessToken } = useAuth();
  const [semesters, setSemesters] = useState<Semester[] | null>(null);
  const [courses, setCourses] = useState<Course[] | null>(null);

  useEffect(() => {
    setPageMeta({
      title: 'App — STUDENTOS',
      description: 'Authenticated academic workspace.',
    });
  }, []);

  useEffect(() => {
    if (!accessToken) return;
    void (async () => {
      try {
        const [s, c] = await Promise.all([
          listSemesters(accessToken),
          listCourses(accessToken),
        ]);
        setSemesters(s.semesters);
        setCourses(c.courses);
      } catch {
        setSemesters([]);
        setCourses([]);
      }
    })();
  }, [accessToken]);

  const active = semesters?.find((s) => s.isActive);

  if (!semesters || !courses) {
    return <Skeleton height={180} />;
  }

  if (semesters.length === 0) {
    return (
      <EmptyState
        title="Welcome to STUDENTOS"
        description="Create your first semester to start organizing courses and credits."
        action={
          <Link className="btn btn-primary" to="/app/semesters">
            Create semester
          </Link>
        }
      />
    );
  }

  return (
    <section className="panel section-stack">
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0 }}>Overview</h1>
        <Badge tone={user?.emailVerified ? 'success' : 'warning'}>
          {user?.emailVerified ? 'Verified' : 'Unverified'}
        </Badge>
      </div>
      <p className="muted" style={{ margin: 0 }}>
        Signed in as <strong>{user?.email}</strong>
      </p>
      <p style={{ margin: 0 }}>
        Active semester:{' '}
        {active ? (
          <Link to={`/app/semesters/${active.id}`}>
            <strong>{active.name}</strong>
          </Link>
        ) : (
          <span className="muted">None selected</span>
        )}
      </p>
      <p className="muted" style={{ margin: 0 }}>
        {semesters.length} semester{semesters.length === 1 ? '' : 's'} · {courses.length} course
        {courses.length === 1 ? '' : 's'}
      </p>
      <div className="hero-actions">
        <Link className="btn btn-primary" to="/app/semesters">
          Manage semesters
        </Link>
        <Link className="btn btn-ghost" to="/app/courses">
          Manage courses
        </Link>
        <Button variant="ghost" disabled>
          Grades — Phase 6
        </Button>
      </div>
    </section>
  );
}
