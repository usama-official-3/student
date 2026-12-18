import { Router } from 'express';
import { z } from 'zod';
import { env, isPushConfigured } from '../config.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';
import { getPushSubscriptionStore } from '../notifications/pushStore.js';

export const pushRouter = Router();

const subscriptionSchema = z.object({
  endpoint: z.string().url().max(768),
  keys: z.object({
    p256dh: z.string().min(1).max(255),
    auth: z.string().min(1).max(255),
  }),
});

const endpointSchema = z.object({
  endpoint: z.string().url().max(768),
});

function pushConfig() {
  const enabled = isPushConfigured();
  return {
    enabled,
    publicKey: enabled ? (env.VAPID_PUBLIC_KEY ?? null) : null,
  };
}

pushRouter.get('/vapid-public-key', requireAuth, (_req: AuthedRequest, res) => {
  res.json(pushConfig());
});

pushRouter.post('/subscribe', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    if (!isPushConfigured()) {
      res.status(503).json({
        error: {
          code: 'PUSH_DISABLED',
          message: 'Browser push is turned off on this server.',
        },
      });
      return;
    }
    const body = subscriptionSchema.parse(req.body);
    const userAgent = req.header('user-agent');
    const result = await getPushSubscriptionStore().subscribe({
      userId: req.auth!.sub,
      endpoint: body.endpoint,
      p256dh: body.keys.p256dh,
      auth: body.keys.auth,
      userAgent: userAgent ? userAgent.slice(0, 255) : null,
    });
    if (!result.ok) {
      res.status(409).json({
        error: {
          code: 'ENDPOINT_OWNED',
          message: 'This browser is already registered to another account.',
        },
      });
      return;
    }
    res.status(result.created ? 201 : 200).json({ ok: true, created: result.created });
  } catch (error) {
    next(error);
  }
});

pushRouter.delete('/unsubscribe', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = endpointSchema.parse(req.body ?? {});
    await getPushSubscriptionStore().unsubscribe(req.auth!.sub, body.endpoint);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

pushRouter.post('/status', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = z
      .object({ endpoint: z.string().url().max(768).optional() })
      .parse(req.body ?? {});
    let registered = false;
    if (body.endpoint) {
      const rows = await getPushSubscriptionStore().listForUser(req.auth!.sub);
      registered = rows.some((row) => row.endpoint === body.endpoint);
    }
    res.json({ enabled: isPushConfigured(), registered });
  } catch (error) {
    next(error);
  }
});
