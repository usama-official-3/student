import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { apiFetch, type AuthUser } from '../lib/api';
import { clearPushOnLogout, currentPushEndpointForLogout } from '../lib/push';

type AuthState = {
  user: AuthUser | null;
  accessToken: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { email: string; password: string; displayName?: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  /** Rotate refresh cookie → new access token (picks up emailVerified after verify). */
  refreshSession: () => Promise<void>;
  resendVerification: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

const TOKEN_KEY = 'studentos.accessToken';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(
    () => sessionStorage.getItem(TOKEN_KEY),
  );
  const [loading, setLoading] = useState(true);

  const persistToken = useCallback((token: string | null) => {
    setAccessToken(token);
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  }, []);

  const refreshMe = useCallback(async () => {
    if (!accessToken) {
      setUser(null);
      return;
    }
    try {
      const data = await apiFetch<{ user: AuthUser }>('/auth/me', { accessToken });
      setUser(data.user);
    } catch {
      persistToken(null);
      setUser(null);
    }
  }, [accessToken, persistToken]);

  const refreshSession = useCallback(async () => {
    const data = await apiFetch<{ user: AuthUser; accessToken: string }>('/auth/refresh', {
      method: 'POST',
      csrf: true,
    });
    persistToken(data.accessToken);
    setUser(data.user);
  }, [persistToken]);

  useEffect(() => {
    void (async () => {
      await refreshMe();
      setLoading(false);
    })();
  }, [refreshMe]);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await apiFetch<{ user: AuthUser; accessToken: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      persistToken(data.accessToken);
      setUser(data.user);
    },
    [persistToken],
  );

  const register = useCallback(
    async (input: { email: string; password: string; displayName?: string }) => {
      const data = await apiFetch<{ user: AuthUser; accessToken: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      persistToken(data.accessToken);
      setUser(data.user);
    },
    [persistToken],
  );

  const logout = useCallback(async () => {
    let endpoint: string | undefined;
    try {
      endpoint = await currentPushEndpointForLogout();
    } catch {
      endpoint = undefined;
    }
    try {
      await clearPushOnLogout(accessToken);
    } catch {
      /* logout still clears the session */
    }
    try {
      await apiFetch<void>('/auth/logout', {
        method: 'POST',
        csrf: true,
        accessToken,
        body: endpoint ? JSON.stringify({ endpoint }) : undefined,
      });
    } catch {
      /* still clear local */
    }
    persistToken(null);
    setUser(null);
  }, [accessToken, persistToken]);

  const resendVerification = useCallback(async () => {
    if (!accessToken) return;
    await apiFetch('/auth/resend-verification', {
      method: 'POST',
      accessToken,
    });
  }, [accessToken]);

  const value = useMemo(
    () => ({
      user,
      accessToken,
      loading,
      login,
      register,
      logout,
      refreshMe,
      refreshSession,
      resendVerification,
    }),
    [user, accessToken, loading, login, register, logout, refreshMe, refreshSession, resendVerification],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
