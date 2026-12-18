import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { MemoryAcademicStore } from './academic/memoryStore.js';
import { resetAcademicStoreForTests } from './academic/service.js';
import { MemoryAuthStore } from './auth/memoryStore.js';
import { resetAuthStoreForTests } from './auth/service.js';
import { MemoryEmailProvider, resetEmailProviderForTests } from './email/index.js';
import { resetRateLimitsForTests } from './middleware/rateLimit.js';

describe('GPA & assessments', () => {
  let app: Express;
  let access: string;
  let semesterId: string;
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
      email: `gpa-${Date.now()}@example.com`,
      password: 'password1234',
    });
    access = reg.body.accessToken as string;

    const sem = await request(app)
      .post('/api/v1/semesters')
      .set('Authorization', `Bearer ${access}`)
      .send({ name: 'Fall', startDate: '2026-08-01', endDate: '2026-12-15' });
    semesterId = sem.body.semester.id;

    const course = await request(app)
      .post('/api/v1/courses')
      .set('Authorization', `Bearer ${access}`)
      .send({ semesterId, code: 'CS101', name: 'CS', credits: 3 });
    courseId = course.body.course.id;
  });

  it('creates assessments and computes semester GPA / simulate', async () => {
    const created = await request(app)
      .post(`/api/v1/courses/${courseId}/assessments`)
      .set('Authorization', `Bearer ${access}`)
      .send({
        title: 'Final',
        type: 'final',
        weightPct: 100,
        maxScore: 100,
        gradeLabel: 'A',
        gradePoints: 4,
      });
    expect(created.status).toBe(201);

    const gpa = await request(app)
      .get(`/api/v1/gpa/semester/${semesterId}`)
      .set('Authorization', `Bearer ${access}`);
    expect(gpa.status).toBe(200);
    expect(gpa.body.gpa).toBe(4);

    const cgpa = await request(app)
      .get('/api/v1/gpa/cumulative')
      .set('Authorization', `Bearer ${access}`);
    expect(cgpa.status).toBe(200);
    expect(cgpa.body.cgpa).toBe(4);

    const course2 = await request(app)
      .post('/api/v1/courses')
      .set('Authorization', `Bearer ${access}`)
      .send({ semesterId, code: 'MATH', name: 'Math', credits: 3 });

    const sim = await request(app)
      .post('/api/v1/gpa/simulate')
      .set('Authorization', `Bearer ${access}`)
      .send({
        semesterId,
        overrides: [{ courseId: course2.body.course.id, gradePoints: 2, gradeLabel: 'C' }],
      });
    expect(sim.status).toBe(200);
    expect(sim.body.projected.semesterGpa.gpa).toBe(3);
    expect(sim.body.delta.semesterGpa).toBe(-1);
  });

  it('rejects score > maxScore and cross-user assessment access', async () => {
    const bad = await request(app)
      .post(`/api/v1/courses/${courseId}/assessments`)
      .set('Authorization', `Bearer ${access}`)
      .send({
        title: 'Quiz',
        type: 'quiz',
        weightPct: 10,
        maxScore: 10,
        score: 11,
      });
    expect(bad.status).toBe(400);

    const other = await request(app).post('/api/v1/auth/register').send({
      email: `other-gpa-${Date.now()}@example.com`,
      password: 'password1234',
    });
    const cross = await request(app)
      .get(`/api/v1/courses/${courseId}/assessments`)
      .set('Authorization', `Bearer ${other.body.accessToken}`);
    expect(cross.status).toBe(404);
  });
});
