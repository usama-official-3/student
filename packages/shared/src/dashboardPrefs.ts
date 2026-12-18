import { z } from 'zod';

export const dashboardPrefsSchema = z.object({
  showGpa: z.boolean().default(true),
  showAttendance: z.boolean().default(true),
  showDeadlines: z.boolean().default(true),
  showRisks: z.boolean().default(true),
  upcomingDays: z.number().int().min(1).max(60).default(14),
});

export type DashboardPrefs = z.infer<typeof dashboardPrefsSchema>;

export const DEFAULT_DASHBOARD_PREFS: DashboardPrefs = {
  showGpa: true,
  showAttendance: true,
  showDeadlines: true,
  showRisks: true,
  upcomingDays: 14,
};

/** Coerce stored JSON (or null) into prefs with defaults. */
export function parseDashboardPrefs(raw: unknown): DashboardPrefs {
  const parsed = dashboardPrefsSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : { ...DEFAULT_DASHBOARD_PREFS };
}
