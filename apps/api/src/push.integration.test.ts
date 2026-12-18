import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { MemoryAuthStore } from './auth/memoryStore.js';
import { CSRF_COOKIE } from './auth/cookies.js';
import { resetAuthStoreForTests } from './auth/service.js';
import { setPushConfiguredForTests } from './config.js';
import { MemoryEmailProvider, resetEmailProviderForTests } from './email/index.js';
import { resetRateLimitsForTests } from './middleware/rateLimit.js';
import {
  createMemoryPushSubscriptionStore,
  resetPushSubscriptionStoreForTests,
} from './notifications/pushStore.js';

describe('Push API integration', () => {
  let app: Express;
  let store: MemoryAuthStore;
  let emails: MemoryEmailProvider;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.AUTH_STORE = 'memory';
    process.env.EMAIL_PROVIDER = 'memory';
    process.env.JWT_ACCESS_SECRET = 'test-access-secret-at-least-32-chars!!';
    process.env.CORS_ORIGIN = 'http://localhost:5173';
    process.env.APP_PUBLIC_URL = 'http://localhost:5173';
    process.env.PUSH_ENABLED = 'false';
    const mod = await import('./app.js');
    app = mod.createApp();
  }, 30_000);

  beforeEach(() => {
    store = new MemoryAuthStore();
    emails = new MemoryEmailProvider();
    resetAuthStoreForTests(store);
    resetEmailProviderForTests(emails);
    resetRateLimitsForTests();
    resetPushSubscriptionStoreForTests(createMemoryPushSubscriptionStore());
    setPushConfiguredForTests(null);
  });

  async function register(email: string) {
    const res = await request(app).post('/api/v1/auth/register').send({
      email,
      password: 'password1234',
      displayName: 'Student',
    });
    expect(res.status).toBe(201);
    return {
      access: res.body.accessToken as string,
      userId: res.body.user.id as string,
      cookies: asCookieArray(res.headers['set-cookie']),
    };
  }

  async function verifyLatest() {
    const last = emails.messages.at(-1);
    expect(last).toBeTruthy();
    const match = /token=([^&\s"]+)/.exec(last!.text);
    expect(match?.[1]).toBeTruthy();
    const token = decodeURIComponent(match![1]!);
    const verified = await request(app).post('/api/v1/auth/verify-email').send({ token });
    expect(verified.status).toBe(200);
  }

  it('reports push disabled and rejects subscribe while VAPID is off', async () => {
    const { access } = await register('push-off@example.com');
    const config = await request(app)
      .get('/api/v1/notifications/push/vapid-public-key')
      .set('Authorization', `Bearer ${access}`);
    expect(config.status).toBe(200);
    expect(config.body).toEqual({ enabled: false, publicKey: null });

    const subscribe = await request(app)
      .post('/api/v1/notifications/push/subscribe')
      .set('Authorization', `Bearer ${access}`)
      .send({
        endpoint: 'https://push.example/device-a',
        keys: { p256dh: 'p', auth: 'a' },
      });
    expect(subscribe.status).toBe(503);
    expect(subscribe.body.error.code).toBe('PUSH_DISABLED');
  });

  it(
    'rejects an endpoint already owned by another account',
    async () => {
    setPushConfiguredForTests(true);
    const a = await register('owner-a@example.com');
    const b = await register('owner-b@example.com');
    const endpoint = 'https://push.example/shared-device';

    const first = await request(app)
      .post('/api/v1/notifications/push/subscribe')
      .set('Authorization', `Bearer ${a.access}`)
      .send({ endpoint, keys: { p256dh: 'p1', auth: 'a1' } });
    expect(first.status).toBe(201);

    const conflict = await request(app)
      .post('/api/v1/notifications/push/subscribe')
      .set('Authorization', `Bearer ${b.access}`)
      .send({ endpoint, keys: { p256dh: 'p2', auth: 'a2' } });
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe('ENDPOINT_OWNED');
  },
    20_000,
  );

  it(
    'clears the device on logout and still returns 204 if unsubscribe already happened',
    async () => {
    setPushConfiguredForTests(true);
    const session = await register('logout-push@example.com');
    const endpoint = 'https://push.example/logout-device';
    await request(app)
      .post('/api/v1/notifications/push/subscribe')
      .set('Authorization', `Bearer ${session.access}`)
      .send({ endpoint, keys: { p256dh: 'p', auth: 'a' } });

    const csrf = cookieValue(session.cookies, CSRF_COOKIE)!;
    const logout = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', cookieHeader(session.cookies))
      .set('X-CSRF-Token', csrf)
      .send({ endpoint });
    expect(logout.status).toBe(204);

    const status = await request(app)
      .post('/api/v1/notifications/push/status')
      .set('Authorization', `Bearer ${session.access}`)
      .send({ endpoint });
    // Access token may still verify, but the device must be gone for this user.
    expect(status.status).toBe(200);
    expect(status.body.registered).toBe(false);
  },
    20_000,
  );

  it(
    'removes every device during account soft-delete',
    async () => {
    setPushConfiguredForTests(true);
    const pushStore = createMemoryPushSubscriptionStore();
    resetPushSubscriptionStoreForTests(pushStore);

    const session = await register('delete-push@example.com');
    await verifyLatest();
    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'delete-push@example.com',
      password: 'password1234',
    });
    const access = login.body.accessToken as string;
    const userId = login.body.user.id as string;

    await request(app)
      .post('/api/v1/notifications/push/subscribe')
      .set('Authorization', `Bearer ${access}`)
      .send({
        endpoint: 'https://push.example/phone',
        keys: { p256dh: 'p', auth: 'a' },
      });
    await request(app)
      .post('/api/v1/notifications/push/subscribe')
      .set('Authorization', `Bearer ${access}`)
      .send({
        endpoint: 'https://push.example/laptop',
        keys: { p256dh: 'p2', auth: 'a2' },
      });
    expect(await pushStore.listForUser(userId)).toHaveLength(2);

    const del = await request(app)
      .delete('/api/v1/me')
      .set('Authorization', `Bearer ${access}`)
      .send({ confirm: 'DELETE' });
    expect(del.status).toBe(200);
    expect(del.body.deleted).toBe(true);
    expect(await pushStore.listForUser(userId)).toHaveLength(0);
  },
    30_000,
  );
});

function asCookieArray(header: string | string[] | undefined): string[] {
  if (!header) return [];
  return Array.isArray(header) ? header : [header];
}

function cookieValue(setCookie: string[], name: string): string | undefined {
  const line = setCookie.find((c) => c.startsWith(`${name}=`));
  if (!line) return undefined;
  return line.split(';')[0]?.split('=').slice(1).join('=');
}

function cookieHeader(setCookie: string[]): string {
  return setCookie.map((c) => c.split(';')[0]).join('; ');
}
