import { Router } from 'express';
import {
  createNoteForUser,
  deleteNoteForUser,
  getNoteForUser,
  listNotesForUser,
  updateNoteForUser,
} from '../academic/notesService.js';
import { generateQuizFromNote } from '../academic/quizService.js';
import { createNoteSchema, generateQuizSchema, updateNoteSchema } from '../academic/schemas.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';
import { requireEmailVerified } from '../middleware/requireEmailVerified.js';
import { rateLimit } from '../middleware/rateLimit.js';

export const notesRouter = Router();

notesRouter.get('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : undefined;
    const notes = await listNotesForUser(req.auth!.sub, courseId);
    res.json({ notes });
  } catch (error) {
    next(error);
  }
});

notesRouter.post('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = createNoteSchema.parse(req.body);
    const note = await createNoteForUser(req.auth!.sub, body);
    res.status(201).json({ note });
  } catch (error) {
    next(error);
  }
});

notesRouter.get('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const note = await getNoteForUser(req.auth!.sub, String(req.params.id));
    res.json({ note });
  } catch (error) {
    next(error);
  }
});

notesRouter.patch('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = updateNoteSchema.parse(req.body);
    const note = await updateNoteForUser(req.auth!.sub, String(req.params.id), body);
    res.json({ note });
  } catch (error) {
    next(error);
  }
});

notesRouter.delete('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    await deleteNoteForUser(req.auth!.sub, String(req.params.id));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

notesRouter.post(
  '/:id/generate-quiz',
  requireAuth,
  requireEmailVerified,
  rateLimit({
    windowMs: 60 * 60_000,
    max: 20,
    key: (req) => (req as AuthedRequest).auth?.sub ?? req.ip ?? 'x',
  }),
  async (req: AuthedRequest, res, next) => {
    try {
      const body = generateQuizSchema.parse(req.body ?? {});
      const result = await generateQuizFromNote(req.auth!.sub, String(req.params.id), body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  },
);
