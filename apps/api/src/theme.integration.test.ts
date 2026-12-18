import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { MemoryEmailProvider, resetEmailProviderForTests } from './email/index.js';
import { MemoryAuthStore } from './auth/memoryStore.js';
import { resetAuthStoreForTests } from './auth/service.js';
import { resetRateLimitsForTests } from './middleware/rateLimit.js';

describe('Theme persistence', () => {
  let app: Express;

  beforeEach(async () => {
    process.env.NODE_ENV = 'test';
    process.env.AUTH_STORE = 'memory';
    process.env.EMAIL_PROVIDER = 'memory';
    process.env.JWT_ACCESS_SECRET = 'test-access-secret-at-least-32-chars!!';
    process.env.CORS_ORIGIN = 'http://localhost:5173';
    process.env.APP_PUBLIC_URL = 'http://localhost:5173';

    resetAuthStoreForTests(new MemoryAuthStore());
    resetEmailProviderForTests(new MemoryEmailProvider());
    resetRateLimitsForTests();

    const mod = await import('./app.js');
    app = mod.createApp();
  });

  async function register(): Promise<string> {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: `theme-${Date.now()}@example.com`,
      password: 'password1234',
    });
    expect(res.status).toBe(201);
    return res.body.accessToken as string;
  }

  it('GET returns defaults then PATCH persists palette and custom tokens', async () => {
    const access = await register();

    const initial = await request(app)
      .get('/api/v1/me/theme')
      .set('Authorization', `Bearer ${access}`);
    expect(initial.status).toBe(200);
    expect(initial.body.theme.paletteId).toBe('clarity-teal');
    expect(initial.body.theme.mode).toBe('system');

    const patch = await request(app)
      .patch('/api/v1/me/theme')
      .set('Authorization', `Bearer ${access}`)
      .send({
        mode: 'dark',
        paletteId: 'ocean-blue',
        custom: { primary: '#1d4ed8' },
      });
    expect(patch.status).toBe(200);
    expect(patch.body.theme.mode).toBe('dark');
    expect(patch.body.theme.paletteId).toBe('ocean-blue');
    expect(patch.body.theme.custom.primary).toBe('#1d4ed8');

    const again = await request(app)
      .get('/api/v1/me/theme')
      .set('Authorization', `Bearer ${access}`);
    expect(again.body.theme.paletteId).toBe('ocean-blue');
    expect(again.body.theme.custom.primary).toBe('#1d4ed8');
  });

  it('rejects mid-gray primary that fails button contrast', async () => {
    const access = await register();
    const patch = await request(app)
      .patch('/api/v1/me/theme')
      .set('Authorization', `Bearer ${access}`)
      .send({
        mode: 'light',
        paletteId: 'clarity-teal',
        custom: { primary: '#777777' },
      });
    expect(patch.status).toBe(400);
    expect(patch.body.error.code).toBe('CONTRAST_FAILED');
  });
});
