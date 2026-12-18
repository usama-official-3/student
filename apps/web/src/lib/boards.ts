import { apiBase, apiFetch } from './api';

export type Board = {
  id: string;
  courseId: string | null;
  assignmentId: string | null;
  title: string;
  documentJson: unknown;
  createdAt: string;
  updatedAt: string;
  assetCount?: number;
};

export type BoardAsset = {
  id: string;
  boardId: string | null;
  mimeType: string;
  sizeBytes: number;
  originalName: string;
  url: string;
  createdAt: string;
};

export function listBoards(accessToken: string) {
  return apiFetch<{ boards: Board[] }>('/boards', { accessToken });
}

export function getBoard(accessToken: string, id: string) {
  return apiFetch<{ board: Board }>(`/boards/${id}`, { accessToken });
}

export function createBoard(
  accessToken: string,
  input: {
    title?: string;
    courseId?: string | null;
    assignmentId?: string | null;
    documentJson?: unknown;
  },
) {
  return apiFetch<{ board: Board }>('/boards', {
    method: 'POST',
    accessToken,
    body: JSON.stringify(input),
  });
}

export function updateBoard(
  accessToken: string,
  id: string,
  input: Partial<{
    title: string;
    courseId: string | null;
    assignmentId: string | null;
    documentJson: unknown;
  }>,
) {
  return apiFetch<{ board: Board }>(`/boards/${id}`, {
    method: 'PATCH',
    accessToken,
    body: JSON.stringify(input),
  });
}

export function deleteBoard(accessToken: string, id: string) {
  return apiFetch<void>(`/boards/${id}`, { method: 'DELETE', accessToken });
}

export function listBoardAssets(accessToken: string, boardId: string) {
  return apiFetch<{ assets: BoardAsset[] }>(`/boards/${boardId}/assets`, { accessToken });
}

export async function uploadBoardAsset(
  accessToken: string,
  file: File,
  boardId?: string | null,
): Promise<BoardAsset> {
  const form = new FormData();
  form.append('file', file);
  if (boardId) form.append('boardId', boardId);

  const headers = new Headers();
  headers.set('Authorization', `Bearer ${accessToken}`);
  const match = document.cookie.match(/(?:^|; )csrf_token=([^;]*)/);
  if (match?.[1]) headers.set('X-CSRF-Token', decodeURIComponent(match[1]));

  const path = boardId ? `/boards/${boardId}/assets` : '/boards/assets';
  const res = await fetch(`${apiBase}${path}`, {
    method: 'POST',
    headers,
    body: form,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = `Upload failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: { message?: string } };
      if (body.error?.message) message = body.error.message;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }

  const data = (await res.json()) as { asset: BoardAsset };
  return data.asset;
}
