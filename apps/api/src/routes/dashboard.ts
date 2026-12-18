import { Router } from 'express';
import {
  getDashboard,
  getDashboardPrefsForUser,
  updateDashboardPrefsForUser,
} from '../academic/dashboardService.js';
import { updateDashboardPrefsSchema } from '../academic/schemas.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';

export const dashboardRouter = Router();

dashboardRouter.get('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const dashboard = await getDashboard(req.auth!.sub);
    res.json({ dashboard });
  } catch (error) {
    next(error);
  }
});

dashboardRouter.get('/prefs', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const result = await getDashboardPrefsForUser(req.auth!.sub);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

dashboardRouter.patch('/prefs', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = updateDashboardPrefsSchema.parse(req.body);
    const result = await updateDashboardPrefsForUser(req.auth!.sub, body);
    res.json(result);
  } catch (error) {
    next(error);
  }
});
