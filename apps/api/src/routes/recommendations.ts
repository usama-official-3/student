import { Router } from 'express';
import {
  generateRecommendationsForUser,
  getLatestRecommendations,
} from '../academic/recommendationService.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';
import { requireEmailVerified } from '../middleware/requireEmailVerified.js';
import { rateLimit } from '../middleware/rateLimit.js';

export const recommendationsRouter = Router();

recommendationsRouter.get('/latest', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const result = await getLatestRecommendations(req.auth!.sub);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

recommendationsRouter.post(
  '/generate',
  requireAuth,
  requireEmailVerified,
  rateLimit({
    windowMs: 60 * 60_000,
    max: 20,
    key: (req) => (req as AuthedRequest).auth?.sub ?? req.ip ?? 'x',
  }),
  async (req: AuthedRequest, res, next) => {
    try {
      const result = await generateRecommendationsForUser(req.auth!.sub);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  },
);
