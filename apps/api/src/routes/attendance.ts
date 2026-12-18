import { Router } from 'express';
import {
  addCourseSession,
  getAttendanceInsights,
  getCourseAttendance,
  getThreshold,
  listCourseSessions,
  putCourseAttendance,
  updateThreshold,
} from '../academic/attendanceService.js';
import {
  createAttendanceSessionSchema,
  updateAttendanceThresholdSchema,
  upsertAttendanceSchema,
} from '../academic/schemas.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';

export const courseAttendanceRouter = Router({ mergeParams: true });
export const attendanceRouter = Router();

courseAttendanceRouter.get('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const data = await getCourseAttendance(req.auth!.sub, String(req.params.courseId));
    res.json(data);
  } catch (error) {
    next(error);
  }
});

courseAttendanceRouter.put('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = upsertAttendanceSchema.parse(req.body);
    const data = await putCourseAttendance(req.auth!.sub, String(req.params.courseId), body);
    res.json(data);
  } catch (error) {
    next(error);
  }
});

courseAttendanceRouter.get('/sessions', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const sessions = await listCourseSessions(req.auth!.sub, String(req.params.courseId));
    res.json({ sessions });
  } catch (error) {
    next(error);
  }
});

courseAttendanceRouter.post('/sessions', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = createAttendanceSessionSchema.parse(req.body);
    const data = await addCourseSession(req.auth!.sub, String(req.params.courseId), body);
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
});

attendanceRouter.get('/insights', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const data = await getAttendanceInsights(req.auth!.sub);
    res.json(data);
  } catch (error) {
    next(error);
  }
});

attendanceRouter.get('/threshold', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    res.json(await getThreshold(req.auth!.sub));
  } catch (error) {
    next(error);
  }
});

attendanceRouter.patch('/threshold', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = updateAttendanceThresholdSchema.parse(req.body);
    res.json(await updateThreshold(req.auth!.sub, body.thresholdPct));
  } catch (error) {
    next(error);
  }
});
