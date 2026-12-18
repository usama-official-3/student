import { apiFetch } from './api';

export type AccountExport = {
  exportedAt: string;
  formatVersion: string;
  user: {
    id: string;
    email: string;
    displayName: string | null;
    emailVerified: boolean;
    timezone: string;
  };
  semesters: unknown[];
  courses: unknown[];
};

export function exportAccount(accessToken: string) {
  return apiFetch<AccountExport>('/me/export', { accessToken });
}

export function deleteAccount(accessToken: string) {
  return apiFetch<{ deleted: boolean }>('/me', {
    method: 'DELETE',
    accessToken,
    body: JSON.stringify({ confirm: 'DELETE' }),
  });
}
