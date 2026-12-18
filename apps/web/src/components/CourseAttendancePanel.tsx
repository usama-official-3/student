import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import {
  addAttendanceSession,
  getCourseAttendance,
  putCourseAttendance,
  type AttendanceInsight,
} from '../lib/academic';
import { Alert, Badge, Button, DatePicker, Input, Label, Select } from './ui';

export function CourseAttendancePanel({ courseId }: { courseId: string }) {
  const { accessToken } = useAuth();
  const [insight, setInsight] = useState<AttendanceInsight | null>(null);
  const [held, setHeld] = useState('0');
  const [attended, setAttended] = useState('0');
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState('present');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    const data = await getCourseAttendance(accessToken, courseId);
    setInsight(data.insight);
    setHeld(String(data.record?.classesHeld ?? 0));
    setAttended(String(data.record?.classesAttended ?? 0));
  }, [accessToken, courseId]);

  useEffect(() => {
    void reload().catch((err) =>
      setError(err instanceof Error ? err.message : 'Failed to load attendance'),
    );
  }, [reload]);

  async function onSaveTotals(event: FormEvent) {
    event.preventDefault();
    if (!accessToken) return;
    setPending(true);
    setError(null);
    try {
      const data = await putCourseAttendance(accessToken, courseId, {
        classesHeld: Number(held),
        classesAttended: Number(attended),
      });
      setInsight(data.insight);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setPending(false);
    }
  }

  async function onAddSession(event: FormEvent) {
    event.preventDefault();
    if (!accessToken) return;
    setPending(true);
    setError(null);
    try {
      const data = await addAttendanceSession(accessToken, courseId, {
        sessionDate,
        status,
      });
      setInsight(data.insight);
      setHeld(String(data.record?.classesHeld ?? 0));
      setAttended(String(data.record?.classesAttended ?? 0));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Session failed');
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="panel section-stack">
      <div className="page-header">
        <h2 style={{ margin: 0, fontSize: '1.1rem', fontFamily: 'var(--font-sans)' }}>Attendance</h2>
        {insight ? <Badge tone={insight.risk === 'critical' ? 'danger' : insight.risk === 'watch' ? 'warning' : insight.risk === 'safe' ? 'success' : 'neutral'}>{insight.risk}</Badge> : null}
      </div>

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      {insight ? (
        <>
          <p style={{ margin: 0 }}>
            <strong className="mono">
              {insight.percent === null ? '—' : `${insight.percent}%`}
            </strong>{' '}
            <span className="muted">(threshold {insight.thresholdPct}%)</span>
          </p>
          <p className="muted" style={{ margin: 0 }}>
            {insight.recoveryExplanation}
          </p>
          {insight.bunkBudget !== null ? (
            <p className="muted" style={{ margin: 0 }}>
              Bunk budget: {insight.bunkBudget}. {insight.bunkAssumption}
            </p>
          ) : null}
        </>
      ) : null}

      <form className="form" onSubmit={onSaveTotals}>
        <div className="form-row">
          <div className="form-field">
            <Label htmlFor="c-held">Classes held</Label>
            <Input id="c-held" type="number" min={0} value={held} onChange={(e) => setHeld(e.target.value)} />
          </div>
          <div className="form-field">
            <Label htmlFor="c-att">Attended</Label>
            <Input
              id="c-att"
              type="number"
              min={0}
              value={attended}
              onChange={(e) => setAttended(e.target.value)}
            />
          </div>
        </div>
        <Button type="submit" size="sm" disabled={pending}>
          Save totals
        </Button>
      </form>

      <form className="form" onSubmit={onAddSession}>
        <h3 style={{ margin: 0, fontSize: '1rem', fontFamily: 'var(--font-sans)' }}>Log session</h3>
        <div className="form-row">
          <div className="form-field">
            <Label htmlFor="s-date">Date</Label>
            <DatePicker
              id="s-date"
              value={sessionDate}
              onChange={setSessionDate}
              required
              placeholder="Session date"
            />
          </div>
          <div className="form-field">
            <Label htmlFor="s-status">Status</Label>
            <Select
              id="s-status"
              
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="late">Late</option>
              <option value="excused">Excused</option>
            </Select>
          </div>
        </div>
        <Button type="submit" size="sm" variant="secondary" disabled={pending}>
          Add session (syncs totals)
        </Button>
      </form>
    </section>
  );
}
