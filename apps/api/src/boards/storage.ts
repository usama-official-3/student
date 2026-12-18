import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../config.js';

const moduleDir = path.dirname(fileURLToPath(import.meta.url));

/** Local free disk storage for board assets (dev + self-hosted). */
export function uploadsRoot(): string {
  return path.resolve(moduleDir, '../../uploads');
}

export function publicUploadsBaseUrl(): string {
  const base = env.API_PUBLIC_URL?.replace(/\/$/, '') || `http://localhost:${env.PORT}`;
  return `${base}/uploads`;
}

export function assetPublicUrl(storageKey: string): string {
  const key = storageKey.replace(/^\/+/, '').split('\\').join('/');
  return `${publicUploadsBaseUrl()}/${key}`;
}

export async function ensureUploadsDir(subdir: string): Promise<string> {
  const dir = path.join(uploadsRoot(), subdir);
  await mkdir(dir, { recursive: true });
  return dir;
}

export function sanitizeFileName(name: string): string {
  const base = path.basename(name).replace(/[^\w.\-]+/g, '_').slice(0, 120);
  return base || 'file';
}

export async function writeBoardAssetFile(
  userId: string,
  assetId: string,
  originalName: string,
  buffer: Buffer,
): Promise<string> {
  const safe = sanitizeFileName(originalName);
  const relativeDir = path.posix.join('boards', userId);
  await ensureUploadsDir(path.join('boards', userId));
  const storageKey = path.posix.join(relativeDir, `${assetId}-${safe}`);
  const absolute = path.join(uploadsRoot(), storageKey);
  await writeFile(absolute, buffer);
  return storageKey;
}

export async function deleteBoardAssetFile(storageKey: string): Promise<void> {
  try {
    await unlink(path.join(uploadsRoot(), storageKey));
  } catch {
    /* ignore missing files */
  }
}
