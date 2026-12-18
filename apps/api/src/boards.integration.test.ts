import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { MemoryAcademicStore } from './academic/memoryStore.js';
import { resetAcademicStoreForTests } from './academic/service.js';
import { MemoryAuthStore } from './auth/memoryStore.js';
import { resetAuthStoreForTests } from './auth/service.js';
import { resetBoardStoreForTests } from './boards/store.js';
import { MemoryEmailProvider, resetEmailProviderForTests } from './email/index.js';
import { resetRateLimitsForTests } from './middleware/rateLimit.js';

describe('Boards', () => {
  let app: Express;
  let accessToken: string;

  beforeEach(async () => {
    process.env.NODE_ENV = 'test';
    process.env.AUTH_STORE = 'memory';
    process.env.EMAIL_PROVIDER = 'memory';
    process.env.JWT_ACCESS_SECRET = 'test-access-secret-at-least-32-chars!!';
    process.env.CORS_ORIGIN = 'http://localhost:5173';
    process.env.APP_PUBLIC_URL = 'http://localhost:5173';

    resetAuthStoreForTests(new MemoryAuthStore());
    resetAcademicStoreForTests(new MemoryAcademicStore());
    resetBoardStoreForTests();
    resetEmailProviderForTests(new MemoryEmailProvider());
    resetRateLimitsForTests();

    const mod = await import('./app.js');
    app = mod.createApp();

    const email = `boards-${Date.now()}@example.com`;
    const reg = await request(app).post('/api/v1/auth/register').send({
      email,
      password: 'password1234',
    });
    accessToken = reg.body.accessToken as string;
  });

  it('creates, updates document, and lists boards', async () => {
    const created = await request(app)
      .post('/api/v1/boards')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Review board' });
    expect(created.status).toBe(201);
    expect(created.body.board.title).toBe('Review board');
    const id = created.body.board.id as string;

    const patched = await request(app)
      .patch(`/api/v1/boards/${id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ documentJson: { document: { store: {} }, session: {} } });
    expect(patched.status).toBe(200);
    expect(patched.body.board.documentJson).toBeTruthy();

    const listed = await request(app)
      .get('/api/v1/boards')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(listed.status).toBe(200);
    expect(listed.body.boards.some((b: { id: string }) => b.id === id)).toBe(true);
  });
});
