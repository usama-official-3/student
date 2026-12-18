import { Router } from 'express';
import { z } from 'zod';
import { exportAccountData } from '../academic/exportService.js';
import { deleteAccount } from '../auth/service.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';
import { requireEmailVerified } from '../middleware/requireEmailVerified.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { clearAuthCookies } from '../auth/cookies.js';

export const meRouter = Router();

const deleteAccountSchema = z.object({
  confirm: z.literal('DELETE'),
});

meRouter.get(
  '/export',
  requireAuth,
  requireEmailVerified,
  rateLimit({
    windowMs: 60 * 60_000,
    max: 5,
    key: (req) => (req as AuthedRequest).auth?.sub ?? req.ip ?? 'x',
  }),
  async (req: AuthedRequest, res, next) => {
    try {
      const payload = await exportAccountData(req.auth!.sub);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="studentos-export-${payload.exportedAt.slice(0, 10)}.json"`,
      );
      res.json(payload);
    } catch (error) {
      next(error);
    }
  },
);

meRouter.delete(
  '/',
  requireAuth,
  requireEmailVerified,
  rateLimit({
    windowMs: 60 * 60_000,
    max: 5,
    key: (req) => (req as AuthedRequest).auth?.sub ?? req.ip ?? 'x',
  }),
  async (req: AuthedRequest, res, next) => {
    try {
      const body = deleteAccountSchema.parse(req.body ?? {});
      const result = await deleteAccount(req.auth!.sub, body.confirm);
      clearAuthCookies(res);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },
);
