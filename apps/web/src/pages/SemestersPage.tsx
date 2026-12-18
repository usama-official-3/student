import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarRange } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import { Alert, Badge, Button, DatePicker, EmptyState, Input, Label, Skeleton } from '../components/ui';
import { createSemester, listSemesters, type Semester } from '../lib/academic';
import { setPageMeta } from '../lib/meta';

export function SemestersPage() {
  const { accessToken } = useAuth();
  const [semesters, setSemesters] = useState<Semester[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activate, setActivate] = useState(true);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setPageMeta({ title: 'Semesters — STUDENTOS', description: 'Manage academic semesters.' });
  }, []);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    setError(null);
    try {
      const data = await listSemesters(accessToken);
      setSemesters(data.semesters);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load semesters');
    }
  }, [accessToken]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!accessToken) return;
    setPending(true);
    setError(null);
    try {
      await createSemester(accessToken, { name, startDate, endDate, activate });
      setName('');
      setStartDate('');
      setEndDate('');
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create semester');
    } finally {
      setPending(false);
    }
  }

  const recent = (semesters ?? []).slice(0, 5);

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <CalendarRange size={14} aria-hidden />
            Academic terms
          </>
        }
        title="Your"
        accent="semesters"
        description="Create terms, set the active semester, and archive safely."
        actions={
          <Link className="btn btn-ghost btn-sm" to="/app/courses">
            Courses
          </Link>
        }
      />

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      <AppPageStage>
        <AppPageCard title="New semester">
          <form className="form" onSubmit={onSubmit}>
            <div className="form-field">
              <Label htmlFor="sem-name">Name</Label>
              <Input
                id="sem-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Fall 2026"
              />
            </div>
            <div className="form-row">
              <div className="form-field">
                <Label htmlFor="sem-start">Start</Label>
                <DatePicker
                  id="sem-start"
                  required
                  value={startDate}
                  onChange={(next) => {
                    setStartDate(next);
                    if (endDate && next && endDate < next) setEndDate('');
                  }}
                  placeholder="Start date"
                />
              </div>
              <div className="form-field">
                <Label htmlFor="sem-end">End</Label>
                <DatePicker
                  id="sem-end"
                  required
                  value={endDate}
                  onChange={setEndDate}
                  min={startDate || undefined}
                  placeholder="End date"
                />
              </div>
            </div>
            <label className="check-row">
              <input
                type="checkbox"
                checked={activate}
                onChange={(e) => setActivate(e.target.checked)}
              />
              Set as active semester
            </label>
            <Button type="submit" disabled={pending} className="app-page-cta">
              {pending ? 'Creating…' : 'Create semester'}
            </Button>
          </form>
        </AppPageCard>

        <AppPageAside tone="sky">
          {!semesters ? (
            <Skeleton height={120} />
          ) : recent.length === 0 ? (
            <>
              <p className="app-page-aside-eyebrow">Tip</p>
              <h3 className="app-page-aside-title">One active term</h3>
              <p className="app-page-aside-body">
                Keep a single active semester so courses, grades, and risk stay focused.
              </p>
              <div className="app-page-aside-icon" aria-hidden>
                <CalendarRange size={30} strokeWidth={1.6} />
              </div>
            </>
          ) : (
            <>
              <p className="app-page-aside-eyebrow">Recent</p>
              <h3 className="app-page-aside-title">Your terms</h3>
              <ul className="app-page-aside-list">
                {recent.map((semester) => (
                  <li key={semester.id}>
                    <Link to={`/app/semesters/${semester.id}`}>
                      <strong>{semester.name}</strong>
                      <span>
                        {semester.startDate} → {semester.endDate}
                        {semester.isActive ? ' · Active' : ''}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </AppPageAside>
      </AppPageStage>

      {semesters && semesters.length > 5 ? (
        <ul className="entity-list">
          {semesters.slice(5).map((semester) => (
            <li key={semester.id}>
              <Link className="entity-card" to={`/app/semesters/${semester.id}`}>
                <div className="entity-card-main">
                  <strong>{semester.name}</strong>
                  <span className="muted">
                    {semester.startDate} → {semester.endDate}
                  </span>
                </div>
                <div className="entity-card-meta">
                  {semester.isActive ? <Badge tone="success">Active</Badge> : null}
                  {semester.status === 'archived' ? <Badge tone="warning">Archived</Badge> : null}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      {semesters && semesters.length === 0 ? (
        <EmptyState
          title="No semesters yet"
          description="Add your first term to start organizing courses."
        />
      ) : null}
    </AppPage>
  );
}
