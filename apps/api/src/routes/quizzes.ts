import { Router } from 'express';
import {
  getAttemptForUser,
  getQuizForUser,
  listAttemptsForUser,
  listQuizzesForUser,
  listTopicsForUser,
  startQuizAttempt,
  submitQuizAttempt,
} from '../academic/quizService.js';
import { submitAttemptSchema } from '../academic/schemas.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';

export const quizzesRouter = Router();
export const topicsRouter = Router();

quizzesRouter.get('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const lectureNoteId =
      typeof req.query.lectureNoteId === 'string' ? req.query.lectureNoteId : undefined;
    const quizzes = await listQuizzesForUser(req.auth!.sub, lectureNoteId);
    res.json({ quizzes });
  } catch (error) {
    next(error);
  }
});

quizzesRouter.get('/attempts', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const attempts = await listAttemptsForUser(req.auth!.sub);
    res.json({ attempts });
  } catch (error) {
    next(error);
  }
});

quizzesRouter.get('/attempts/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const result = await getAttemptForUser(req.auth!.sub, String(req.params.id));
    res.json(result);
  } catch (error) {
    next(error);
  }
});

quizzesRouter.post('/attempts/:id/submit', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = submitAttemptSchema.parse(req.body);
    const result = await submitQuizAttempt(req.auth!.sub, String(req.params.id), body.answers);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

quizzesRouter.get('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const result = await getQuizForUser(req.auth!.sub, String(req.params.id));
    res.json(result);
  } catch (error) {
    next(error);
  }
});

quizzesRouter.post('/:id/attempts', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const result = await startQuizAttempt(req.auth!.sub, String(req.params.id));
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

topicsRouter.get('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const topics = await listTopicsForUser(req.auth!.sub);
    res.json({ topics });
  } catch (error) {
    next(error);
  }
});
