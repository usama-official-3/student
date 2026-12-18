import { Router } from 'express';
import {
  themePreferenceSchema,
  validateCustomTokens,
  type ThemePreference,
} from '@studentos/shared';
import { getAuthStore } from '../auth/service.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';

/** Foregrounds used to validate customs server-side (light + dark defaults). */
const LIGHT_FG = '#14212b';
const DARK_FG = '#e8eef2';

export const themeRouter = Router();

themeRouter.get('/me/theme', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const theme = await getAuthStore().getTheme(req.auth!.sub);
    res.json({ theme });
  } catch (error) {
    next(error);
  }
});

themeRouter.patch('/me/theme', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const parsed = themePreferenceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: parsed.error.issues[0]?.message ?? 'Invalid theme payload',
        },
      });
      return;
    }

    const theme: ThemePreference = {
      mode: parsed.data.mode,
      paletteId: parsed.data.paletteId,
      custom: parsed.data.custom ?? {},
    };

    const lightCheck = validateCustomTokens(theme.custom, LIGHT_FG);
    const darkCheck = validateCustomTokens(theme.custom, DARK_FG);
    if (!lightCheck.ok || !darkCheck.ok) {
      const issues = [
        ...(lightCheck.ok ? [] : lightCheck.issues),
        ...(darkCheck.ok ? [] : darkCheck.issues),
      ];
      res.status(400).json({
        error: {
          code: 'CONTRAST_FAILED',
          message: issues[0]?.message ?? 'Custom colors fail WCAG AA contrast',
          issues,
        },
      });
      return;
    }

    const saved = await getAuthStore().updateTheme(req.auth!.sub, theme);
    res.json({ theme: saved });
  } catch (error) {
    next(error);
  }
});
