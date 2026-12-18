import {
  DEFAULT_THEME_PREFERENCE,
  sanitizeCustom,
  themePreferenceSchema,
  type ThemePreference,
} from '@studentos/shared';

export type ThemeMode = ThemePreference['mode'];
export type ResolvedTheme = 'light' | 'dark';

/** Legacy key from Phase 3 — migrated into studentos.theme */
export const THEME_MODE_KEY = 'studentos.themeMode';
export const THEME_PREFERENCE_KEY = 'studentos.theme';

export function resolveTheme(mode: ThemeMode, prefersDark: boolean): ResolvedTheme {
  if (mode === 'dark') return 'dark';
  if (mode === 'light') return 'light';
  return prefersDark ? 'dark' : 'light';
}

export function readStoredThemePreference(): ThemePreference {
  try {
    const raw = localStorage.getItem(THEME_PREFERENCE_KEY);
    if (raw) {
      const parsed = themePreferenceSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        return {
          ...parsed.data,
          custom: sanitizeCustom(parsed.data.custom),
        };
      }
    }
    const legacy = localStorage.getItem(THEME_MODE_KEY);
    if (legacy === 'light' || legacy === 'dark' || legacy === 'system') {
      return { ...DEFAULT_THEME_PREFERENCE, mode: legacy };
    }
  } catch {
    /* ignore */
  }
  return { ...DEFAULT_THEME_PREFERENCE, custom: {} };
}

/** @deprecated use readStoredThemePreference */
export function readStoredThemeMode(): ThemeMode {
  return readStoredThemePreference().mode;
}

export function persistThemePreference(preference: ThemePreference) {
  try {
    const payload: ThemePreference = {
      mode: preference.mode,
      paletteId: preference.paletteId,
      custom: sanitizeCustom(preference.custom),
    };
    localStorage.setItem(THEME_PREFERENCE_KEY, JSON.stringify(payload));
    localStorage.setItem(THEME_MODE_KEY, preference.mode);
  } catch {
    /* ignore */
  }
}

export function persistThemeMode(mode: ThemeMode) {
  const current = readStoredThemePreference();
  persistThemePreference({ ...current, mode });
}

export function applyResolvedTheme(mode: ThemeMode, resolved: ResolvedTheme) {
  const root = document.documentElement;
  root.classList.remove('light', 'dark');
  root.classList.add(resolved);
  root.dataset.theme = resolved;
  root.dataset.themeMode = mode;
}
