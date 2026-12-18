/** Labels for notification types the API already creates. Unknown types stay generic. */
const CATEGORY_LABELS: Record<string, string> = {
  welcome: 'Welcome',
  assignment_due: 'Assignment reminder',
  assignment_created: 'Assignment',
  semester_created: 'Semester',
  course_created: 'Course',
};

export type NotificationStreamStatus = 'connecting' | 'live' | 'reconnecting';

export function notificationCategoryLabel(type: string): string {
  return CATEGORY_LABELS[type] ?? 'Notification';
}

export function streamStatusLabel(status: NotificationStreamStatus): string {
  if (status === 'live') return 'Live';
  if (status === 'reconnecting') return 'Reconnecting…';
  return 'Connecting…';
}

export function formatNotificationTime(iso: string, now = Date.now()): { relative: string; absolute: string } {
  const parsed = Date.parse(iso);
  const absolute = Number.isFinite(parsed)
    ? new Date(parsed).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : iso;
  if (!Number.isFinite(parsed) || parsed > now) {
    return { relative: 'Just now', absolute };
  }
  const mins = Math.floor((now - parsed) / 60_000);
  if (mins < 1) return { relative: 'Just now', absolute };
  if (mins < 60) return { relative: `${mins}m ago`, absolute };
  const hours = Math.floor(mins / 60);
  if (hours < 24) return { relative: `${hours}h ago`, absolute };
  const days = Math.floor(hours / 24);
  if (days < 7) return { relative: `${days}d ago`, absolute };
  return { relative: absolute, absolute };
}
