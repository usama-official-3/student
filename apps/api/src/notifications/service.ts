import { getAcademicStore } from '../academic/service.js';
import { deliverPush } from './pushDelivery.js';
import { notificationHub } from './hub.js';
import { getNotificationStore } from './store.js';
import {
  toPublicNotification,
  type CreateNotificationInput,
  type PublicNotification,
} from './types.js';

export async function listNotificationsForUser(
  userId: string,
  limit = 40,
): Promise<PublicNotification[]> {
  await ensureDueReminders(userId);
  await ensureWelcome(userId);
  const rows = await getNotificationStore().list(userId, limit);
  return rows.map(toPublicNotification);
}

export async function unreadCountForUser(userId: string): Promise<number> {
  await ensureDueReminders(userId);
  await ensureWelcome(userId);
  return getNotificationStore().unreadCount(userId);
}

export async function notifyUser(
  input: CreateNotificationInput,
): Promise<PublicNotification | null> {
  const store = getNotificationStore();
  const row = input.dedupeKey
    ? await store.createIfAbsent(input)
    : await store.create(input);
  if (!row) return null;
  const pub = toPublicNotification(row);
  notificationHub.publish(input.userId, pub);
  try {
    await deliverPush(input.userId, pub);
  } catch {
    /* Push delivery must not roll back or fail notification creation. */
  }
  return pub;
}

export async function markNotificationRead(
  userId: string,
  id: string,
): Promise<PublicNotification | null> {
  const row = await getNotificationStore().markRead(userId, id);
  if (!row) return null;
  notificationHub.publishRead(userId, { id });
  return toPublicNotification(row);
}

export async function markAllNotificationsRead(userId: string): Promise<{ count: number }> {
  const count = await getNotificationStore().markAllRead(userId);
  notificationHub.publishRead(userId, { all: true });
  return { count };
}

async function ensureWelcome(userId: string) {
  const created = await getNotificationStore().createIfAbsent({
    userId,
    type: 'welcome',
    title: 'Welcome to STUDENTOS',
    body: 'Track semesters, courses, grades, and study plans in one place.',
    href: '/app',
    dedupeKey: 'welcome',
  });
  if (created) {
    notificationHub.publish(userId, toPublicNotification(created));
  }
}

async function ensureDueReminders(userId: string) {
  try {
    const store = getAcademicStore();
    const assignments = await store.listAssignments(userId);
    const now = Date.now();
    const horizon = now + 72 * 60 * 60 * 1000;
    for (const a of assignments) {
      if (a.status === 'done') continue;
      const due = Date.parse(a.dueAt);
      if (Number.isNaN(due) || due < now || due > horizon) continue;
      const hours = Math.max(1, Math.round((due - now) / 3_600_000));
      const body =
        hours < 24
          ? `Due in about ${hours} hour${hours === 1 ? '' : 's'}.`
          : `Due in about ${Math.round(hours / 24)} day${Math.round(hours / 24) === 1 ? '' : 's'}.`;
      const created = await getNotificationStore().createIfAbsent({
        userId,
        type: 'assignment_due',
        title: `Upcoming: ${a.title}`,
        body,
        href: '/app/assignments',
        dedupeKey: `assignment_due:${a.id}`,
      });
      if (created) {
        notificationHub.publish(userId, toPublicNotification(created));
      }
    }
  } catch {
    /* academic store may be unavailable */
  }
}

export async function notifySemesterCreated(userId: string, name: string, semesterId: string) {
  return notifyUser({
    userId,
    type: 'semester_created',
    title: 'Semester created',
    body: `${name} is ready. Add courses to start tracking.`,
    href: `/app/semesters/${semesterId}`,
    dedupeKey: `semester_created:${semesterId}`,
  });
}

export async function notifyCourseCreated(
  userId: string,
  name: string,
  code: string,
  courseId: string,
) {
  return notifyUser({
    userId,
    type: 'course_created',
    title: 'Course added',
    body: `${code} — ${name} was added to your load.`,
    href: `/app/courses`,
    dedupeKey: `course_created:${courseId}`,
  });
}

export async function notifyAssignmentCreated(
  userId: string,
  title: string,
  assignmentId: string,
  dueAt: string,
) {
  const dueLabel = new Date(dueAt).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
  return notifyUser({
    userId,
    type: 'assignment_created',
    title: 'Assignment scheduled',
    body: `${title} · due ${dueLabel}`,
    href: '/app/assignments',
    dedupeKey: `assignment_created:${assignmentId}`,
  });
}
