import { randomUUID } from 'node:crypto';
import { AcademicError, getAcademicStore } from '../academic/service.js';
import { assetPublicUrl, deleteBoardAssetFile, writeBoardAssetFile } from './storage.js';
import { getBoardStore } from './store.js';
import {
  toPublicBoard,
  toPublicBoardAsset,
  type PublicBoard,
  type PublicBoardAsset,
} from './types.js';

function notFound(): never {
  throw new AcademicError('Resource not found', 'NOT_FOUND', 404);
}

async function assertCourseOptional(userId: string, courseId: string | null | undefined) {
  if (!courseId) return;
  const course = await getAcademicStore().getCourse(courseId);
  if (!course || course.userId !== userId) notFound();
}

async function assertAssignmentOptional(
  userId: string,
  assignmentId: string | null | undefined,
) {
  if (!assignmentId) return;
  const row = await getAcademicStore().getAssignment(assignmentId);
  if (!row || row.userId !== userId) notFound();
}

export async function listBoardsForUser(userId: string): Promise<PublicBoard[]> {
  const store = getBoardStore();
  const rows = await store.listBoards(userId);
  return Promise.all(
    rows.map(async (row) => toPublicBoard(row, await store.countAssets(row.id))),
  );
}

export async function getBoardForUser(userId: string, id: string): Promise<PublicBoard> {
  const row = await getBoardStore().getBoard(id);
  if (!row || row.userId !== userId) notFound();
  const count = await getBoardStore().countAssets(id);
  return toPublicBoard(row, count);
}

export async function createBoardForUser(
  userId: string,
  input: {
    title: string;
    courseId?: string | null;
    assignmentId?: string | null;
    documentJson?: unknown;
  },
) {
  await assertCourseOptional(userId, input.courseId);
  await assertAssignmentOptional(userId, input.assignmentId);
  const row = await getBoardStore().createBoard({
    userId,
    title: input.title.trim() || 'Untitled board',
    courseId: input.courseId ?? null,
    assignmentId: input.assignmentId ?? null,
    documentJson: input.documentJson ?? {},
  });
  return toPublicBoard(row, 0);
}

export async function updateBoardForUser(
  userId: string,
  id: string,
  input: Partial<{
    title: string;
    courseId: string | null;
    assignmentId: string | null;
    documentJson: unknown;
  }>,
) {
  const store = getBoardStore();
  const existing = await store.getBoard(id);
  if (!existing || existing.userId !== userId) notFound();
  if (input.courseId !== undefined) await assertCourseOptional(userId, input.courseId);
  if (input.assignmentId !== undefined) {
    await assertAssignmentOptional(userId, input.assignmentId);
  }
  const row = await store.updateBoard(id, {
    title: input.title?.trim(),
    courseId: input.courseId,
    assignmentId: input.assignmentId,
    documentJson: input.documentJson,
  });
  return toPublicBoard(row, await store.countAssets(id));
}

export async function deleteBoardForUser(userId: string, id: string) {
  const store = getBoardStore();
  const existing = await store.getBoard(id);
  if (!existing || existing.userId !== userId) notFound();
  const assets = await store.listAssets(userId, id);
  for (const asset of assets) {
    await deleteBoardAssetFile(asset.storageKey);
    await store.deleteAsset(asset.id);
  }
  await store.deleteBoard(id);
}

export async function listBoardAssetsForUser(
  userId: string,
  boardId: string,
): Promise<PublicBoardAsset[]> {
  const board = await getBoardStore().getBoard(boardId);
  if (!board || board.userId !== userId) notFound();
  const rows = await getBoardStore().listAssets(userId, boardId);
  return rows.map((row) => toPublicBoardAsset(row, assetPublicUrl(row.storageKey)));
}

const ALLOWED_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'application/pdf',
]);

export async function saveBoardAssetForUser(
  userId: string,
  input: {
    boardId?: string | null;
    buffer: Buffer;
    mimeType: string;
    originalName: string;
  },
): Promise<PublicBoardAsset> {
  if (!ALLOWED_MIME.has(input.mimeType)) {
    throw new AcademicError(
      'Unsupported file type. Use images (PNG, JPEG, WebP, GIF, SVG) or PDF.',
      'VALIDATION_ERROR',
      400,
    );
  }
  if (input.buffer.length > 12 * 1024 * 1024) {
    throw new AcademicError('File too large (max 12 MB)', 'VALIDATION_ERROR', 400);
  }
  if (input.boardId) {
    const board = await getBoardStore().getBoard(input.boardId);
    if (!board || board.userId !== userId) notFound();
  }

  const assetId = randomUUID();
  const storageKey = await writeBoardAssetFile(
    userId,
    assetId,
    input.originalName,
    input.buffer,
  );

  const row = await getBoardStore().createAsset({
    userId,
    boardId: input.boardId ?? null,
    mimeType: input.mimeType,
    sizeBytes: input.buffer.length,
    storageKey,
    originalName: input.originalName.slice(0, 255) || 'file',
  });
  return toPublicBoardAsset(row, assetPublicUrl(row.storageKey));
}

export async function deleteBoardAssetForUser(userId: string, assetId: string) {
  const store = getBoardStore();
  const row = await store.getAsset(assetId);
  if (!row || row.userId !== userId) notFound();
  await deleteBoardAssetFile(row.storageKey);
  await store.deleteAsset(assetId);
}
