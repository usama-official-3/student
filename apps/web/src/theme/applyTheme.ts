import {
  normalizeHex,
  pickContrastingForeground,
  type ThemeCustomTokens,
  type ThemePreference,
} from '@studentos/shared';
import { getPalette, tokensToCssVars, type PaletteTokens } from './palettes';
import type { ResolvedTheme, ThemeMode } from './theme';

const CUSTOM_KEYS = ['primary', 'accent', 'background', 'surface', 'border'] as const;

export function mergeTokens(
  base: PaletteTokens,
  custom: ThemeCustomTokens,
): PaletteTokens {
  const next = { ...base };
  if (custom.background) next.background = normalizeHex(custom.background);
  if (custom.surface) {
    next.surface = normalizeHex(custom.surface);
    next.surfaceElevated = next.surface;
    next.card = next.surface;
  }
  if (custom.border) {
    next.border = normalizeHex(custom.border);
    next.input = next.border;
  }
  if (custom.primary) {
    next.primary = normalizeHex(custom.primary);
    next.ring = next.primary;
    next.primaryForeground = pickContrastingForeground(next.primary);
    next.chart1 = next.primary;
  }
  if (custom.accent) {
    next.accent = normalizeHex(custom.accent);
    next.accentForeground = pickContrastingForeground(next.accent);
    next.sidebarAccent = next.accent;
  }
  return next;
}

export function applyThemeToDocument(
  preference: ThemePreference,
  resolved: ResolvedTheme,
) {
  const root = document.documentElement;
  root.classList.remove('light', 'dark');
  root.classList.add(resolved);
  root.dataset.theme = resolved;
  root.dataset.themeMode = preference.mode;
  root.dataset.palette = preference.paletteId;

  const palette = getPalette(preference.paletteId);
  const tokens = mergeTokens(palette[resolved], preference.custom ?? {});
  const vars = tokensToCssVars(tokens);

  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }
}

export function clearInlineThemeVars() {
  const root = document.documentElement;
  const palette = getPalette('clarity-teal');
  for (const key of Object.keys(tokensToCssVars(palette.light))) {
    root.style.removeProperty(key);
  }
}

export function preferenceForMode(
  preference: ThemePreference,
  mode: ThemeMode,
): ThemePreference {
  return { ...preference, mode };
}

export function criticalBootVars(preference: ThemePreference, resolved: ResolvedTheme) {
  const palette = getPalette(preference.paletteId);
  const tokens = mergeTokens(palette[resolved], preference.custom ?? {});
  return {
    background: tokens.background,
    foreground: tokens.foreground,
    primary: tokens.primary,
    primaryForeground: tokens.primaryForeground,
    surface: tokens.surface,
    border: tokens.border,
  };
}

export function customFieldsPresent(custom: ThemeCustomTokens): boolean {
  return CUSTOM_KEYS.some((key) => Boolean(custom[key]));
}
