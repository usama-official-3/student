import { Router } from 'express';
import { z } from 'zod';
import { getAiProvider, AiError } from '../ai/index.js';
import { answerWeatherQuestion } from '../ai/weather.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';
import { requireEmailVerified } from '../middleware/requireEmailVerified.js';
import { rateLimit } from '../middleware/rateLimit.js';

export const studyChatRouter = Router();

const messageSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(4000),
      }),
    )
    .max(12)
    .optional()
    .default([]),
});

studyChatRouter.post(
  '/',
  requireAuth,
  requireEmailVerified,
  rateLimit({
    windowMs: 60 * 60_000,
    max: 40,
    key: (req) => (req as AuthedRequest).auth?.sub ?? req.ip ?? 'x',
  }),
  async (req: AuthedRequest, res, next) => {
    try {
      const body = messageSchema.parse(req.body);

      const weatherReply = await answerWeatherQuestion(body.message, req.ip);
      if (weatherReply) {
        res.status(200).json({
          provider: 'open-meteo',
          model: 'forecast',
          reply: weatherReply,
        });
        return;
      }

      const provider = getAiProvider();
      if (!provider.studyChat) {
        throw new AiError('Study chat is not available', 'AI_UNAVAILABLE', 503);
      }
      const result = await provider.studyChat({
        message: body.message,
        history: body.history,
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
);
