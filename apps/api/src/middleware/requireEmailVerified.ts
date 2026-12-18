import type { NextFunction, Response } from 'express';
import type { AuthedRequest } from './requireAuth.js';

/** Gates sensitive actions (AI, account delete/export, email change) — D6. */
export function requireEmailVerified(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.auth) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } });
    return;
  }
  if (!req.auth.emailVerified) {
    res.status(403).json({
      error: {
        code: 'EMAIL_UNVERIFIED',
        message: 'Verify your email to perform this action',
      },
    });
    return;
  }
  next();
}
