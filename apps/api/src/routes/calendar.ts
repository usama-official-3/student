import { Router } from 'express';
import {
  createAssignmentForUser,
  createExaminationForUser,
  deleteAssignmentForUser,
  deleteExaminationForUser,
  getAssignmentForUser,
  getCalendarFeed,
  getExaminationForUser,
  getTimezone,
  listAssignmentsForUser,
  listExaminationsForUser,
  updateAssignmentForUser,
  updateExaminationForUser,
  updateTimezone,
} from '../academic/calendarService.js';
import {
  createAssignmentSchema,
  createExaminationSchema,
  updateAssignmentSchema,
  updateExaminationSchema,
  updateTimezoneSchema,
} from '../academic/schemas.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';
import type { AssignmentStatus } from '../academic/types.js';

export const assignmentsRouter = Router();
export const examinationsRouter = Router();
export const calendarRouter = Router();

assignmentsRouter.get('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const status =
      typeof req.query.status === 'string' ? (req.query.status as AssignmentStatus) : undefined;
    const dueBefore = typeof req.query.dueBefore === 'string' ? req.query.dueBefore : undefined;
    const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : undefined;
    const assignments = await listAssignmentsForUser(req.auth!.sub, {
      status,
      dueBefore,
      courseId,
    });
    res.json({ assignments });
  } catch (error) {
    next(error);
  }
});

assignmentsRouter.post('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = createAssignmentSchema.parse(req.body);
    const assignment = await createAssignmentForUser(req.auth!.sub, body);
    res.status(201).json({ assignment });
  } catch (error) {
    next(error);
  }
});

assignmentsRouter.get('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const assignment = await getAssignmentForUser(req.auth!.sub, String(req.params.id));
    res.json({ assignment });
  } catch (error) {
    next(error);
  }
});

assignmentsRouter.patch('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = updateAssignmentSchema.parse(req.body);
    const assignment = await updateAssignmentForUser(req.auth!.sub, String(req.params.id), body);
    res.json({ assignment });
  } catch (error) {
    next(error);
  }
});

assignmentsRouter.delete('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    await deleteAssignmentForUser(req.auth!.sub, String(req.params.id));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

examinationsRouter.get('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const from = typeof req.query.from === 'string' ? req.query.from : undefined;
    const to = typeof req.query.to === 'string' ? req.query.to : undefined;
    const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : undefined;
    const examinations = await listExaminationsForUser(req.auth!.sub, { from, to, courseId });
    res.json({ examinations });
  } catch (error) {
    next(error);
  }
});

examinationsRouter.post('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = createExaminationSchema.parse(req.body);
    const examination = await createExaminationForUser(req.auth!.sub, body);
    res.status(201).json({ examination });
  } catch (error) {
    next(error);
  }
});

examinationsRouter.get('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const examination = await getExaminationForUser(req.auth!.sub, String(req.params.id));
    res.json({ examination });
  } catch (error) {
    next(error);
  }
});

examinationsRouter.patch('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = updateExaminationSchema.parse(req.body);
    const examination = await updateExaminationForUser(req.auth!.sub, String(req.params.id), body);
    res.json({ examination });
  } catch (error) {
    next(error);
  }
});

examinationsRouter.delete('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    await deleteExaminationForUser(req.auth!.sub, String(req.params.id));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

calendarRouter.get('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const from = typeof req.query.from === 'string' ? req.query.from : undefined;
    const to = typeof req.query.to === 'string' ? req.query.to : undefined;
    if (!from || !to) {
      res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'from and to query params are required (ISO)' },
      });
      return;
    }
    const feed = await getCalendarFeed(req.auth!.sub, { from, to });
    res.json(feed);
  } catch (error) {
    next(error);
  }
});

calendarRouter.get('/timezone', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    res.json(await getTimezone(req.auth!.sub));
  } catch (error) {
    next(error);
  }
});

calendarRouter.patch('/timezone', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = updateTimezoneSchema.parse(req.body);
    res.json(await updateTimezone(req.auth!.sub, body.timezone));
  } catch (error) {
    next(error);
  }
});
