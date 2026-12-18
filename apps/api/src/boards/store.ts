import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { resolveAuthStoreMode } from '../config.js';
import type { BoardAssetRecord, BoardRecord } from './types.js';

export type CreateBoardInput = {
  userId: string;
  title: string;
  courseId?: string | null;
  assignmentId?: string | null;
  documentJson?: unknown;
};

export type UpdateBoardInput = Partial<{
  title: string;
  courseId: string | null;
  assignmentId: string | null;
  documentJson: unknown;
}>;

export type CreateAssetInput = {
  userId: string;
  boardId?: string | null;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  originalName: string;
};

export interface BoardStore {
  listBoards(userId: string): Promise<BoardRecord[]>;
  getBoard(id: string): Promise<BoardRecord | null>;
  createBoard(input: CreateBoardInput): Promise<BoardRecord>;
  updateBoard(id: string, input: UpdateBoardInput): Promise<BoardRecord>;
  deleteBoard(id: string): Promise<void>;
  listAssets(userId: string, boardId?: string): Promise<BoardAssetRecord[]>;
  getAsset(id: string): Promise<BoardAssetRecord | null>;
  createAsset(input: CreateAssetInput): Promise<BoardAssetRecord>;
  attachAssetToBoard(assetId: string, boardId: string): Promise<BoardAssetRecord>;
  deleteAsset(id: string): Promise<void>;
  countAssets(boardId: string): Promise<number>;
}

function nowIso() {
  return new Date().toISOString();
}

class MemoryBoardStore implements BoardStore {
  private boards = new Map<string, BoardRecord>();
  private assets = new Map<string, BoardAssetRecord>();

