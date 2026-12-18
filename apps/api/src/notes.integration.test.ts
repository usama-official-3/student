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

describe('Notes & AI quizzes', () => {
  let app: Express;
  let emails: MemoryEmailProvider;
  let ai: MockAiProvider;
  let unverifiedAccess: string;
  let verifiedAccess: string;
  let noteId: string;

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

    const email = `notes-${Date.now()}@example.com`;
    const reg = await request(app).post('/api/v1/auth/register').send({
      email,
      password: 'password1234',
    });
    unverifiedAccess = reg.body.accessToken;

    const note = await request(app)
      .post('/api/v1/notes')
      .set('Authorization', `Bearer ${unverifiedAccess}`)
      .send({
        title: 'Mitosis',
        contentText: 'Mitosis has phases: prophase, metaphase, anaphase, telophase.',
      });
    expect(note.status).toBe(201);
    noteId = note.body.note.id;

    const match = /token=([^&\s"]+)/.exec(emails.messages.at(-1)!.text);
    await request(app).post('/api/v1/auth/verify-email').send({ token: decodeURIComponent(match![1]!) });
    const login = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'password1234',
    });
    verifiedAccess = login.body.accessToken;
  });

  it('blocks generate when unverified; mock generate → attempt → topics', async () => {
    const blocked = await request(app)
      .post(`/api/v1/notes/${noteId}/generate-quiz`)
      .set('Authorization', `Bearer ${unverifiedAccess}`)
      .send({ questionCount: 3 });
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('EMAIL_UNVERIFIED');

    const generated = await request(app)
      .post(`/api/v1/notes/${noteId}/generate-quiz`)
      .set('Authorization', `Bearer ${verifiedAccess}`)
      .send({ questionCount: 3, difficulty: 'easy' });
    expect(generated.status).toBe(201);
    expect(generated.body.quiz.id).toBeTruthy();
    expect(generated.body.questionCount).toBe(3);

    const quizId = generated.body.quiz.id as string;
    const playable = await request(app)
      .get(`/api/v1/quizzes/${quizId}`)
      .set('Authorization', `Bearer ${verifiedAccess}`);
    expect(playable.status).toBe(200);
    expect(playable.body.questions[0].correctIndex).toBeUndefined();
    expect(playable.body.questions).toHaveLength(3);

    const started = await request(app)
      .post(`/api/v1/quizzes/${quizId}/attempts`)
      .set('Authorization', `Bearer ${verifiedAccess}`);
    expect(started.status).toBe(201);
    const attemptId = started.body.attempt.id as string;
    const answers = (started.body.questions as Array<{ id: string }>).map((q) => ({
      questionId: q.id,
      selectedIndex: 0,
    }));

    const submitted = await request(app)
      .post(`/api/v1/quizzes/attempts/${attemptId}/submit`)
      .set('Authorization', `Bearer ${verifiedAccess}`)
      .send({ answers });
    expect(submitted.status).toBe(200);
    expect(submitted.body.attempt.scorePct).toBe(100);
    expect(submitted.body.results[0].correctIndex).toBe(0);

    const topics = await request(app)
      .get('/api/v1/topics')
      .set('Authorization', `Bearer ${verifiedAccess}`);
    expect(topics.status).toBe(200);
    expect(topics.body.topics.length).toBeGreaterThan(0);
    expect(topics.body.topics[0].masteryPct).toBe(100);

    const history = await request(app)
      .get('/api/v1/quizzes/attempts')
      .set('Authorization', `Bearer ${verifiedAccess}`);
    expect(history.body.attempts).toHaveLength(1);
  });

  it('returns AI_UNAVAILABLE from mock without persisting quiz', async () => {
    ai.setMode('unavailable');
    const before = await request(app)
      .get('/api/v1/quizzes')
      .set('Authorization', `Bearer ${verifiedAccess}`);
    const count = before.body.quizzes.length;

    const res = await request(app)
      .post(`/api/v1/notes/${noteId}/generate-quiz`)
      .set('Authorization', `Bearer ${verifiedAccess}`)
      .send({ questionCount: 2 });
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('AI_UNAVAILABLE');

    const after = await request(app)
      .get('/api/v1/quizzes')
      .set('Authorization', `Bearer ${verifiedAccess}`);
    expect(after.body.quizzes).toHaveLength(count);
  });

  it('returns AI_INVALID_OUTPUT without persisting quiz', async () => {
    ai.setMode('invalid');
    const res = await request(app)
      .post(`/api/v1/notes/${noteId}/generate-quiz`)
      .set('Authorization', `Bearer ${verifiedAccess}`)
      .send({ questionCount: 2 });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('AI_INVALID_OUTPUT');
  });

  it('enforces note ownership on generate', async () => {
    const other = await request(app).post('/api/v1/auth/register').send({
      email: `other-${Date.now()}@example.com`,
      password: 'password1234',
    });
    const match = /token=([^&\s"]+)/.exec(emails.messages.at(-1)!.text);
    await request(app).post('/api/v1/auth/verify-email').send({ token: decodeURIComponent(match![1]!) });
    const login = await request(app).post('/api/v1/auth/login').send({
      email: other.body.user.email,
      password: 'password1234',
    });

    const res = await request(app)
      .post(`/api/v1/notes/${noteId}/generate-quiz`)
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .send({ questionCount: 2 });
    expect(res.status).toBe(404);
  });
});
