import {
  DEFAULT_THEME_PREFERENCE,
  PALETTE_IDS,
  sanitizeCustom,
  type PaletteId,
  type ThemePreference,
} from '@studentos/shared';

export type StoredTheme = ThemePreference;

export function defaultTheme(): StoredTheme {
  return { ...DEFAULT_THEME_PREFERENCE, custom: {} };
}

function isPaletteId(value: string): value is PaletteId {
  return (PALETTE_IDS as readonly string[]).includes(value);
}

export function normalizeStoredTheme(input: {
  mode?: string | null;
  paletteId?: string | null;
  custom?: unknown;
}): StoredTheme {
  const mode =
    input.mode === 'light' || input.mode === 'dark' || input.mode === 'system'
      ? input.mode
      : DEFAULT_THEME_PREFERENCE.mode;
  const paletteId =
    typeof input.paletteId === 'string' && isPaletteId(input.paletteId)
      ? input.paletteId
      : DEFAULT_THEME_PREFERENCE.paletteId;
  const custom =
    input.custom && typeof input.custom === 'object' && !Array.isArray(input.custom)
      ? sanitizeCustom(input.custom as ThemePreference['custom'])
      : {};
  return { mode, paletteId, custom };
}
