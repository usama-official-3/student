import { apiBase, apiFetch, type AuthUser } from './api';

/** Local/dev only: reads token from memory email test helper. */
export async function fetchLocalVerifyPath(): Promise<string | null> {
  try {
    const res = await fetch(`${apiBase}/test/last-verify-token`, {
      credentials: 'include',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { token?: string };
    if (!data.token) return null;
    return `/verify-email?token=${encodeURIComponent(data.token)}`;
  } catch {
    return null;
  }
}

/** Local/dev only: instantly mark the signed-in user as verified. */
export async function forceVerifyMe(accessToken: string): Promise<AuthUser> {
  const data = await apiFetch<{ user: AuthUser }>('/test/force-verify-me', {
    method: 'POST',
    accessToken,
  });
  return data.user;
}
