import { Router } from 'express';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';
import { requireEmailVerified } from '../middleware/requireEmailVerified.js';
import { assertOwner } from '../middleware/ownership.js';

/**
 * Phase 2 stubs:
 * - /core/ping — auth only (unverified OK) for academic-style access
 * - /sensitive/ping — requires verified email (AI/delete-style)
 * - /owned/:userId — ownership demo (404 if not self)
 */
export const protectedStubRouter = Router();

protectedStubRouter.get('/core/ping', requireAuth, (req: AuthedRequest, res) => {
  res.json({
    ok: true,
    userId: req.auth!.sub,
    emailVerified: req.auth!.emailVerified,
  });
});

protectedStubRouter.get(
  '/sensitive/ping',
  requireAuth,
  requireEmailVerified,
  (req: AuthedRequest, res) => {
    res.json({
      ok: true,
      userId: req.auth!.sub,
      gate: 'email_verified',
    });
  },
);

protectedStubRouter.get('/owned/:userId', requireAuth, (req: AuthedRequest, res) => {
  const userId = String(req.params.userId ?? '');
  if (!assertOwner(res, userId, req.auth!.sub)) {
    return;
  }
  res.json({ ok: true, ownerId: userId });
});
