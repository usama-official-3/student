import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { DEFAULT_TIMEZONE, formatInTimeZone } from '@studentos/shared';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import { Alert, Badge, Button, EmptyState, Label, Select, Skeleton } from '../components/ui';
import { getCalendar, updateCalendarTimezone, type CalendarEvent } from '../lib/academic';
import { setPageMeta } from '../lib/meta';

const TIMEZONE_OPTIONS = [
  { value: 'Asia/Dhaka', label: 'Asia/Dhaka — Bangladesh (GMT+6)' },
  { value: 'Asia/Karachi', label: 'Asia/Karachi — Pakistan (GMT+5)' },
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata — India (GMT+5:30)' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai (GMT+4)' },
  { value: 'Europe/London', label: 'Europe/London' },
  { value: 'UTC', label: 'UTC' },
] as const;

function monthRange(anchor: Date, timeZone: string): { from: string; to: string; label: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(anchor);
  const year = Number(parts.find((p) => p.type === 'year')?.value);
  const month = Number(parts.find((p) => p.type === 'month')?.value); // 1-12
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 0, 23, 59, 59));
  return {
    from: start.toISOString(),
    to: end.toISOString(),
    label: start.toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone }),
  };
}

export function CalendarPage() {
  const { accessToken, user, refreshMe } = useAuth();
  const [anchor, setAnchor] = useState(() => new Date());
  const [timezone, setTimezone] = useState(user?.timezone ?? DEFAULT_TIMEZONE);
  const range = useMemo(() => monthRange(anchor, timezone || DEFAULT_TIMEZONE), [anchor, timezone]);
  const [events, setEvents] = useState<CalendarEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setPageMeta({
      title: 'Calendar — STUDENTOS',
      description: 'Unified academic deadlines and exams.',
    });
  }, []);

  useEffect(() => {
    if (user?.timezone) setTimezone(user.timezone);
  }, [user?.timezone]);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    setError(null);
    try {
      const feed = await getCalendar(accessToken, range.from, range.to);
      setEvents(feed.events);
      setTimezone(feed.timezone || DEFAULT_TIMEZONE);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load calendar');
    }
  }, [accessToken, range.from, range.to]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function onSaveTz(event: FormEvent) {
    event.preventDefault();
    if (!accessToken) return;
    setPending(true);
    setError(null);
    try {
      const saved = await updateCalendarTimezone(accessToken, timezone);
      setTimezone(saved.timezone);
      await refreshMe();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid timezone');
    } finally {
      setPending(false);
    }
  }

  const tzOptions = useMemo(() => {
    const known = new Set<string>(TIMEZONE_OPTIONS.map((o) => o.value));
    if (timezone && !known.has(timezone)) {
      return [{ value: timezone, label: timezone }, ...TIMEZONE_OPTIONS];
    }
    return [...TIMEZONE_OPTIONS];
  }, [timezone]);

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <CalendarDays size={14} aria-hidden />
            Agenda
          </>
        }
        title={range.label}
        accent="calendar"
        description={`Timezone ${timezone} · Bangladesh default Asia/Dhaka (GMT+6)`}
        actions={
          <div className="hero-actions">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                setAnchor(new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() - 1, 1)))
              }
            >
              Prev
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                setAnchor(new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + 1, 1)))
              }
            >
              Next
            </Button>
          </div>
        }
      />

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      <AppPageStage>
        <AppPageCard title="Timezone">
          <form className="form" onSubmit={onSaveTz}>
            <div className="form-field">
              <Label htmlFor="cal-tz-trigger">Timezone</Label>
              <Select
                id="cal-tz"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                aria-label="Timezone"
              >
                {tzOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>
            <Button type="submit" disabled={pending} className="app-page-cta">
              {pending ? 'Saving…' : 'Save timezone'}
            </Button>
          </form>
        </AppPageCard>

        <AppPageAside tone="violet">
          <p className="app-page-aside-eyebrow">Jump</p>
          <h3 className="app-page-aside-title">Deadlines & exams</h3>
          <p className="app-page-aside-body">
            Keep assignments and exams updated — this agenda pulls from both.
          </p>
          <div className="hero-actions" style={{ marginTop: 'auto' }}>
            <Link className="btn btn-secondary btn-sm" to="/app/assignments">
              Assignments
            </Link>
            <Link className="btn btn-secondary btn-sm" to="/app/exams">
              Exams
            </Link>
          </div>
        </AppPageAside>
      </AppPageStage>

      {!events ? (
        <Skeleton height={160} />
      ) : events.length === 0 ? (
        <EmptyState
          title="No events this month"
          description="Add assignments or exams to populate the agenda."
        />
      ) : (
        <ul className="entity-list">
          {events.map((event) => (
            <li key={`${event.type}-${event.id}`} className="entity-card">
              <div className="entity-card-main">
                <strong>
                  {event.title}
                  {event.courseCode ? ` · ${event.courseCode}` : ''}
                </strong>
                <span className="muted">
                  {formatInTimeZone(event.startsAt, timezone)} · {event.countdown.label}
                  {event.location ? ` · ${event.location}` : ''}
                </span>
              </div>
              <Badge tone={event.type === 'exam' ? 'warning' : event.countdown.overdue ? 'danger' : 'neutral'}>
                {event.type}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </AppPage>
  );
}
