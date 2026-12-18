import { Router } from 'express';
import { verifyAccessToken } from '../lib/jwt.js';
import { notificationHub } from '../notifications/hub.js';
import {
  listNotificationsForUser,
  markAllNotificationsRead,
  markNotificationRead,
  unreadCountForUser,
} from '../notifications/service.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';
import { pushRouter } from './push.js';

export const notificationsRouter = Router();

notificationsRouter.get('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const limitRaw = typeof req.query.limit === 'string' ? Number(req.query.limit) : 40;
    const limit = Number.isFinite(limitRaw) ? Math.min(100, Math.max(1, limitRaw)) : 40;
    const notifications = await listNotificationsForUser(req.auth!.sub, limit);
    const unreadCount = notifications.filter((n) => !n.readAt).length;
    res.json({ notifications, unreadCount });
  } catch (error) {
    next(error);
  }
});

notificationsRouter.get('/unread-count', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const unreadCount = await unreadCountForUser(req.auth!.sub);
    res.json({ unreadCount });
  } catch (error) {
    next(error);
  }
});

notificationsRouter.use('/push', pushRouter);

notificationsRouter.post('/read-all', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const result = await markAllNotificationsRead(req.auth!.sub);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * Server-Sent Events stream. EventSource cannot set Authorization headers,
 * so the access token is accepted via `?accessToken=`.
 */
notificationsRouter.get('/stream', async (req, res, next) => {
  try {
    const token =
      typeof req.query.accessToken === 'string'
        ? req.query.accessToken
        : req.header('authorization')?.startsWith('Bearer ')
          ? req.header('authorization')!.slice('Bearer '.length)
          : null;
    if (!token) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing access token' } });
      return;
    }

    let userId: string;
    try {
      const claims = await verifyAccessToken(token);
      userId = claims.sub;
    } catch {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid access token' } });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const send = (event: string, data: unknown) => {
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    send('ready', { ok: true });

    // Seed current unread count so clients sync immediately.
    void unreadCountForUser(userId)
      .then((unreadCount) => send('unread', { unreadCount }))
      .catch(() => undefined);

    const unsubscribe = notificationHub.subscribe(userId, {
      onNotification: (notification) => send('notification', { notification }),
      onRead: (payload) => send('read', payload),
    });

    const heartbeat = setInterval(() => {
      res.write(`: ping\n\n`);
    }, 25_000);

    req.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
    });
  } catch (error) {
    next(error);
  }
});

notificationsRouter.post('/:id/read', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const notification = await markNotificationRead(req.auth!.sub, String(req.params.id));
    if (!notification) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Notification not found' } });
      return;
    }
    res.json({ notification });
  } catch (error) {
    next(error);
  }
});
