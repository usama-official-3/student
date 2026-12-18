export type BoardRecord = {
  id: string;
  userId: string;
  courseId: string | null;
  assignmentId: string | null;
  title: string;
  documentJson: unknown;
  createdAt: string;
  updatedAt: string;
};

export type BoardAssetRecord = {
  id: string;
  userId: string;
  boardId: string | null;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  originalName: string;
  createdAt: string;
};

export type PublicBoard = {
  id: string;
  courseId: string | null;
  assignmentId: string | null;
  title: string;
  documentJson: unknown;
  createdAt: string;
  updatedAt: string;
  assetCount?: number;
};

export type PublicBoardAsset = {
  id: string;
  boardId: string | null;
  mimeType: string;
  sizeBytes: number;
  originalName: string;
  url: string;
  createdAt: string;
};

export function toPublicBoard(row: BoardRecord, assetCount?: number): PublicBoard {
  return {
    id: row.id,
    courseId: row.courseId,
    assignmentId: row.assignmentId,
    title: row.title,
    documentJson: row.documentJson,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    ...(assetCount !== undefined ? { assetCount } : {}),
  };
}

export function toPublicBoardAsset(row: BoardAssetRecord, url: string): PublicBoardAsset {
  return {
    id: row.id,
    boardId: row.boardId,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    originalName: row.originalName,
    url,
    createdAt: row.createdAt,
  };
}
