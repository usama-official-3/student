import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { API_PREFIX } from '@studentos/shared';
import { uploadsRoot } from './boards/storage.js';
import { corsOrigins } from './config.js';
import { errorHandler } from './middleware/errors.js';
import { v1Router } from './routes/v1.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin: corsOrigins,
      credentials: true,
    }),
  );
  // 5mb allows board canvas snapshots; other routes stay small via schemas.
  app.use(express.json({ limit: '5mb' }));
  app.use(cookieParser());

  // Free local file storage for board images/PDFs (unguessable paths).
  app.use(
    '/uploads',
    express.static(uploadsRoot(), {
      fallthrough: true,
      maxAge: '7d',
      setHeaders(res) {
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      },
    }),
  );

  app.get('/', (_req, res) => {
    res.json({
      name: 'STUDENTOS API',
      docs: API_PREFIX,
    });
  });

  app.use(API_PREFIX, v1Router);

  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
      },
    });
  });

  app.use(errorHandler);

  return app;
}
