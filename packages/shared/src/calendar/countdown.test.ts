import { describe, expect, it } from 'vitest';
import { countdown, formatCountdown, formatInTimeZone, isOverdue, isValidTimeZone } from './countdown.js';

describe('countdown', () => {
  const now = Date.parse('2026-10-24T12:00:00.000Z');

  it('detects overdue', () => {
    expect(isOverdue('2026-10-24T11:00:00.000Z', now)).toBe(true);
    expect(isOverdue('2026-10-24T13:00:00.000Z', now)).toBe(false);
  });

  it('formats future and overdue labels', () => {
    expect(formatCountdown(90 * 60_000)).toBe('in 1h 30m');
    expect(formatCountdown(-2 * 24 * 60 * 60_000)).toBe('2d 0h overdue');
  });

  it('builds countdown state', () => {
    const state = countdown('2026-10-25T12:00:00.000Z', now);
    expect(state.overdue).toBe(false);
    expect(state.label).toContain('in 1d');
  });

  it('formats in timezone', () => {
    expect(isValidTimeZone('Asia/Dhaka')).toBe(true);
    expect(isValidTimeZone('Not/AZone')).toBe(false);
    const label = formatInTimeZone('2026-10-24T12:00:00.000Z', 'UTC', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'UTC',
    });
    expect(label).toContain('2026');
  });
});
