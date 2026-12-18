import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { MemoryEmailProvider, resetEmailProviderForTests } from './email/index.js';
import { MemoryAuthStore } from './auth/memoryStore.js';
import { resetAuthStoreForTests } from './auth/service.js';
import { resetRateLimitsForTests } from './middleware/rateLimit.js';
import { CSRF_COOKIE, REFRESH_COOKIE } from './auth/cookies.js';

describe('Auth integration', () => {
  let app: Express;
  let emails: MemoryEmailProvider;
  let store: MemoryAuthStore;

  beforeEach(async () => {
    process.env.NODE_ENV = 'test';
    process.env.AUTH_STORE = 'memory';
    process.env.EMAIL_PROVIDER = 'memory';
    process.env.JWT_ACCESS_SECRET = 'test-access-secret-at-least-32-chars!!';
    process.env.CORS_ORIGIN = 'http://localhost:5173';
    process.env.APP_PUBLIC_URL = 'http://localhost:5173';

    store = new MemoryAuthStore();
    emails = new MemoryEmailProvider();
    resetAuthStoreForTests(store);
    resetEmailProviderForTests(emails);
    resetRateLimitsForTests();

    const mod = await import('./app.js');
    app = mod.createApp();
  });

  function extractTokenFromEmail(): string {
    const last = emails.messages.at(-1);
    expect(last).toBeTruthy();
    const match = /token=([^&\s"]+)/.exec(last!.text);
    expect(match?.[1]).toBeTruthy();
    return decodeURIComponent(match![1]!);
  }

  it('registers, returns me, allows core ping when unverified, blocks sensitive', async () => {
    const register = await request(app).post('/api/v1/auth/register').send({
      email: 'student@example.com',
      password: 'password1234',
      displayName: 'Student',
    });
    expect(register.status).toBe(201);
    expect(register.body.user.emailVerified).toBe(false);
    expect(register.body.accessToken).toBeTruthy();
    expect(register.headers['set-cookie']).toBeTruthy();

    const access = register.body.accessToken as string;

    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${access}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('student@example.com');

    const core = await request(app)
      .get('/api/v1/core/ping')
      .set('Authorization', `Bearer ${access}`);
    expect(core.status).toBe(200);

    const sensitive = await request(app)
      .get('/api/v1/sensitive/ping')
      .set('Authorization', `Bearer ${access}`);
    expect(sensitive.status).toBe(403);
    expect(sensitive.body.error.code).toBe('EMAIL_UNVERIFIED');
  });

  it('verifies email single-use and unlocks sensitive route', async () => {
    await request(app).post('/api/v1/auth/register').send({
      email: 'verify@example.com',
      password: 'password1234',
    });
    const token = extractTokenFromEmail();

    const first = await request(app).post('/api/v1/auth/verify-email').send({ token });
    expect(first.status).toBe(200);
    expect(first.body.user.emailVerified).toBe(true);

    const second = await request(app).post('/api/v1/auth/verify-email').send({ token });
    expect(second.status).toBe(400);

    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'verify@example.com',
      password: 'password1234',
    });
    const access = login.body.accessToken as string;
    const sensitive = await request(app)
      .get('/api/v1/sensitive/ping')
      .set('Authorization', `Bearer ${access}`);
    expect(sensitive.status).toBe(200);
  });

  it('rotates refresh tokens and rejects reuse', async () => {
    const register = await request(app).post('/api/v1/auth/register').send({
      email: 'refresh@example.com',
      password: 'password1234',
    });

    const cookies = asCookieArray(register.headers['set-cookie']);
    const refresh = cookieValue(cookies, REFRESH_COOKIE);
    const csrf = cookieValue(cookies, CSRF_COOKIE);
    expect(refresh).toBeTruthy();
    expect(csrf).toBeTruthy();

    const refreshed = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookieHeader(cookies))
      .set('X-CSRF-Token', csrf!);
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.accessToken).toBeTruthy();

    const reuse = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', `${REFRESH_COOKIE}=${refresh}; ${CSRF_COOKIE}=${csrf}`)
      .set('X-CSRF-Token', csrf!);
    expect(reuse.status).toBe(401);
  });

  it('rejects refresh without CSRF', async () => {
    const register = await request(app).post('/api/v1/auth/register').send({
      email: 'csrf@example.com',
      password: 'password1234',
    });
    const cookies = asCookieArray(register.headers['set-cookie']);
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookieHeader(cookies));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_REJECTED');
  });

  it('ownership stub returns 404 for other user ids', async () => {
    const a = await request(app).post('/api/v1/auth/register').send({
      email: 'owner@example.com',
      password: 'password1234',
    });
    const access = a.body.accessToken as string;
    const self = await request(app)
      .get(`/api/v1/owned/${a.body.user.id}`)
      .set('Authorization', `Bearer ${access}`);
    expect(self.status).toBe(200);

    const other = await request(app)
      .get('/api/v1/owned/not-my-id')
      .set('Authorization', `Bearer ${access}`);
    expect(other.status).toBe(404);
  });

  it('supports forgot/reset password flow', async () => {
    await request(app).post('/api/v1/auth/register').send({
      email: 'reset@example.com',
      password: 'password1234',
    });
    emails.clear();

    const forgot = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'reset@example.com' });
    expect(forgot.status).toBe(200);

    const token = extractTokenFromEmail();
    const reset = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token, password: 'newpassword99' });
    expect(reset.status).toBe(200);

    const oldLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'reset@example.com',
      password: 'password1234',
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'reset@example.com',
      password: 'newpassword99',
    });
    expect(newLogin.status).toBe(200);
  });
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
