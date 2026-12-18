import { isPushConfigured, env } from '../config.js';
import { getPushSubscriptionStore, type PushSubscriptionRecord } from './pushStore.js';
import type { PublicNotification } from './types.js';

export type PushPayload = {
  title: string;
  body: string;
  href: string | null;
  notificationId: string;
  type: string;
};

type PushSend = (subscription: PushSubscriptionRecord, body: string) => Promise<void>;

let vapidReady = false;
let deliveryOverride: ((userId: string, notification: PublicNotification) => Promise<void>) | null =
  null;

/** Test hook. Production leaves this unset. */
export function setPushDeliveryForTests(
  fn: ((userId: string, notification: PublicNotification) => Promise<void>) | null,
): void {
  deliveryOverride = fn;
}

export function resetPushVapidForTests(): void {
  vapidReady = false;
}

function pushStatusCode(error: unknown): number | null {
  if (!error || typeof error !== 'object' || !('statusCode' in error)) return null;
  const statusCode = (error as { statusCode?: unknown }).statusCode;
  return typeof statusCode === 'number' ? statusCode : null;
}

export function toPushPayload(notification: PublicNotification): PushPayload {
  return {
    title: notification.title,
    body: notification.body,
    href: notification.href,
    notificationId: notification.id,
    type: notification.type,
  };
}

/**
 * Send one payload to the user's subscriptions.
 * 404 and 410 remove that device. Other failures are ignored.
 * Never logs endpoints, keys, or the payload.
 */
export async function fanOutPush(userId: string, payload: PushPayload, send: PushSend): Promise<void> {
  const subscriptions = await getPushSubscriptionStore().listForUser(userId);
  const body = JSON.stringify(payload);
  for (const subscription of subscriptions) {
    try {
      await send(subscription, body);
    } catch (error) {
      const status = pushStatusCode(error);
      if (status !== 404 && status !== 410) continue;
      try {
        await getPushSubscriptionStore().unsubscribe(userId, subscription.endpoint);
      } catch {
        /* expired-row cleanup must not surface */
      }
    }
  }
}

async function ensureWebPush(): Promise<typeof import('web-push')> {
  const webpush = await import('web-push');
  if (!vapidReady) {
    const subject = env.VAPID_SUBJECT;
    const publicKey = env.VAPID_PUBLIC_KEY;
    const privateKey = env.VAPID_PRIVATE_KEY;
    if (!subject || !publicKey || !privateKey) {
      throw new Error('Push is not configured');
    }
    webpush.setVapidDetails(subject, publicKey, privateKey);
    vapidReady = true;
  }
  return webpush;
}

export async function deliverPush(userId: string, notification: PublicNotification): Promise<void> {
  if (deliveryOverride) {
    await deliveryOverride(userId, notification);
    return;
  }
  if (!isPushConfigured()) return;
  let webpush: typeof import('web-push');
  try {
    webpush = await ensureWebPush();
  } catch {
    return;
  }
  await fanOutPush(userId, toPushPayload(notification), async (subscription, body) => {
    await webpush.sendNotification(
      {
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth },
      },
      body,
    );
  });
}
