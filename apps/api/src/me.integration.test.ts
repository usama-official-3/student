import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { MemoryAcademicStore } from './academic/memoryStore.js';
import { resetAcademicStoreForTests } from './academic/service.js';
import { MemoryAuthStore } from './auth/memoryStore.js';
import { resetAuthStoreForTests } from './auth/service.js';
import { MemoryEmailProvider, resetEmailProviderForTests } from './email/index.js';
import { resetRateLimitsForTests } from './middleware/rateLimit.js';

describe('Account export & delete', () => {
  let app: Express;
  let emails: MemoryEmailProvider;

  beforeEach(async () => {
    process.env.NODE_ENV = 'test';
    process.env.AUTH_STORE = 'memory';
    process.env.EMAIL_PROVIDER = 'memory';
    process.env.JWT_ACCESS_SECRET = 'test-access-secret-at-least-32-chars!!';
    process.env.CORS_ORIGIN = 'http://localhost:5173';
    process.env.APP_PUBLIC_URL = 'http://localhost:5173';

    resetAuthStoreForTests(new MemoryAuthStore());
    resetAcademicStoreForTests(new MemoryAcademicStore());
    emails = new MemoryEmailProvider();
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

  async function registerVerified(email: string): Promise<string> {
    const register = await request(app).post('/api/v1/auth/register').send({
      email,
      password: 'password1234',
      displayName: 'Export User',
    });
    expect(register.status).toBe(201);
    const token = extractTokenFromEmail();
    await request(app).post('/api/v1/auth/verify-email').send({ token });
    const login = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'password1234',
    });
    expect(login.status).toBe(200);
    return login.body.accessToken as string;
  }

  it('blocks export and delete when email unverified', async () => {
    const register = await request(app).post('/api/v1/auth/register').send({
      email: 'unverified-export@example.com',
      password: 'password1234',
    });
    const access = register.body.accessToken as string;

    const exp = await request(app)
      .get('/api/v1/me/export')
      .set('Authorization', `Bearer ${access}`);
    expect(exp.status).toBe(403);
    expect(exp.body.error.code).toBe('EMAIL_UNVERIFIED');

    const del = await request(app)
      .delete('/api/v1/me')
      .set('Authorization', `Bearer ${access}`)
      .send({ confirm: 'DELETE' });
    expect(del.status).toBe(403);
  });

  it('exports account JSON and soft-deletes with confirm', async () => {
    const access = await registerVerified('export-me@example.com');

    await request(app)
      .post('/api/v1/semesters')
      .set('Authorization', `Bearer ${access}`)
      .send({
        name: 'Fall',
        startDate: '2026-09-01',
        endDate: '2026-12-15',
      });

    const exp = await request(app)
      .get('/api/v1/me/export')
      .set('Authorization', `Bearer ${access}`);
    expect(exp.status).toBe(200);
    expect(exp.body.formatVersion).toBe('studentos_export_v1');
    expect(exp.body.user.email).toBe('export-me@example.com');
    expect(exp.body.semesters).toHaveLength(1);
    expect(exp.headers['content-disposition']).toMatch(/studentos-export/);

    const badConfirm = await request(app)
      .delete('/api/v1/me')
      .set('Authorization', `Bearer ${access}`)
      .send({ confirm: 'delete' });
    expect(badConfirm.status).toBe(400);

    const del = await request(app)
      .delete('/api/v1/me')
      .set('Authorization', `Bearer ${access}`)
      .send({ confirm: 'DELETE' });
    expect(del.status).toBe(200);
    expect(del.body.deleted).toBe(true);

    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${access}`);
    expect(me.status).toBe(401);

    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'export-me@example.com',
      password: 'password1234',
    });
    expect(login.status).toBe(401);
  });
});
