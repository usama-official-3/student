import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { MemoryAcademicStore } from './academic/memoryStore.js';
import { resetAcademicStoreForTests } from './academic/service.js';
import { MemoryAuthStore } from './auth/memoryStore.js';
import { resetAuthStoreForTests } from './auth/service.js';
import { MemoryEmailProvider, resetEmailProviderForTests } from './email/index.js';
import { resetRateLimitsForTests } from './middleware/rateLimit.js';

describe('Assignments, exams, calendar', () => {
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
      email: `cal-${Date.now()}@example.com`,
      password: 'password1234',
    });
    access = reg.body.accessToken;

    const sem = await request(app)
      .post('/api/v1/semesters')
      .set('Authorization', `Bearer ${access}`)
      .send({ name: 'Fall', startDate: '2026-08-01', endDate: '2026-12-15' });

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
  });

  it('CRUD assignments with status filter and calendar range', async () => {
    const created = await request(app)
      .post('/api/v1/assignments')
      .set('Authorization', `Bearer ${access}`)
      .send({
        courseId,
        title: 'Essay',
        dueAt: '2026-11-01T17:00:00.000Z',
        estimatedMinutes: 120,
        priority: 'high',
      });
    expect(created.status).toBe(201);

    const exam = await request(app)
      .post('/api/v1/examinations')
      .set('Authorization', `Bearer ${access}`)
      .send({
        courseId,
        title: 'Midterm',
        startsAt: '2026-11-10T09:00:00.000Z',
        endsAt: '2026-11-10T11:00:00.000Z',
        prepMinutes: 180,
      });
    expect(exam.status).toBe(201);

    const badExam = await request(app)
      .post('/api/v1/examinations')
      .set('Authorization', `Bearer ${access}`)
      .send({
        courseId,
        title: 'Bad',
        startsAt: '2026-11-12T09:00:00.000Z',
        endsAt: '2026-11-11T09:00:00.000Z',
      });
    expect(badExam.status).toBe(400);

    const filtered = await request(app)
      .get('/api/v1/assignments?status=todo')
      .set('Authorization', `Bearer ${access}`);
    expect(filtered.body.assignments).toHaveLength(1);

    const feed = await request(app)
      .get('/api/v1/calendar?from=2026-11-01T00:00:00.000Z&to=2026-11-30T23:59:59.000Z')
      .set('Authorization', `Bearer ${access}`);
    expect(feed.status).toBe(200);
    expect(feed.body.events.length).toBe(2);
    expect(feed.body.events[0].countdown).toBeTruthy();

    const inverted = await request(app)
      .get('/api/v1/calendar?from=2026-12-01T00:00:00.000Z&to=2026-11-01T00:00:00.000Z')
      .set('Authorization', `Bearer ${access}`);
    expect(inverted.status).toBe(400);

    const tz = await request(app)
      .patch('/api/v1/calendar/timezone')
      .set('Authorization', `Bearer ${access}`)
      .send({ timezone: 'Asia/Dhaka' });
    expect(tz.status).toBe(200);
    expect(tz.body.timezone).toBe('Asia/Dhaka');

    const badTz = await request(app)
      .patch('/api/v1/calendar/timezone')
      .set('Authorization', `Bearer ${access}`)
      .send({ timezone: 'Not/Real' });
    expect(badTz.status).toBe(400);
  });
});
