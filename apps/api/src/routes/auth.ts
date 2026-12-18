import { Router } from 'express';
import { REFRESH_COOKIE, clearAuthCookies, setAuthCookies } from '../auth/cookies.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '../auth/schemas.js';
import {
  forgotPassword,
  getMe,
  loginUser,
  logoutSession,
  refreshSession,
  registerUser,
  resendVerification,
  resetPassword,
  verifyEmail,
} from '../auth/service.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';
import { requireCsrf } from '../middleware/requireCsrf.js';
import { rateLimit } from '../middleware/rateLimit.js';

export const authRouter = Router();

authRouter.post(
  '/register',
  rateLimit({ windowMs: 60 * 60_000, max: 10 }),
  async (req, res, next) => {
    try {
      const body = registerSchema.parse(req.body);
      const session = await registerUser({
        ...body,
        userAgent: req.header('user-agent') ?? undefined,
      });
      setAuthCookies(res, session.refreshToken, session.csrfToken);
      res.status(201).json({
        user: session.user,
        accessToken: session.accessToken,
        csrfToken: session.csrfToken,
      });
    } catch (error) {
      next(error);
    }
  },
);

authRouter.post(
  '/login',
  rateLimit({ windowMs: 15 * 60_000, max: 10 }),
  async (req, res, next) => {
    try {
      const body = loginSchema.parse(req.body);
      const session = await loginUser({
        ...body,
        userAgent: req.header('user-agent') ?? undefined,
      });
      setAuthCookies(res, session.refreshToken, session.csrfToken);
      res.status(200).json({
        user: session.user,
        accessToken: session.accessToken,
        csrfToken: session.csrfToken,
      });
    } catch (error) {
      next(error);
    }
  },
);

authRouter.post('/refresh', requireCsrf, async (req, res, next) => {
  try {
    const raw = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    if (!raw) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing refresh token' } });
      return;
    }
    const session = await refreshSession(raw, req.header('user-agent') ?? undefined);
    setAuthCookies(res, session.refreshToken, session.csrfToken);
    res.status(200).json({
      user: session.user,
      accessToken: session.accessToken,
      csrfToken: session.csrfToken,
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/logout', requireCsrf, async (req, res, next) => {
  try {
    const raw = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    const endpoint =
      req.body && typeof req.body === 'object' && typeof req.body.endpoint === 'string'
        ? req.body.endpoint
        : undefined;
    await logoutSession(raw, endpoint);
    clearAuthCookies(res);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

authRouter.get('/me', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const user = await getMe(req.auth!.sub);
    res.json({ user });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/verify-email', async (req, res, next) => {
  try {
    const body = verifyEmailSchema.parse(req.body);
    const user = await verifyEmail(body.token);
    res.json({ user });
  } catch (error) {
    next(error);
  }
});

authRouter.post(
  '/resend-verification',
  requireAuth,
  rateLimit({ windowMs: 60 * 60_000, max: 5, key: (req) => (req as AuthedRequest).auth?.sub ?? req.ip ?? 'x' }),
  async (req: AuthedRequest, res, next) => {
    try {
      const result = await resendVerification(req.auth!.sub);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },
);

authRouter.post(
  '/forgot-password',
  rateLimit({ windowMs: 60 * 60_000, max: 10 }),
  async (req, res, next) => {
    try {
      const body = forgotPasswordSchema.parse(req.body);
      await forgotPassword(body.email);
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  },
);

authRouter.post('/reset-password', async (req, res, next) => {
  try {
    const body = resetPasswordSchema.parse(req.body);
    await resetPassword(body.token, body.password);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});
