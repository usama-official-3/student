import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { MemoryAcademicStore } from './academic/memoryStore.js';
import { resetAcademicStoreForTests } from './academic/service.js';
import { MemoryAuthStore } from './auth/memoryStore.js';
import { resetAuthStoreForTests } from './auth/service.js';
import { MemoryEmailProvider, resetEmailProviderForTests } from './email/index.js';
import { resetRateLimitsForTests } from './middleware/rateLimit.js';

describe('Semesters & courses', () => {
  let app: Express;
  let otherAccess: string;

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

    const other = await request(app).post('/api/v1/auth/register').send({
      email: `other-${Date.now()}@example.com`,
      password: 'password1234',
    });
    otherAccess = other.body.accessToken as string;
  });

  async function register(email = `student-${Date.now()}@example.com`): Promise<string> {
    const res = await request(app).post('/api/v1/auth/register').send({
      email,
      password: 'password1234',
    });
    expect(res.status).toBe(201);
    return res.body.accessToken as string;
  }

  it('CRUD semesters, activate one, validate dates, ownership 404', async () => {
    const access = await register();

    const bad = await request(app)
      .post('/api/v1/semesters')
      .set('Authorization', `Bearer ${access}`)
      .send({ name: 'Fall', startDate: '2026-12-01', endDate: '2026-01-01' });
    expect(bad.status).toBe(400);

    const created = await request(app)
      .post('/api/v1/semesters')
      .set('Authorization', `Bearer ${access}`)
      .send({ name: 'Fall 2026', startDate: '2026-08-01', endDate: '2026-12-15' });
    expect(created.status).toBe(201);
    expect(created.body.semester.isActive).toBe(true);
    const semesterId = created.body.semester.id as string;

    const second = await request(app)
      .post('/api/v1/semesters')
      .set('Authorization', `Bearer ${access}`)
      .send({
        name: 'Spring 2027',
        startDate: '2027-01-10',
        endDate: '2027-05-20',
        activate: true,
      });
    expect(second.status).toBe(201);
    expect(second.body.semester.isActive).toBe(true);

    const list = await request(app)
      .get('/api/v1/semesters')
      .set('Authorization', `Bearer ${access}`);
    expect(list.status).toBe(200);
    expect(list.body.semesters).toHaveLength(2);
    const fall = list.body.semesters.find((s: { id: string }) => s.id === semesterId);
    expect(fall.isActive).toBe(false);

    const activate = await request(app)
      .post(`/api/v1/semesters/${semesterId}/activate`)
      .set('Authorization', `Bearer ${access}`);
    expect(activate.status).toBe(200);
    expect(activate.body.semester.isActive).toBe(true);

    const cross = await request(app)
      .get(`/api/v1/semesters/${semesterId}`)
      .set('Authorization', `Bearer ${otherAccess}`);
    expect(cross.status).toBe(404);
  });

  it('CRUD courses with semester filter and safe semester delete', async () => {
    const access = await register(`courses-${Date.now()}@example.com`);

    const semester = await request(app)
      .post('/api/v1/semesters')
      .set('Authorization', `Bearer ${access}`)
      .send({ name: 'Fall 2026', startDate: '2026-08-01', endDate: '2026-12-15' });
    const semesterId = semester.body.semester.id as string;

    const course = await request(app)
      .post('/api/v1/courses')
      .set('Authorization', `Bearer ${access}`)
      .send({
        semesterId,
        code: 'cs101',
        name: 'Intro CS',
        credits: 3,
        color: '#0f766e',
      });
    expect(course.status).toBe(201);
    expect(course.body.course.code).toBe('CS101');
    const courseId = course.body.course.id as string;

    const filtered = await request(app)
      .get(`/api/v1/courses?semesterId=${semesterId}`)
      .set('Authorization', `Bearer ${access}`);
    expect(filtered.body.courses).toHaveLength(1);

    const blocked = await request(app)
      .delete(`/api/v1/semesters/${semesterId}`)
      .set('Authorization', `Bearer ${access}`)
      .send({});
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe('CONFIRM_REQUIRED');

    const forced = await request(app)
      .delete(`/api/v1/semesters/${semesterId}`)
      .set('Authorization', `Bearer ${access}`)
      .send({ force: true });
    expect(forced.status).toBe(200);
    expect(forced.body.archived).toBe(true);

    const archivedCourse = await request(app)
      .get(`/api/v1/courses/${courseId}`)
      .set('Authorization', `Bearer ${access}`);
    expect(archivedCourse.body.course.status).toBe('archived');

    const patch = await request(app)
      .patch(`/api/v1/courses/${courseId}`)
      .set('Authorization', `Bearer ${access}`)
      .send({ name: 'Intro to CS', status: 'dropped' });
    expect(patch.status).toBe(200);
    expect(patch.body.course.name).toBe('Intro to CS');

    const del = await request(app)
      .delete(`/api/v1/courses/${courseId}`)
      .set('Authorization', `Bearer ${access}`);
    expect(del.status).toBe(204);

    const missing = await request(app)
      .get(`/api/v1/courses/${courseId}`)
      .set('Authorization', `Bearer ${otherAccess}`);
    expect(missing.status).toBe(404);
  });
});
