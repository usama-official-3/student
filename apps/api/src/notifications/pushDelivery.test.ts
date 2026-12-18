import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createMemoryPushSubscriptionStore,
  resetPushSubscriptionStoreForTests,
} from './pushStore.js';
import { fanOutPush, resetPushVapidForTests, setPushDeliveryForTests } from './pushDelivery.js';
import { notifyUser } from './service.js';
import { resetNotificationStoreForTests } from './store.js';

describe('push delivery', () => {
  beforeEach(() => {
    resetPushSubscriptionStoreForTests(createMemoryPushSubscriptionStore());
    resetNotificationStoreForTests();
    resetPushVapidForTests();
    setPushDeliveryForTests(null);
  });

  it('removes expired subscriptions after 404 and 410', async () => {
    const store = createMemoryPushSubscriptionStore();
    resetPushSubscriptionStoreForTests(store);
    await store.subscribe({
      userId: 'user-a',
      endpoint: 'https://push.example/gone',
      p256dh: 'p',
      auth: 'a',
    });
    await store.subscribe({
      userId: 'user-a',
      endpoint: 'https://push.example/alive',
      p256dh: 'p2',
      auth: 'a2',
    });

    await fanOutPush(
      'user-a',
      {
        title: 'Hello',
        body: 'World',
        href: '/app',
        notificationId: 'n1',
        type: 'welcome',
      },
      async (subscription) => {
        if (subscription.endpoint.endsWith('/gone')) {
          const error = new Error('Gone');
          Object.assign(error, { statusCode: 410 });
          throw error;
        }
      },
    );

    const rows = await store.listForUser('user-a');
    expect(rows).toHaveLength(1);
    expect(rows[0]?.endpoint).toBe('https://push.example/alive');
  });

  it('keeps creating in-app notifications when push delivery fails', async () => {
    setPushDeliveryForTests(async () => {
      throw new Error('push exploded');
    });

    const created = await notifyUser({
      userId: 'user-a',
      type: 'welcome',
      title: 'Welcome',
      body: 'Still stored',
      href: '/app',
      dedupeKey: 'welcome-push-fail',
    });

    expect(created).toMatchObject({
      title: 'Welcome',
      body: 'Still stored',
    });
  });

  it('does not log subscription secrets when a send fails', async () => {
    const store = createMemoryPushSubscriptionStore();
    resetPushSubscriptionStoreForTests(store);
    await store.subscribe({
      userId: 'user-a',
      endpoint: 'https://push.example/secret-endpoint',
      p256dh: 'secret-p256dh',
      auth: 'secret-auth',
    });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await fanOutPush(
      'user-a',
      {
        title: 'Private title',
        body: 'Private body',
        href: '/app',
        notificationId: 'n2',
        type: 'welcome',
      },
      async () => {
        const error = new Error('temporary');
        Object.assign(error, { statusCode: 500 });
        throw error;
      },
    );

    const logged = errorSpy.mock.calls.map((args) => args.map(String).join(' ')).join('\n');
    expect(logged).not.toContain('secret-endpoint');
    expect(logged).not.toContain('secret-p256dh');
    expect(logged).not.toContain('secret-auth');
    expect(logged).not.toContain('Private body');
    errorSpy.mockRestore();
  });
});
