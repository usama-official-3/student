import { randomUUID } from 'node:crypto';
import { PrismaClient, Prisma } from '@prisma/client';
import { resolveAuthStoreMode } from '../config.js';
import type { CreateNotificationInput, NotificationRecord } from './types.js';

export interface NotificationStore {
  list(userId: string, limit: number): Promise<NotificationRecord[]>;
  unreadCount(userId: string): Promise<number>;
  get(id: string): Promise<NotificationRecord | null>;
  create(input: CreateNotificationInput): Promise<NotificationRecord>;
  createIfAbsent(input: CreateNotificationInput): Promise<NotificationRecord | null>;
  markRead(userId: string, id: string): Promise<NotificationRecord | null>;
  markAllRead(userId: string): Promise<number>;
}

function nowIso() {
  return new Date().toISOString();
}

function toIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : value;
}

class MemoryNotificationStore implements NotificationStore {
  private rows = new Map<string, NotificationRecord>();

  async list(userId: string, limit: number) {
    return [...this.rows.values()]
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  async unreadCount(userId: string) {
    return [...this.rows.values()].filter((r) => r.userId === userId && !r.readAt).length;
  }

  async get(id: string) {
    return this.rows.get(id) ?? null;
  }

  async create(input: CreateNotificationInput) {
    if (input.dedupeKey) {
      const existing = [...this.rows.values()].find(
        (r) => r.userId === input.userId && r.dedupeKey === input.dedupeKey,
      );
      if (existing) return existing;
    }
    const row: NotificationRecord = {
      id: randomUUID(),
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      href: input.href ?? null,
      dedupeKey: input.dedupeKey ?? null,
      readAt: null,
      createdAt: nowIso(),
    };
    this.rows.set(row.id, row);
    return row;
  }

  async createIfAbsent(input: CreateNotificationInput) {
    if (!input.dedupeKey) {
      return this.create(input);
    }
    const existing = [...this.rows.values()].find(
      (r) => r.userId === input.userId && r.dedupeKey === input.dedupeKey,
    );
    if (existing) return null;
    return this.create(input);
  }

  async markRead(userId: string, id: string) {
    const row = this.rows.get(id);
    if (!row || row.userId !== userId) return null;
    const next = { ...row, readAt: row.readAt ?? nowIso() };
    this.rows.set(id, next);
    return next;
  }

  async markAllRead(userId: string) {
    let count = 0;
    const stamp = nowIso();
    for (const [id, row] of this.rows) {
      if (row.userId === userId && !row.readAt) {
        this.rows.set(id, { ...row, readAt: stamp });
        count += 1;
      }
    }
    return count;
  }
}

class PrismaNotificationStore implements NotificationStore {
  constructor(private prisma: PrismaClient) {}

  private map(row: {
    id: string;
    userId: string;
    type: string;
    title: string;
    body: string;
    href: string | null;
    dedupeKey: string | null;
    readAt: Date | null;
    createdAt: Date;
  }): NotificationRecord {
    return {
      id: row.id,
      userId: row.userId,
      type: row.type,
      title: row.title,
      body: row.body,
      href: row.href,
      dedupeKey: row.dedupeKey,
      readAt: toIso(row.readAt),
      createdAt: row.createdAt.toISOString(),
    };
  }

  async list(userId: string, limit: number) {
    const rows = await this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map((r) => this.map(r));
  }

  async unreadCount(userId: string) {
    return this.prisma.notification.count({ where: { userId, readAt: null } });
  }

  async get(id: string) {
    const row = await this.prisma.notification.findUnique({ where: { id } });
    return row ? this.map(row) : null;
  }

  async create(input: CreateNotificationInput) {
    try {
      const row = await this.prisma.notification.create({
        data: {
          userId: input.userId,
          type: input.type,
          title: input.title,
          body: input.body,
          href: input.href ?? null,
          dedupeKey: input.dedupeKey ?? null,
        },
      });
      return this.map(row);
    } catch (error) {
      if (
        input.dedupeKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.prisma.notification.findFirst({
          where: { userId: input.userId, dedupeKey: input.dedupeKey },
        });
        if (existing) return this.map(existing);
      }
      throw error;
    }
  }

  async createIfAbsent(input: CreateNotificationInput) {
    if (!input.dedupeKey) return this.create(input);
    const existing = await this.prisma.notification.findFirst({
      where: { userId: input.userId, dedupeKey: input.dedupeKey },
    });
    if (existing) return null;
    try {
      return await this.create(input);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return null;
      }
      throw error;
    }
  }

  async markRead(userId: string, id: string) {
    const row = await this.prisma.notification.findFirst({ where: { id, userId } });
    if (!row) return null;
    if (row.readAt) return this.map(row);
    const updated = await this.prisma.notification.update({
      where: { id },
      data: { readAt: new Date() },
    });
    return this.map(updated);
  }

  async markAllRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    return result.count;
  }
}

let singleton: NotificationStore | null = null;
let prismaClient: PrismaClient | null = null;

export function getNotificationStore(): NotificationStore {
  if (singleton) return singleton;
  if (resolveAuthStoreMode() === 'memory') {
    singleton = new MemoryNotificationStore();
  } else {
    prismaClient = new PrismaClient();
    singleton = new PrismaNotificationStore(prismaClient);
  }
  return singleton;
}

export function resetNotificationStoreForTests(store?: NotificationStore): void {
  singleton = store ?? null;
}
