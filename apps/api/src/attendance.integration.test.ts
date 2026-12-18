import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { MemoryAcademicStore } from './academic/memoryStore.js';
import { resetAcademicStoreForTests } from './academic/service.js';
import { MemoryAuthStore } from './auth/memoryStore.js';
import { resetAuthStoreForTests } from './auth/service.js';
import { MemoryEmailProvider, resetEmailProviderForTests } from './email/index.js';
import { resetRateLimitsForTests } from './middleware/rateLimit.js';

describe('Attendance & risk', () => {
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
      email: `att-${Date.now()}@example.com`,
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

  it('upserts aggregate attendance and returns insights', async () => {
    const empty = await request(app)
      .get(`/api/v1/courses/${courseId}/attendance`)
      .set('Authorization', `Bearer ${access}`);
    expect(empty.status).toBe(200);
    expect(empty.body.insight.reason).toBe('NO_CLASSES');

    const bad = await request(app)
      .put(`/api/v1/courses/${courseId}/attendance`)
      .set('Authorization', `Bearer ${access}`)
      .send({ classesHeld: 5, classesAttended: 6 });
    expect(bad.status).toBe(400);

    const put = await request(app)
      .put(`/api/v1/courses/${courseId}/attendance`)
      .set('Authorization', `Bearer ${access}`)
      .send({ classesHeld: 20, classesAttended: 10 });
    expect(put.status).toBe(200);
    expect(put.body.insight.risk).toBe('critical');
    expect(put.body.insight.percent).toBe(50);
    expect(put.body.insight.nextSteps.length).toBeGreaterThan(0);

    const insights = await request(app)
      .get('/api/v1/attendance/insights')
      .set('Authorization', `Bearer ${access}`);
    expect(insights.status).toBe(200);
    expect(insights.body.summary.critical).toBe(1);

    const session = await request(app)
      .post(`/api/v1/courses/${courseId}/attendance/sessions`)
      .set('Authorization', `Bearer ${access}`)
      .send({ sessionDate: '2026-09-01', status: 'present' });
    expect(session.status).toBe(201);
    expect(session.body.record.classesHeld).toBe(1);
  });
});
