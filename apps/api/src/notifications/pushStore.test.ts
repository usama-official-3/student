import { describe, expect, it } from 'vitest';
import { createMemoryPushSubscriptionStore } from './pushStore.js';

const keys = { p256dh: 'key-a', auth: 'auth-a' };

describe('memory push subscription store', () => {
  it('creates, updates the same user, and refuses another account', async () => {
    const store = createMemoryPushSubscriptionStore();
    const endpoint = 'https://push.example/device-1';

    const created = await store.subscribe({
      userId: 'user-a',
      endpoint,
      ...keys,
    });
    expect(created).toEqual({ ok: true, created: true });

    const updated = await store.subscribe({
      userId: 'user-a',
      endpoint,
      p256dh: 'key-b',
      auth: 'auth-b',
    });
    expect(updated).toEqual({ ok: true, created: false });

    const conflict = await store.subscribe({
      userId: 'user-b',
      endpoint,
      p256dh: 'key-c',
      auth: 'auth-c',
    });
    expect(conflict).toEqual({ ok: false, reason: 'endpoint_owned_by_other_user' });

    const rows = await store.listForUser('user-a');
    expect(rows).toHaveLength(1);
    expect(rows[0]?.p256dh).toBe('key-b');
    expect(await store.listForUser('user-b')).toHaveLength(0);
  });

  it('unsubscribes only the owner and deletes every device on account removal', async () => {
    const store = createMemoryPushSubscriptionStore();
    await store.subscribe({
      userId: 'user-a',
      endpoint: 'https://push.example/phone',
      p256dh: 'p',
      auth: 'a',
    });
    await store.subscribe({
      userId: 'user-a',
      endpoint: 'https://push.example/laptop',
      p256dh: 'p2',
      auth: 'a2',
    });

    expect(await store.unsubscribe('user-b', 'https://push.example/phone')).toBe(false);
    expect(await store.unsubscribe('user-a', 'https://push.example/phone')).toBe(true);
    expect(await store.deleteAllForUser('user-a')).toBe(1);
    expect(await store.listForUser('user-a')).toHaveLength(0);
  });
});
