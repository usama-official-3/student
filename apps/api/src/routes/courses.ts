import { Router } from 'express';
import {
  createCourse,
  deleteCourse,
  getCourseForUser,
  listCourses,
  updateCourse,
} from '../academic/service.js';
import { createCourseSchema, updateCourseSchema } from '../academic/schemas.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';
import { courseAssessmentsRouter } from './assessments.js';
import { courseAttendanceRouter } from './attendance.js';

export const coursesRouter = Router();

coursesRouter.use('/:courseId/assessments', courseAssessmentsRouter);
coursesRouter.use('/:courseId/attendance', courseAttendanceRouter);

coursesRouter.get('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const semesterId =
      typeof req.query.semesterId === 'string' ? req.query.semesterId : undefined;
    const courses = await listCourses(req.auth!.sub, semesterId);
    res.json({ courses });
  } catch (error) {
    next(error);
  }
});

coursesRouter.post('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = createCourseSchema.parse(req.body);
    const course = await createCourse(req.auth!.sub, body);
    res.status(201).json({ course });
  } catch (error) {
    next(error);
  }
});

coursesRouter.get('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const course = await getCourseForUser(req.auth!.sub, String(req.params.id));
    res.json({ course });
  } catch (error) {
    next(error);
  }
});

coursesRouter.patch('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = updateCourseSchema.parse(req.body);
    const course = await updateCourse(req.auth!.sub, String(req.params.id), body);
    res.json({ course });
  } catch (error) {
    next(error);
  }
});

coursesRouter.delete('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    await deleteCourse(req.auth!.sub, String(req.params.id));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});
