import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { MemoryAcademicStore } from './academic/memoryStore.js';
import { resetAcademicStoreForTests } from './academic/service.js';
import { MemoryAuthStore } from './auth/memoryStore.js';
import { resetAuthStoreForTests } from './auth/service.js';
import { MemoryEmailProvider, resetEmailProviderForTests } from './email/index.js';
import { resetRateLimitsForTests } from './middleware/rateLimit.js';

describe('Study planner', () => {
  let app: Express;
  let access: string;
  let courseId: string;

  beforeEach(async () => {
    process.env.NODE_ENV = 'test';
    process.env.AUTH_STORE = 'memory';
    process.env.EMAIL_PROVIDER = 'memory';
    process.env.JWT_ACCESS_SECRET = 'test-access-secret-at-least-32-chars!!';
    process.env.CORS_ORIGIN = 'http://localhost:5173';
    process.env.APP_PUBLIC_URL = 'http://localhost:5173';

    resetAuthStoreForTests(new MemoryAuthStore());
    resetAcademicStoreForTests(new MemoryAcademicStore());
    resetEmailProviderForTests(new MemoryEmailProvider());
    resetRateLimitsForTests();

    const mod = await import('./app.js');
    app = mod.createApp();

    const reg = await request(app).post('/api/v1/auth/register').send({
      email: `plan-${Date.now()}@example.com`,
      password: 'password1234',
    });
    access = reg.body.accessToken;

    const sem = await request(app)
      .post('/api/v1/semesters')
      .set('Authorization', `Bearer ${access}`)
      .send({ name: 'Fall', startDate: '2026-08-01', endDate: '2026-12-15', activate: true });

    const course = await request(app)
      .post('/api/v1/courses')
      .set('Authorization', `Bearer ${access}`)
      .send({
        semesterId: sem.body.semester.id,
        code: 'CS101',
        name: 'CS',
        credits: 3,
      });
    courseId = course.body.course.id;

    await request(app)
      .post('/api/v1/examinations')
      .set('Authorization', `Bearer ${access}`)
      .send({
        courseId,
        title: 'Midterm',
        startsAt: '2026-10-29T15:00:00.000Z',
        prepMinutes: 90,
      });

    await request(app)
      .post('/api/v1/assignments')
      .set('Authorization', `Bearer ${access}`)
      .send({
        courseId,
        title: 'Homework 3',
        dueAt: '2026-10-31T23:59:00.000Z',
        estimatedMinutes: 60,
        priority: 'high',
      });
  });

  it('generate → edit → reload persists; zero capacity errors', async () => {
    const emptyCap = await request(app)
      .post('/api/v1/planner/generate')
      .set('Authorization', `Bearer ${access}`)
      .send({ weekStart: '2026-10-26', availableMinutesPerDay: 0 });
    expect(emptyCap.status).toBe(400);
    expect(emptyCap.body.error.code).toBe('ZERO_CAPACITY');

    const generated = await request(app)
      .post('/api/v1/planner/generate')
      .set('Authorization', `Bearer ${access}`)
      .send({ weekStart: '2026-10-26', availableMinutesPerDay: 90 });
    expect(generated.status).toBe(201);
    expect(generated.body.plan.algorithmVersion).toBe('planner_v1');
    expect(generated.body.sessions.length).toBeGreaterThan(0);
    expect(generated.body.meta.conflictPolicy).toContain('manual');

    const sessionId = generated.body.sessions[0].id as string;
    const patched = await request(app)
      .patch(`/api/v1/planner/sessions/${sessionId}`)
      .set('Authorization', `Bearer ${access}`)
      .send({ status: 'done', title: 'Midterm prep (edited)' });
    expect(patched.status).toBe(200);
    expect(patched.body.session.status).toBe('done');
    expect(patched.body.session.title).toBe('Midterm prep (edited)');

    const current = await request(app)
      .get('/api/v1/planner/current')
      .set('Authorization', `Bearer ${access}`);
    expect(current.status).toBe(200);
    expect(current.body.plan.userEdited).toBe(true);
    const edited = current.body.sessions.find((s: { id: string }) => s.id === sessionId);
    expect(edited.status).toBe('done');
    expect(edited.title).toBe('Midterm prep (edited)');

    const manual = await request(app)
      .post('/api/v1/planner/sessions')
      .set('Authorization', `Bearer ${access}`)
      .send({
        title: 'Manual review',
        scheduledDate: '2026-10-27',
        startMinute: 18 * 60,
        durationMinutes: 30,
      });
    expect(manual.status).toBe(201);

    const regen = await request(app)
      .post('/api/v1/planner/generate')
      .set('Authorization', `Bearer ${access}`)
      .send({ weekStart: '2026-10-26', availableMinutesPerDay: 90 });
    expect(regen.status).toBe(201);
    const manuals = regen.body.sessions.filter((s: { source: string }) => s.source === 'manual');
    expect(manuals.some((s: { title: string }) => s.title === 'Manual review')).toBe(true);
  });
});
