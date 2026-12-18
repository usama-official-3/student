import { Router } from 'express';
import {
  addManualSession,
  generatePlanForUser,
  getCurrentPlan,
  updateSessionForUser,
} from '../academic/plannerService.js';
import {
  createManualSessionSchema,
  generatePlanSchema,
  updateSessionSchema,
} from '../academic/schemas.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';

export const plannerRouter = Router();

plannerRouter.get('/current', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const result = await getCurrentPlan(req.auth!.sub);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

plannerRouter.post('/generate', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = generatePlanSchema.parse(req.body);
    const result = await generatePlanForUser(req.auth!.sub, body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

plannerRouter.post('/sessions', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = createManualSessionSchema.parse(req.body);
    const result = await addManualSession(req.auth!.sub, body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

plannerRouter.patch('/sessions/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = updateSessionSchema.parse(req.body);
    const result = await updateSessionForUser(req.auth!.sub, String(req.params.id), body);
    res.json(result);
  } catch (error) {
    next(error);
  }
});
