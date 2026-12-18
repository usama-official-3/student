import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { MemoryAcademicStore } from './academic/memoryStore.js';
import { resetAcademicStoreForTests } from './academic/service.js';
import { MockAiProvider, resetAiProviderForTests } from './ai/index.js';
import { MemoryAuthStore } from './auth/memoryStore.js';
import { resetAuthStoreForTests } from './auth/service.js';
import { MemoryEmailProvider, resetEmailProviderForTests } from './email/index.js';
import { resetRateLimitsForTests } from './middleware/rateLimit.js';

describe('AI recommendations', () => {
  let app: Express;
  let emails: MemoryEmailProvider;
  let ai: MockAiProvider;
  let unverifiedAccess: string;
  let verifiedAccess: string;

  beforeEach(async () => {
    process.env.NODE_ENV = 'test';
    process.env.AUTH_STORE = 'memory';
    process.env.EMAIL_PROVIDER = 'memory';
    process.env.AI_PROVIDER = 'mock';
    process.env.JWT_ACCESS_SECRET = 'test-access-secret-at-least-32-chars!!';
    process.env.CORS_ORIGIN = 'http://localhost:5173';
    process.env.APP_PUBLIC_URL = 'http://localhost:5173';

    resetAuthStoreForTests(new MemoryAuthStore());
    resetAcademicStoreForTests(new MemoryAcademicStore());
    emails = new MemoryEmailProvider();
    resetEmailProviderForTests(emails);
    ai = new MockAiProvider();
    resetAiProviderForTests(ai);
    resetRateLimitsForTests();

    const mod = await import('./app.js');
    app = mod.createApp();

    const email = `rec-${Date.now()}@example.com`;
    const reg = await request(app).post('/api/v1/auth/register').send({
      email,
      password: 'password1234',
    });
    unverifiedAccess = reg.body.accessToken;

    const match = /token=([^&\s"]+)/.exec(emails.messages.at(-1)!.text);
    await request(app).post('/api/v1/auth/verify-email').send({
      token: decodeURIComponent(match![1]!),
    });
    const login = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'password1234',
    });
    verifiedAccess = login.body.accessToken;
  });

  it('blocks unverified generate; mock generate returns facts + items; latest persists', async () => {
    const blocked = await request(app)
      .post('/api/v1/recommendations/generate')
      .set('Authorization', `Bearer ${unverifiedAccess}`);
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('EMAIL_UNVERIFIED');

    const generated = await request(app)
      .post('/api/v1/recommendations/generate')
      .set('Authorization', `Bearer ${verifiedAccess}`);
    expect(generated.status).toBe(201);
    expect(generated.body.recommendations.source).toBe('ai');
    expect(generated.body.recommendations.facts).toBeTruthy();
    expect(generated.body.recommendations.facts.gpa).toBeDefined();
    expect(Array.isArray(generated.body.recommendations.items)).toBe(true);
    expect(generated.body.recommendations.items.length).toBeGreaterThan(0);
    expect(
      generated.body.recommendations.items.every((i: { actionRoute: string }) =>
        i.actionRoute.startsWith('/app'),
      ),
    ).toBe(true);

    const latest = await request(app)
      .get('/api/v1/recommendations/latest')
      .set('Authorization', `Bearer ${verifiedAccess}`);
    expect(latest.status).toBe(200);
    expect(latest.body.recommendations.id).toBe(generated.body.recommendations.id);
    expect(latest.body.recommendations.facts.gpa).toEqual(
      generated.body.recommendations.facts.gpa,
    );
  });

  it('falls back to deterministic items when AI unavailable (no fabricated GPA)', async () => {
    ai.setMode('unavailable');
    const res = await request(app)
      .post('/api/v1/recommendations/generate')
      .set('Authorization', `Bearer ${verifiedAccess}`);
    expect(res.status).toBe(201);
    expect(res.body.recommendations.source).toBe('fallback');
    expect(res.body.recommendations.aiError.code).toBe('AI_UNAVAILABLE');
    expect(res.body.recommendations.facts.gpa.cumulative).toBeNull();
    expect(res.body.recommendations.items.length).toBeGreaterThan(0);
  });
});
