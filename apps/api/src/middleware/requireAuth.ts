import type { NextFunction, Request, Response } from 'express';
import { verifyAccessToken, type AccessClaims } from '../lib/jwt.js';

export type AuthedRequest = Request & { auth?: AccessClaims };

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.header('authorization');
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing access token' } });
    return;
  }
  try {
    req.auth = await verifyAccessToken(header.slice('Bearer '.length));
    next();
  } catch {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid access token' } });
  }
}
