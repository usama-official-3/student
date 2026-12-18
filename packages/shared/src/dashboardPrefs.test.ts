import { describe, expect, it } from 'vitest';
import { DEFAULT_DASHBOARD_PREFS, parseDashboardPrefs } from './dashboardPrefs.js';

describe('dashboardPrefs', () => {
  it('returns defaults for null/empty', () => {
    expect(parseDashboardPrefs(null)).toEqual(DEFAULT_DASHBOARD_PREFS);
    expect(parseDashboardPrefs({})).toEqual(DEFAULT_DASHBOARD_PREFS);
  });

  it('merges partial prefs', () => {
    const prefs = parseDashboardPrefs({ showGpa: false, upcomingDays: 7 });
    expect(prefs.showGpa).toBe(false);
    expect(prefs.showAttendance).toBe(true);
    expect(prefs.upcomingDays).toBe(7);
  });

  it('falls back on invalid upcomingDays', () => {
    expect(parseDashboardPrefs({ upcomingDays: 999 }).upcomingDays).toBe(
      DEFAULT_DASHBOARD_PREFS.upcomingDays,
    );
  });
});
