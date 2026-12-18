import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { MemoryAcademicStore } from './academic/memoryStore.js';
import { resetAcademicStoreForTests } from './academic/service.js';
import { MemoryAuthStore } from './auth/memoryStore.js';
import { resetAuthStoreForTests } from './auth/service.js';
import { MemoryEmailProvider, resetEmailProviderForTests } from './email/index.js';
import { resetRateLimitsForTests } from './middleware/rateLimit.js';

describe('Dashboard & onboarding', () => {
  let app: Express;
  let access: string;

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
      email: `dash-${Date.now()}@example.com`,
      password: 'password1234',
    });
    access = reg.body.accessToken;
  });

  it('empty → create semester → dashboard updates; prefs patch', async () => {
    const empty = await request(app)
      .get('/api/v1/dashboard')
      .set('Authorization', `Bearer ${access}`);
    expect(empty.status).toBe(200);
    expect(empty.body.dashboard.onboarding.needsSemester).toBe(true);
    expect(empty.body.dashboard.onboarding.completed).toBe(false);
    expect(empty.body.dashboard.counts.semesters).toBe(0);
    expect(empty.body.dashboard.gpa.cumulative.cgpa).toBeNull();
    expect(empty.body.dashboard.comingSoon.studyPlan.available).toBe(true);
    expect(empty.body.dashboard.comingSoon.recommendations.available).toBe(true);

    const sem = await request(app)
      .post('/api/v1/semesters')
      .set('Authorization', `Bearer ${access}`)
      .send({ name: 'Fall 2026', startDate: '2026-08-01', endDate: '2026-12-15', activate: true });
    expect(sem.status).toBe(201);

    const afterSem = await request(app)
      .get('/api/v1/dashboard')
      .set('Authorization', `Bearer ${access}`);
    expect(afterSem.status).toBe(200);
    expect(afterSem.body.dashboard.onboarding.needsSemester).toBe(false);
    expect(afterSem.body.dashboard.onboarding.needsCourse).toBe(true);
    expect(afterSem.body.dashboard.counts.semesters).toBe(1);
    expect(afterSem.body.dashboard.activeSemester?.name).toBe('Fall 2026');

    const course = await request(app)
      .post('/api/v1/courses')
      .set('Authorization', `Bearer ${access}`)
      .send({
        semesterId: sem.body.semester.id,
        code: 'CS101',
        name: 'Intro',
        credits: 3,
      });
    expect(course.status).toBe(201);

    const afterCourse = await request(app)
      .get('/api/v1/dashboard')
      .set('Authorization', `Bearer ${access}`);
    expect(afterCourse.status).toBe(200);
    expect(afterCourse.body.dashboard.onboarding.completed).toBe(true);
    expect(afterCourse.body.dashboard.counts.activeCourses).toBe(1);

    const prefs = await request(app)
      .patch('/api/v1/dashboard/prefs')
      .set('Authorization', `Bearer ${access}`)
      .send({ showGpa: false, upcomingDays: 7 });
    expect(prefs.status).toBe(200);
    expect(prefs.body.prefs.showGpa).toBe(false);
    expect(prefs.body.prefs.upcomingDays).toBe(7);
    expect(prefs.body.prefs.showAttendance).toBe(true);

    const withPrefs = await request(app)
      .get('/api/v1/dashboard')
      .set('Authorization', `Bearer ${access}`);
    expect(withPrefs.body.dashboard.prefs.showGpa).toBe(false);
    expect(withPrefs.body.dashboard.prefs.upcomingDays).toBe(7);
  });
});
