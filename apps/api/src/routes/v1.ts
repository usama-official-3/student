import { Router } from 'express';
import { healthResponseSchema } from '@studentos/shared';
import { checkDatabase } from '../db.js';
import { authRouter } from './auth.js';
import { assessmentsRouter } from './assessments.js';
import { attendanceRouter } from './attendance.js';
import { assignmentsRouter, calendarRouter, examinationsRouter } from './calendar.js';
import { coursesRouter } from './courses.js';
import { dashboardRouter } from './dashboard.js';
import { gpaRouter } from './gpa.js';
import { meRouter } from './me.js';
import { boardsRouter } from './boards.js';
import { notesRouter } from './notes.js';
import { notificationsRouter } from './notifications.js';
import { plannerRouter } from './planner.js';
import { recommendationsRouter } from './recommendations.js';
import { protectedStubRouter } from './protectedStub.js';
import { quizzesRouter, topicsRouter } from './quizzes.js';
import { semestersRouter } from './semesters.js';
import { studyChatRouter } from './studyChat.js';
import { testHelpersRouter } from './testHelpers.js';
import { themeRouter } from './theme.js';

export const v1Router = Router();

v1Router.get('/health', (_req, res) => {
  const payload = healthResponseSchema.parse({
    status: 'ok',
    service: 'studentos-api',
    timestamp: new Date().toISOString(),
  });
  res.status(200).json(payload);
});

v1Router.get('/ready', async (_req, res) => {
  const db = await checkDatabase();
  const ready = db.ok;
  res.status(ready ? 200 : 503).json({
    status: ready ? 'ready' : 'not_ready',
    checks: {
      database: db,
    },
    timestamp: new Date().toISOString(),
  });
});

v1Router.use('/auth', authRouter);
v1Router.use('/me', meRouter);
v1Router.use('/test', testHelpersRouter);
v1Router.use(themeRouter);
v1Router.use(gpaRouter);
v1Router.use('/attendance', attendanceRouter);
v1Router.use('/assignments', assignmentsRouter);
v1Router.use('/examinations', examinationsRouter);
v1Router.use('/calendar', calendarRouter);
v1Router.use('/dashboard', dashboardRouter);
v1Router.use('/notes', notesRouter);
v1Router.use('/notifications', notificationsRouter);
v1Router.use('/boards', boardsRouter);
v1Router.use('/quizzes', quizzesRouter);
v1Router.use('/topics', topicsRouter);
v1Router.use('/planner', plannerRouter);
v1Router.use('/recommendations', recommendationsRouter);
v1Router.use('/study-chat', studyChatRouter);
v1Router.use('/semesters', semestersRouter);
v1Router.use('/courses', coursesRouter);
v1Router.use('/assessments', assessmentsRouter);
v1Router.use(protectedStubRouter);
