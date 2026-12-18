/** Countdown / overdue helpers. Instants are ISO-8601 (UTC recommended). */

export type CountdownState = {
  msUntil: number;
  overdue: boolean;
  label: string;
};

export function msUntil(iso: string, nowMs = Date.now()): number {
  const target = Date.parse(iso);
  if (Number.isNaN(target)) return NaN;
  return target - nowMs;
}

export function isOverdue(iso: string, nowMs = Date.now()): boolean {
  const delta = msUntil(iso, nowMs);
  return Number.isFinite(delta) && delta < 0;
}

export function formatCountdown(ms: number): string {
  if (!Number.isFinite(ms)) return 'Invalid date';
  const overdue = ms < 0;
  const abs = Math.abs(ms);
  const minutes = Math.floor(abs / 60_000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  let core: string;
  if (days > 0) {
    const remH = hours % 24;
    core = `${days}d ${remH}h`;
  } else if (hours > 0) {
    const remM = minutes % 60;
    core = `${hours}h ${remM}m`;
  } else if (minutes > 0) {
    core = `${minutes}m`;
  } else {
    core = 'moments';
  }

  return overdue ? `${core} overdue` : `in ${core}`;
}

export function countdown(iso: string, nowMs = Date.now()): CountdownState {
  const delta = msUntil(iso, nowMs);
  return {
    msUntil: delta,
    overdue: Number.isFinite(delta) && delta < 0,
    label: formatCountdown(delta),
  };
}

/** Default academic timezone for STUDENTOS (Bangladesh, GMT+6). */
export const DEFAULT_TIMEZONE = 'Asia/Dhaka';

/** Format an instant in a user IANA timezone; falls back to UTC on invalid zone. */
export function formatInTimeZone(
  iso: string,
  timeZone: string,
  options: Intl.DateTimeFormatOptions = {
    dateStyle: 'medium',
    timeStyle: 'short',
  },
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  try {
    return new Intl.DateTimeFormat('en-GB', { ...options, timeZone }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(date);
  }
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone });
    return true;
  } catch {
    return false;
  }
}
