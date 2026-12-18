import type { CookieOptions, Response } from 'express';
import { cookieSecure } from '../config.js';

export const REFRESH_COOKIE = 'refresh_token';
export const CSRF_COOKIE = 'csrf_token';

const baseCookie: CookieOptions = {
  httpOnly: true,
  secure: cookieSecure,
  sameSite: cookieSecure ? 'none' : 'lax',
  path: '/api/v1/auth',
};

export function setAuthCookies(res: Response, refreshToken: string, csrfToken: string) {
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...baseCookie,
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
  res.cookie(CSRF_COOKIE, csrfToken, {
    httpOnly: false,
    secure: cookieSecure,
    sameSite: cookieSecure ? 'none' : 'lax',
    path: '/',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookies(res: Response) {
  res.clearCookie(REFRESH_COOKIE, { ...baseCookie });
  res.clearCookie(CSRF_COOKIE, {
    httpOnly: false,
    secure: cookieSecure,
    sameSite: cookieSecure ? 'none' : 'lax',
    path: '/',
  });
}
