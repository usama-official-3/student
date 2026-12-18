import { PrismaClient } from '@prisma/client';
import { env } from './config.js';

let prisma: PrismaClient | null = null;

export function getPrisma(): PrismaClient | null {
  if (!env.DATABASE_URL) {
    return null;
  }
  if (!prisma) {
    prisma = new PrismaClient();
  }
  return prisma;
}

export async function checkDatabase(): Promise<{ ok: boolean; detail: string }> {
  const client = getPrisma();
  if (!client) {
    return { ok: false, detail: 'DATABASE_URL not configured' };
  }
  try {
    await client.$queryRaw`SELECT 1`;
    return { ok: true, detail: 'connected' };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown database error';
    return { ok: false, detail: message };
  }
}
