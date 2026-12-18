export type NotificationRecord = {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  href: string | null;
  dedupeKey: string | null;
  readAt: string | null;
  createdAt: string;
};

export type PublicNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
};

export type CreateNotificationInput = {
  userId: string;
  type: string;
  title: string;
  body: string;
  href?: string | null;
  dedupeKey?: string | null;
};

export function toPublicNotification(row: NotificationRecord): PublicNotification {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    href: row.href,
    readAt: row.readAt,
    createdAt: row.createdAt,
  };
}
