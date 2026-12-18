import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  THEME_PREFERENCE_KEY,
  persistThemePreference,
  readStoredThemePreference,
} from './theme';

const store = new Map<string, string>();

beforeEach(() => {
  store.clear();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => store.clear(),
    },
  });
});

afterEach(() => {
  store.clear();
});

describe('theme preference persistence', () => {
  it('round-trips preference through localStorage', () => {
    persistThemePreference({
      mode: 'dark',
      paletteId: 'emerald',
      custom: { primary: '#047857' },
    });
    const raw = localStorage.getItem(THEME_PREFERENCE_KEY);
    expect(raw).toContain('emerald');
    expect(readStoredThemePreference()).toEqual({
      mode: 'dark',
      paletteId: 'emerald',
      custom: { primary: '#047857' },
    });
  });

  it('falls back to defaults for corrupt JSON', () => {
    localStorage.setItem(THEME_PREFERENCE_KEY, '{not-json');
    expect(readStoredThemePreference().paletteId).toBe('clarity-teal');
  });
});
