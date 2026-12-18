import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ListTodo } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import { Alert, Badge, Button, DatePicker, EmptyState, Input, Label, Skeleton } from '../components/ui';
import {
  createManualSession,
  generatePlan,
  getCurrentPlan,
  updatePlanSession,
  type StudyPlan,
  type StudySession,
} from '../lib/academic';
import { setPageMeta } from '../lib/meta';

function mondayOf(d = new Date()): string {
  const day = d.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + diff));
  return monday.toISOString().slice(0, 10);
}

function formatMinute(minute: number): string {
  const h = Math.floor(minute / 60);
  const m = minute % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function PlannerPage() {
  const { accessToken } = useAuth();
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [weekStart, setWeekStart] = useState(mondayOf());
  const [minutes, setMinutes] = useState('120');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [metaNote, setMetaNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const [manualTitle, setManualTitle] = useState('');
  const [manualDate, setManualDate] = useState(weekStart);

  useEffect(() => {
    setPageMeta({
      title: 'Planner — STUDENTOS',
      description: 'Deterministic study plan from exams, assignments, and weak topics.',
    });
  }, []);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    try {
      const res = await getCurrentPlan(accessToken);
      setPlan(res.plan);
      setSessions(res.sessions);
      if (res.plan) setWeekStart(res.plan.weekStart);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load plan');
    } finally {
      setLoaded(true);
    }
  }, [accessToken]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const byDate = useMemo(() => {
    const map = new Map<string, StudySession[]>();
    for (const s of sessions) {
      const list = map.get(s.scheduledDate) ?? [];
      list.push(s);
      map.set(s.scheduledDate, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.startMinute - b.startMinute || a.sortOrder - b.sortOrder);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [sessions]);

  async function onGenerate(event: FormEvent) {
    event.preventDefault();
    if (!accessToken) return;
    setPending(true);
    setError(null);
    try {
      const res = await generatePlan(accessToken, {
        weekStart,
        availableMinutesPerDay: Number(minutes),
      });
      setPlan(res.plan);
      setSessions(res.sessions);
      setWarnings(res.meta.warnings);
      setMetaNote(
        res.meta.reason === 'NO_CANDIDATES'
          ? 'No candidates — add exams, assignments, or quiz topic scores first.'
          : `${res.meta.candidateCount} candidates · ${res.meta.algorithmVersion} · ${res.meta.conflictPolicy}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generate failed');
    } finally {
      setPending(false);
    }
  }

  async function onAddManual(event: FormEvent) {
    event.preventDefault();
    if (!accessToken) return;
    setPending(true);
    try {
      await createManualSession(accessToken, {
        title: manualTitle,
        scheduledDate: manualDate,
        startMinute: 18 * 60,
        durationMinutes: 45,
      });
      setManualTitle('');
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add session');
    } finally {
      setPending(false);
    }
  }

  if (!loaded) return <Skeleton height={200} />;

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <ListTodo size={14} aria-hidden />
            Study week
          </>
        }
        title="Study"
        accent="planner"
        description={
          <>
            Deterministic ranking (`planner_v1`) — no AI required.{' '}
            <Link to="/app/exams">Exams</Link> · <Link to="/app/assignments">Assignments</Link> ·{' '}
            <Link to="/app/topics">Topics</Link>
          </>
        }
        actions={plan?.userEdited ? <Badge tone="warning">Edited</Badge> : null}
      />

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      {warnings.length > 0 ? (
        <Alert tone="warning" title="Schedule overlaps">
          {warnings.join(' · ')}
        </Alert>
      ) : null}

      {metaNote ? (
        <Alert tone="neutral" title="Generate result">
          {metaNote}
        </Alert>
      ) : null}

      <AppPageStage>
        <AppPageCard title="Generate week">
          <form className="form" onSubmit={onGenerate}>
            <div className="form-row">
              <div className="form-field">
                <Label htmlFor="week-start">Week start (Mon)</Label>
                <DatePicker
                  id="week-start"
                  value={weekStart}
                  onChange={setWeekStart}
                  required
                  placeholder="Week start"
                />
              </div>
              <div className="form-field">
                <Label htmlFor="avail-min">Minutes / day</Label>
                <Input
                  id="avail-min"
                  type="number"
                  min={0}
                  max={1440}
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  placeholder="120"
                  required
                />
              </div>
            </div>
            <Button type="submit" disabled={pending} className="app-page-cta">
              {pending ? 'Generating…' : 'Generate plan'}
            </Button>
          </form>
        </AppPageCard>

        <AppPageAside tone="teal">
          <p className="app-page-aside-eyebrow">Manual</p>
          <h3 className="app-page-aside-title">Add a session</h3>
          <form className="form" onSubmit={onAddManual} style={{ margin: 0 }}>
            <div className="form-field">
              <Label htmlFor="man-title">Title</Label>
              <Input
                id="man-title"
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="e.g. Review chapter 5"
                required
              />
            </div>
            <div className="form-field">
              <Label htmlFor="man-date">Date</Label>
              <DatePicker
                id="man-date"
                value={manualDate}
                onChange={setManualDate}
                required
                placeholder="Session date"
              />
            </div>
            <Button type="submit" variant="secondary" disabled={pending}>
              Add session
            </Button>
          </form>
        </AppPageAside>
      </AppPageStage>

      {sessions.length === 0 ? (
        <EmptyState
          title="No study sessions"
          description="Generate a plan from your exams, open assignments, and weak quiz topics."
        />
      ) : (
        byDate.map(([date, daySessions]) => (
          <section key={date} className="section-stack">
            <h2 style={{ margin: 0, fontSize: '1.05rem', fontFamily: 'var(--font-sans)' }}>{date}</h2>
            <ul className="entity-list">
              {daySessions.map((session) => (
                <li key={session.id} className="entity-card">
                  <div className="entity-card-main">
                    <strong>{session.title}</strong>
                    <span className="muted">
                      {formatMinute(session.startMinute)} · {session.durationMinutes}m · score{' '}
                      {session.priorityScore.toFixed(2)}
                      {session.topic ? ` · ${session.topic}` : ''}
                    </span>
                  </div>
                  <div className="entity-card-meta">
                    <Badge tone={session.source === 'manual' ? 'warning' : 'neutral'}>
                      {session.source}
                    </Badge>
                    <Badge
                      tone={
                        session.status === 'done'
                          ? 'success'
                          : session.status === 'skipped'
                            ? 'danger'
                            : 'neutral'
                      }
                    >
                      {session.status}
                    </Badge>
                    {session.status === 'planned' ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            if (!accessToken) return;
                            void updatePlanSession(accessToken, session.id, { status: 'done' }).then(
                              reload,
                            );
                          }}
                        >
                          Done
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            if (!accessToken) return;
                            void updatePlanSession(accessToken, session.id, {
                              status: 'skipped',
                            }).then(reload);
                          }}
                        >
                          Skip
                        </Button>
                      </>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </AppPage>
  );
}
