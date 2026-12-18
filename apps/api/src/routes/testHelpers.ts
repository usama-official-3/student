import { Router } from 'express';
import { z } from 'zod';
import { getAuthStore } from '../auth/service.js';
import { toPublicUser } from '../auth/types.js';
import { getMemoryEmailProvider } from '../email/index.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';

/** Enabled only when ALLOW_TEST_HELPERS=1 (E2E / local automation). Never enable in production. */
export const testHelpersRouter = Router();

function helpersEnabled(res: import('express').Response): boolean {
  if (process.env.ALLOW_TEST_HELPERS !== '1') {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
    return false;
  }
  return true;
}

testHelpersRouter.get('/last-verify-token', (_req, res) => {
  if (!helpersEnabled(res)) return;

  const mem = getMemoryEmailProvider();
  if (!mem) {
    res.status(503).json({
      error: {
        code: 'UNAVAILABLE',
        message: 'Memory email provider required for test helpers',
      },
    });
    return;
  }

  const last = [...mem.messages].reverse().find((m) => /verify/i.test(m.subject) || /token=/.test(m.text));
  if (!last) {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'No verification email captured' },
    });
    return;
  }

  const match = /token=([^&\s"]+)/.exec(last.text);
  if (!match?.[1]) {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Token not found in email body' },
    });
    return;
  }

  res.json({ token: decodeURIComponent(match[1]) });
});

/** Instantly mark the signed-in user verified (local/dev only). */
testHelpersRouter.post('/force-verify-me', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    if (!helpersEnabled(res)) return;
    const store = getAuthStore();
    const user = await store.markEmailVerified(req.auth!.sub);
    res.json({ user: toPublicUser(user) });
  } catch (error) {
    next(error);
  }
});

/** Instantly verify by email (local/dev only). */
testHelpersRouter.post('/force-verify', async (req, res, next) => {
  try {
    if (!helpersEnabled(res)) return;
    const body = z.object({ email: z.string().email() }).parse(req.body);
    const store = getAuthStore();
    const existing = await store.findUserByEmail(body.email);
    if (!existing) {
      res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'User not found' },
      });
      return;
    }
    const user = await store.markEmailVerified(existing.id);
    res.json({ user: toPublicUser(user) });
  } catch (error) {
    next(error);
  }
});
