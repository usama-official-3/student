import { Router } from 'express';
import express from 'express';
import multer from 'multer';
import {
  createBoardForUser,
  deleteBoardAssetForUser,
  deleteBoardForUser,
  getBoardForUser,
  listBoardAssetsForUser,
  listBoardsForUser,
  saveBoardAssetForUser,
  updateBoardForUser,
} from '../boards/service.js';
import { createBoardSchema, updateBoardSchema } from '../boards/schemas.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';
import { rateLimit } from '../middleware/rateLimit.js';

export const boardsRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024, files: 1 },
});

boardsRouter.get('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const boards = await listBoardsForUser(req.auth!.sub);
    res.json({ boards });
  } catch (error) {
    next(error);
  }
});

boardsRouter.post('/', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = createBoardSchema.parse(req.body ?? {});
    const board = await createBoardForUser(req.auth!.sub, body);
    res.status(201).json({ board });
  } catch (error) {
    next(error);
  }
});

boardsRouter.post(
  '/assets',
  requireAuth,
  rateLimit({
    windowMs: 60 * 60_000,
    max: 60,
    key: (req) => (req as AuthedRequest).auth?.sub ?? req.ip ?? 'x',
  }),
  upload.single('file'),
  async (req: AuthedRequest, res, next) => {
    try {
      if (!req.file) {
        res.status(400).json({
          error: { code: 'VALIDATION_ERROR', message: 'file is required' },
        });
        return;
      }
      const boardId =
        typeof req.body?.boardId === 'string' && req.body.boardId
          ? String(req.body.boardId)
          : null;
      const asset = await saveBoardAssetForUser(req.auth!.sub, {
        boardId,
        buffer: req.file.buffer,
        mimeType: req.file.mimetype,
        originalName: req.file.originalname,
      });
      res.status(201).json({ asset });
    } catch (error) {
      next(error);
    }
  },
);

boardsRouter.delete('/assets/:assetId', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    await deleteBoardAssetForUser(req.auth!.sub, String(req.params.assetId));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

boardsRouter.get('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const board = await getBoardForUser(req.auth!.sub, String(req.params.id));
    res.json({ board });
  } catch (error) {
    next(error);
  }
});

boardsRouter.patch(
  '/:id',
  requireAuth,
  express.json({ limit: '5mb' }),
  async (req: AuthedRequest, res, next) => {
    try {
      const body = updateBoardSchema.parse(req.body ?? {});
      const board = await updateBoardForUser(req.auth!.sub, String(req.params.id), body);
      res.json({ board });
    } catch (error) {
      next(error);
    }
  },
);

boardsRouter.delete('/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    await deleteBoardForUser(req.auth!.sub, String(req.params.id));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

boardsRouter.get('/:id/assets', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const assets = await listBoardAssetsForUser(req.auth!.sub, String(req.params.id));
    res.json({ assets });
  } catch (error) {
    next(error);
  }
});

boardsRouter.post(
  '/:id/assets',
  requireAuth,
  rateLimit({
    windowMs: 60 * 60_000,
    max: 60,
    key: (req) => (req as AuthedRequest).auth?.sub ?? req.ip ?? 'x',
  }),
  upload.single('file'),
  async (req: AuthedRequest, res, next) => {
    try {
      if (!req.file) {
        res.status(400).json({
          error: { code: 'VALIDATION_ERROR', message: 'file is required' },
        });
        return;
      }
      const asset = await saveBoardAssetForUser(req.auth!.sub, {
        boardId: String(req.params.id),
        buffer: req.file.buffer,
        mimeType: req.file.mimetype,
        originalName: req.file.originalname,
      });
      res.status(201).json({ asset });
    } catch (error) {
      next(error);
    }
  },
);
