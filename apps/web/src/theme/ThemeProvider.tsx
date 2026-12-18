import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_THEME_PREFERENCE,
  sanitizeCustom,
  type PaletteId,
  type ThemeCustomTokens,
  type ThemePreference,
} from '@studentos/shared';
import { useAuth } from '../auth/AuthContext';
import { apiFetch } from '../lib/api';
import { applyThemeToDocument } from './applyTheme';
import {
  persistThemePreference,
  readStoredThemePreference,
  resolveTheme,
  type ResolvedTheme,
  type ThemeMode,
} from './theme';

type ThemeContextValue = {
  preference: ThemePreference;
  mode: ThemeMode;
  paletteId: PaletteId;
  custom: ThemeCustomTokens;
  resolved: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
  setPaletteId: (paletteId: PaletteId) => void;
  setCustom: (custom: ThemeCustomTokens) => void;
  applyPreference: (preference: ThemePreference, options?: { persistRemote?: boolean }) => Promise<void>;
  resetDefaults: () => Promise<void>;
  cycleMode: () => void;
  saving: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getPrefersDark() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { user, accessToken } = useAuth();
  const [preference, setPreference] = useState<ThemePreference>(() =>
    typeof window === 'undefined' ? DEFAULT_THEME_PREFERENCE : readStoredThemePreference(),
  );
  const [prefersDark, setPrefersDark] = useState(() =>
    typeof window === 'undefined' ? false : getPrefersDark(),
  );
  const [saving, setSaving] = useState(false);
  const [hydratedRemote, setHydratedRemote] = useState(false);

  const resolved = useMemo(
    () => resolveTheme(preference.mode, prefersDark),
    [preference.mode, prefersDark],
  );

  useLayoutEffect(() => {
    applyThemeToDocument(preference, resolved);
  }, [preference, resolved]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setPrefersDark(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const persistRemote = useCallback(
    async (next: ThemePreference) => {
      if (!accessToken || !user) return;
      setSaving(true);
      try {
        await apiFetch('/me/theme', {
          method: 'PATCH',
          accessToken,
          body: JSON.stringify({
            mode: next.mode,
            paletteId: next.paletteId,
            custom: sanitizeCustom(next.custom),
          }),
        });
      } finally {
        setSaving(false);
      }
    },
    [accessToken, user],
  );

  const applyPreference = useCallback(
    async (next: ThemePreference, options?: { persistRemote?: boolean }) => {
      const normalized: ThemePreference = {
        mode: next.mode,
        paletteId: next.paletteId,
        custom: sanitizeCustom(next.custom),
      };
      setPreference(normalized);
      persistThemePreference(normalized);
      if (options?.persistRemote !== false) {
        await persistRemote(normalized);
      }
    },
    [persistRemote],
  );

  useEffect(() => {
    if (!accessToken || !user || hydratedRemote) return;
    void (async () => {
      try {
        const data = await apiFetch<{ theme: ThemePreference }>('/me/theme', { accessToken });
        const next = {
          mode: data.theme.mode,
          paletteId: data.theme.paletteId,
          custom: sanitizeCustom(data.theme.custom),
        };
        setPreference(next);
        persistThemePreference(next);
      } catch {
        /* keep local */
      } finally {
        setHydratedRemote(true);
      }
    })();
  }, [accessToken, user, hydratedRemote]);

  useEffect(() => {
    if (!user) setHydratedRemote(false);
  }, [user]);

  const setMode = useCallback(
    (mode: ThemeMode) => {
      void applyPreference({ ...preference, mode });
    },
    [applyPreference, preference],
  );

  const setPaletteId = useCallback(
    (paletteId: PaletteId) => {
      void applyPreference({ ...preference, paletteId });
    },
    [applyPreference, preference],
  );

  const setCustom = useCallback(
    (custom: ThemeCustomTokens) => {
      void applyPreference({ ...preference, custom });
    },
    [applyPreference, preference],
  );

  const resetDefaults = useCallback(async () => {
    await applyPreference({ ...DEFAULT_THEME_PREFERENCE, custom: {} });
  }, [applyPreference]);

  const cycleMode = useCallback(() => {
    const mode =
      preference.mode === 'light' ? 'dark' : preference.mode === 'dark' ? 'system' : 'light';
    setMode(mode);
  }, [preference.mode, setMode]);

  const value = useMemo(
    () => ({
      preference,
      mode: preference.mode,
      paletteId: preference.paletteId,
      custom: preference.custom,
      resolved,
      setMode,
      setPaletteId,
      setCustom,
      applyPreference,
      resetDefaults,
      cycleMode,
      saving,
    }),
    [
      preference,
      resolved,
      setMode,
      setPaletteId,
      setCustom,
      applyPreference,
      resetDefaults,
      cycleMode,
      saving,
    ],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
