import { EventEmitter } from 'node:events';
import type { PublicNotification } from './types.js';

class NotificationHub extends EventEmitter {
  publish(userId: string, notification: PublicNotification) {
    this.emit('notification', userId, notification);
  }

  publishRead(userId: string, payload: { id?: string; all?: boolean }) {
    this.emit('read', userId, payload);
  }

  subscribe(
    userId: string,
    handlers: {
      onNotification: (n: PublicNotification) => void;
      onRead: (payload: { id?: string; all?: boolean }) => void;
    },
  ) {
    const onNotification = (uid: string, n: PublicNotification) => {
      if (uid === userId) handlers.onNotification(n);
    };
    const onRead = (uid: string, payload: { id?: string; all?: boolean }) => {
      if (uid === userId) handlers.onRead(payload);
    };
    this.on('notification', onNotification);
    this.on('read', onRead);
    return () => {
      this.off('notification', onNotification);
      this.off('read', onRead);
    };
  }
}

export const notificationHub = new NotificationHub();
