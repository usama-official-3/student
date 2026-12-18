import { apiBase, apiFetch } from './api';
import type { NotificationStreamStatus } from './notificationMeta';

export type { NotificationStreamStatus };

export type AppNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
};

export async function listNotifications(accessToken: string) {
  return apiFetch<{ notifications: AppNotification[]; unreadCount: number }>('/notifications', {
    accessToken,
  });
}

export async function fetchUnreadCount(accessToken: string) {
  return apiFetch<{ unreadCount: number }>('/notifications/unread-count', { accessToken });
}

export async function markNotificationRead(accessToken: string, id: string) {
  return apiFetch<{ notification: AppNotification }>(`/notifications/${id}/read`, {
    method: 'POST',
    accessToken,
  });
}

export async function markAllNotificationsRead(accessToken: string) {
  return apiFetch<{ count: number }>('/notifications/read-all', {
    method: 'POST',
    accessToken,
  });
}

export function openNotificationStream(
  accessToken: string,
  handlers: {
    onNotification?: (n: AppNotification) => void;
    onRead?: (payload: { id?: string; all?: boolean }) => void;
    onUnread?: (count: number) => void;
    onError?: () => void;
    onStatus?: (status: NotificationStreamStatus) => void;
  },
) {
  const url = `${apiBase}/notifications/stream?accessToken=${encodeURIComponent(accessToken)}`;
  const source = new EventSource(url);
  let opened = false;
  handlers.onStatus?.('connecting');

  source.onopen = () => {
    opened = true;
    handlers.onStatus?.('live');
  };

  source.addEventListener('notification', (event) => {
    try {
      const data = JSON.parse((event as MessageEvent).data) as { notification: AppNotification };
      handlers.onNotification?.(data.notification);
    } catch {
      /* ignore malformed */
    }
  });

  source.addEventListener('read', (event) => {
    try {
      const data = JSON.parse((event as MessageEvent).data) as { id?: string; all?: boolean };
      handlers.onRead?.(data);
    } catch {
      /* ignore */
    }
  });

  source.addEventListener('unread', (event) => {
    try {
      const data = JSON.parse((event as MessageEvent).data) as { unreadCount: number };
      handlers.onUnread?.(data.unreadCount);
    } catch {
      /* ignore */
    }
  });

  source.onerror = () => {
    handlers.onError?.();
    // EventSource retries while CONNECTING. CLOSED means this client stopped the stream.
    if (source.readyState === EventSource.CLOSED) return;
    handlers.onStatus?.(opened ? 'reconnecting' : 'connecting');
  };

  return () => source.close();
}
