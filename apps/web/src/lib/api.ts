import { API_PREFIX } from '@studentos/shared';
import { beginSyncRequest, endSyncRequest } from '../pwa/syncStatus';

const apiBase = import.meta.env.VITE_API_BASE_URL ?? `http://localhost:4000${API_PREFIX}`;

export type AuthUser = {
  id: string;
  email: string;
  displayName: string | null;
  emailVerified: boolean;
  timezone: string;
};

type ApiError = { error?: { code?: string; message?: string } };

function getCsrfFromDocument(): string | null {
  const match = document.cookie.match(/(?:^|; )csrf_token=([^;]*)/);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { accessToken?: string | null; csrf?: boolean } = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (options.accessToken) {
    headers.set('Authorization', `Bearer ${options.accessToken}`);
  }
  if (options.csrf) {
    const csrf = getCsrfFromDocument();
    if (csrf) headers.set('X-CSRF-Token', csrf);
  }

  beginSyncRequest();
  let settled = false;
  try {
    const res = await fetch(`${apiBase}${path}`, {
      ...options,
      headers,
      credentials: 'include',
    });

    if (!res.ok) {
      let body: ApiError = {};
      try {
        body = (await res.json()) as ApiError;
      } catch {
        /* ignore */
      }
      const message = body.error?.message ?? `Request failed (${res.status})`;
      settled = true;
      endSyncRequest(false, message);
      throw new Error(message);
    }

    settled = true;
    endSyncRequest(true);
    if (res.status === 204) {
      return undefined as T;
    }
    return (await res.json()) as T;
  } catch (error) {
    if (settled) throw error;
    const offline = typeof navigator !== 'undefined' && !navigator.onLine;
    const message = offline
      ? 'You are offline. Connect to the internet and try again.'
      : error instanceof Error
        ? error.message
        : 'Network request failed';
    endSyncRequest(false, message);
    throw new Error(message);
  }
}

export { apiBase };
