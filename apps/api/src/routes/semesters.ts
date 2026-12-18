import { Router } from 'express';
import {
  activateSemester,
  createSemester,
  deleteSemester,
  getSemesterForUser,
  listSemesters,
  updateSemester,
} from '../academic/service.js';
import { createSemesterSchema, deleteSemesterSchema, updateSemesterSchema } from '../academic/schemas.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';

export const semestersRouter = Router();

semestersRouter.get('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const semesters = await listSemesters(req.auth!.sub);
    res.json({ semesters });
  } catch (error) {
    next(error);
  }
});

semestersRouter.post('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = createSemesterSchema.parse(req.body);
    const semester = await createSemester(req.auth!.sub, body);
    res.status(201).json({ semester });
  } catch (error) {
    next(error);
  }
});

semestersRouter.get('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const semester = await getSemesterForUser(req.auth!.sub, String(req.params.id));
    res.json({ semester });
  } catch (error) {
    next(error);
  }
});

semestersRouter.patch('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = updateSemesterSchema.parse(req.body);
    const semester = await updateSemester(req.auth!.sub, String(req.params.id), body);
    res.json({ semester });
  } catch (error) {
    next(error);
  }
});

semestersRouter.post('/:id/activate', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const semester = await activateSemester(req.auth!.sub, String(req.params.id));
    res.json({ semester });
  } catch (error) {
    next(error);
  }
});

semestersRouter.delete('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = deleteSemesterSchema.parse(req.body ?? {});
    const result = await deleteSemester(req.auth!.sub, String(req.params.id), body);
    res.json(result);
  } catch (error) {
    next(error);
  }
});
