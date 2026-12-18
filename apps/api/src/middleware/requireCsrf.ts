import type { NextFunction, Request, Response } from 'express';
import { CSRF_COOKIE } from '../auth/cookies.js';

/** Double-submit CSRF for cookie-authenticated mutating auth routes. */
export function requireCsrf(req: Request, res: Response, next: NextFunction) {
  const cookieToken = req.cookies?.[CSRF_COOKIE] as string | undefined;
  const headerToken = req.header('x-csrf-token') ?? undefined;
  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    res.status(403).json({
      error: { code: 'CSRF_REJECTED', message: 'Invalid CSRF token' },
    });
    return;
  }
  next();
}
