import { Router } from 'express';
import {
  createAssessment,
  deleteAssessment,
  listAssessments,
  updateAssessment,
} from '../academic/service.js';
import { createAssessmentSchema, updateAssessmentSchema } from '../academic/schemas.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';

export const courseAssessmentsRouter = Router({ mergeParams: true });
export const assessmentsRouter = Router();

courseAssessmentsRouter.get('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const courseId = String(req.params.courseId);
    const assessments = await listAssessments(req.auth!.sub, courseId);
    res.json({ assessments });
  } catch (error) {
    next(error);
  }
});

courseAssessmentsRouter.post('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const courseId = String(req.params.courseId);
    const body = createAssessmentSchema.parse(req.body);
    const assessment = await createAssessment(req.auth!.sub, courseId, body);
    res.status(201).json({ assessment });
  } catch (error) {
    next(error);
  }
});

assessmentsRouter.patch('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = updateAssessmentSchema.parse(req.body);
    const assessment = await updateAssessment(req.auth!.sub, String(req.params.id), body);
    res.json({ assessment });
  } catch (error) {
    next(error);
  }
});

assessmentsRouter.delete('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    await deleteAssessment(req.auth!.sub, String(req.params.id));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});