  async listBoards(userId: string) {
    return [...this.boards.values()]
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getBoard(id: string) {
    return this.boards.get(id) ?? null;
  }

  async createBoard(input: CreateBoardInput) {
    const ts = nowIso();
    const row: BoardRecord = {
      id: randomUUID(),
      userId: input.userId,
      courseId: input.courseId ?? null,
      assignmentId: input.assignmentId ?? null,
      title: input.title,
      documentJson: input.documentJson ?? {},
      createdAt: ts,
      updatedAt: ts,
    };
    this.boards.set(row.id, row);
    return row;
  }

  async updateBoard(id: string, input: UpdateBoardInput) {
    const existing = this.boards.get(id);
    if (!existing) throw new Error('Board not found');
    const row: BoardRecord = {
      ...existing,
      title: input.title ?? existing.title,
      courseId: input.courseId !== undefined ? input.courseId : existing.courseId,
      assignmentId:
        input.assignmentId !== undefined ? input.assignmentId : existing.assignmentId,
      documentJson:
        input.documentJson !== undefined ? input.documentJson : existing.documentJson,
      updatedAt: nowIso(),
    };
    this.boards.set(id, row);
    return row;
  }

  async deleteBoard(id: string) {
    this.boards.delete(id);
    for (const [assetId, asset] of this.assets) {
      if (asset.boardId === id) {
        this.assets.set(assetId, { ...asset, boardId: null });
      }
    }
  }

  async listAssets(userId: string, boardId?: string) {
    return [...this.assets.values()]
      .filter((a) => a.userId === userId && (boardId ? a.boardId === boardId : true))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getAsset(id: string) {
    return this.assets.get(id) ?? null;
  }

  async createAsset(input: CreateAssetInput) {
    const row: BoardAssetRecord = {
      id: randomUUID(),
      userId: input.userId,
      boardId: input.boardId ?? null,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      storageKey: input.storageKey,
      originalName: input.originalName,
      createdAt: nowIso(),
    };
    this.assets.set(row.id, row);
    return row;
  }

  async attachAssetToBoard(assetId: string, boardId: string) {
    const existing = this.assets.get(assetId);
    if (!existing) throw new Error('Asset not found');
    const row = { ...existing, boardId };
    this.assets.set(assetId, row);
    return row;
  }

  async deleteAsset(id: string) {
    this.assets.delete(id);
  }

  async countAssets(boardId: string) {
    return [...this.assets.values()].filter((a) => a.boardId === boardId).length;
  }
}

class PrismaBoardStore implements BoardStore {
  constructor(private prisma: PrismaClient) {}

  private mapBoard(row: {
    id: string;
    userId: string;
    courseId: string | null;
    assignmentId: string | null;
    title: string;
    documentJson: unknown;
    createdAt: Date;
    updatedAt: Date;
  }): BoardRecord {
    return {
      id: row.id,
      userId: row.userId,
      courseId: row.courseId,
      assignmentId: row.assignmentId,
      title: row.title,
      documentJson: row.documentJson,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private mapAsset(row: {
    id: string;
    userId: string;
    boardId: string | null;
    mimeType: string;
    sizeBytes: number;
    storageKey: string;
    originalName: string;
    createdAt: Date;
  }): BoardAssetRecord {
    return {
      id: row.id,
      userId: row.userId,
      boardId: row.boardId,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      storageKey: row.storageKey,
      originalName: row.originalName,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async listBoards(userId: string) {
    const rows = await this.prisma.board.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map((r) => this.mapBoard(r));
  }

  async getBoard(id: string) {
    const row = await this.prisma.board.findUnique({ where: { id } });
    return row ? this.mapBoard(row) : null;
  }

  async createBoard(input: CreateBoardInput) {
    const row = await this.prisma.board.create({
      data: {
        userId: input.userId,
        title: input.title,
        courseId: input.courseId ?? null,
        assignmentId: input.assignmentId ?? null,
        documentJson: (input.documentJson ?? {}) as object,
      },
    });
    return this.mapBoard(row);
  }

  async updateBoard(id: string, input: UpdateBoardInput) {
    const row = await this.prisma.board.update({
      where: { id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.courseId !== undefined ? { courseId: input.courseId } : {}),
        ...(input.assignmentId !== undefined ? { assignmentId: input.assignmentId } : {}),
        ...(input.documentJson !== undefined
          ? { documentJson: input.documentJson as object }
          : {}),
      },
    });
    return this.mapBoard(row);
  }

  async deleteBoard(id: string) {
    await this.prisma.board.delete({ where: { id } });
  }

  async listAssets(userId: string, boardId?: string) {
    const rows = await this.prisma.boardAsset.findMany({
      where: { userId, ...(boardId ? { boardId } : {}) },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => this.mapAsset(r));
  }

  async getAsset(id: string) {
    const row = await this.prisma.boardAsset.findUnique({ where: { id } });
    return row ? this.mapAsset(row) : null;
  }

  async createAsset(input: CreateAssetInput) {
    const row = await this.prisma.boardAsset.create({
      data: {
        userId: input.userId,
        boardId: input.boardId ?? null,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
        storageKey: input.storageKey,
        originalName: input.originalName,
      },
    });
    return this.mapAsset(row);
  }

  async attachAssetToBoard(assetId: string, boardId: string) {
    const row = await this.prisma.boardAsset.update({
      where: { id: assetId },
      data: { boardId },
    });
    return this.mapAsset(row);
  }

  async deleteAsset(id: string) {
    await this.prisma.boardAsset.delete({ where: { id } });
  }

  async countAssets(boardId: string) {
    return this.prisma.boardAsset.count({ where: { boardId } });
  }
}

let singleton: BoardStore | null = null;
let prismaClient: PrismaClient | null = null;

export function getBoardStore(): BoardStore {
  if (singleton) return singleton;
  if (resolveAuthStoreMode() === 'memory') {
    singleton = new MemoryBoardStore();
  } else {
    prismaClient = new PrismaClient();
    singleton = new PrismaBoardStore(prismaClient);
  }
  return singleton;
}

export function resetBoardStoreForTests(store?: BoardStore): void {
  singleton = store ?? null;
}
