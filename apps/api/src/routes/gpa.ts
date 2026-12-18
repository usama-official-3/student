import { Router } from 'express';
import { getCumulativeGpa, getSemesterGpa, runGpaSimulation } from '../academic/gpaService.js';
import { getGradeSettings, updateGradeSettings } from '../academic/service.js';
import { simulateGpaSchema, updateGradeSettingsSchema } from '../academic/schemas.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';
import { parseGpaPolicy, parseGradeScale } from '@studentos/shared';

export const gpaRouter = Router();

gpaRouter.get('/gpa/semester/:semesterId', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const result = await getSemesterGpa(req.auth!.sub, String(req.params.semesterId));
    res.json(result);
  } catch (error) {
    next(error);
  }
});

gpaRouter.get('/gpa/cumulative', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const result = await getCumulativeGpa(req.auth!.sub);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

gpaRouter.post('/gpa/simulate', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = simulateGpaSchema.parse(req.body);
    const result = await runGpaSimulation(req.auth!.sub, body);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

gpaRouter.get('/me/grade-settings', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const raw = await getGradeSettings(req.auth!.sub);
    res.json({
      gradeScale: parseGradeScale(raw.gradeScaleJson),
      gpaPolicy: parseGpaPolicy(raw.gpaPolicyJson),
    });
  } catch (error) {
    next(error);
  }
});

gpaRouter.patch('/me/grade-settings', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = updateGradeSettingsSchema.parse(req.body);
    const saved = await updateGradeSettings(req.auth!.sub, {
      gradeScaleJson: body.gradeScale,
      gpaPolicyJson: body.gpaPolicy,
    });
    res.json({
      gradeScale: parseGradeScale(saved.gradeScaleJson),
      gpaPolicy: parseGpaPolicy(saved.gpaPolicyJson),
    });
  } catch (error) {
    next(error);
  }
});
