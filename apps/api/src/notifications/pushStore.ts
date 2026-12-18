import { randomUUID } from 'node:crypto';
import { Prisma, PrismaClient } from '@prisma/client';
import { resolveAuthStoreMode } from '../config.js';

export type PushSubscriptionRecord = {
  id: string;
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PushSubscribeInput = {
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string | null;
};

export type PushSubscribeResult =
  | { ok: true; created: boolean }
  | { ok: false; reason: 'endpoint_owned_by_other_user' };

export interface PushSubscriptionStore {
  subscribe(input: PushSubscribeInput): Promise<PushSubscribeResult>;
  unsubscribe(userId: string, endpoint: string): Promise<boolean>;
  deleteAllForUser(userId: string): Promise<number>;
  listForUser(userId: string): Promise<PushSubscriptionRecord[]>;
}

function nowIso() {
  return new Date().toISOString();
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : value;
}

class MemoryPushSubscriptionStore implements PushSubscriptionStore {
  private rows = new Map<string, PushSubscriptionRecord>();

  async subscribe(input: PushSubscribeInput): Promise<PushSubscribeResult> {
    const existing = [...this.rows.values()].find((row) => row.endpoint === input.endpoint);
    if (existing && existing.userId !== input.userId) {
      return { ok: false, reason: 'endpoint_owned_by_other_user' };
    }
    const timestamp = nowIso();
    if (existing) {
      existing.p256dh = input.p256dh;
      existing.auth = input.auth;
      existing.userAgent = input.userAgent ?? existing.userAgent;
      existing.updatedAt = timestamp;
      return { ok: true, created: false };
    }
    const row: PushSubscriptionRecord = {
      id: randomUUID(),
      userId: input.userId,
      endpoint: input.endpoint,
      p256dh: input.p256dh,
      auth: input.auth,
      userAgent: input.userAgent ?? null,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    this.rows.set(row.id, row);
    return { ok: true, created: true };
  }

  async unsubscribe(userId: string, endpoint: string) {
    const existing = [...this.rows.values()].find(
      (row) => row.userId === userId && row.endpoint === endpoint,
    );
    if (!existing) return false;
    this.rows.delete(existing.id);
    return true;
  }

  async deleteAllForUser(userId: string) {
    let count = 0;
    for (const [id, row] of this.rows) {
      if (row.userId !== userId) continue;
      this.rows.delete(id);
      count += 1;
    }
    return count;
  }

  async listForUser(userId: string) {
    return [...this.rows.values()].filter((row) => row.userId === userId);
  }
}

class PrismaPushSubscriptionStore implements PushSubscriptionStore {
  constructor(private readonly prisma: PrismaClient) {}

  async subscribe(input: PushSubscribeInput): Promise<PushSubscribeResult> {
    const existing = await this.prisma.pushSubscription.findUnique({
      where: { endpoint: input.endpoint },
    });
    if (existing && existing.userId !== input.userId) {
      return { ok: false, reason: 'endpoint_owned_by_other_user' };
    }
    if (existing) {
      await this.prisma.pushSubscription.update({
        where: { id: existing.id },
        data: {
          p256dh: input.p256dh,
          auth: input.auth,
          userAgent: input.userAgent ?? existing.userAgent,
        },
      });
      return { ok: true, created: false };
    }
    try {
      await this.prisma.pushSubscription.create({
        data: {
          userId: input.userId,
          endpoint: input.endpoint,
          p256dh: input.p256dh,
          auth: input.auth,
          userAgent: input.userAgent ?? null,
        },
      });
      return { ok: true, created: true };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return { ok: false, reason: 'endpoint_owned_by_other_user' };
      }
      throw error;
    }
  }

  async unsubscribe(userId: string, endpoint: string) {
    const result = await this.prisma.pushSubscription.deleteMany({
      where: { userId, endpoint },
    });
    return result.count > 0;
  }

  async deleteAllForUser(userId: string) {
    const result = await this.prisma.pushSubscription.deleteMany({ where: { userId } });
    return result.count;
  }

  async listForUser(userId: string) {
    const rows = await this.prisma.pushSubscription.findMany({ where: { userId } });
    return rows.map((row) => ({
      id: row.id,
      userId: row.userId,
      endpoint: row.endpoint,
      p256dh: row.p256dh,
      auth: row.auth,
      userAgent: row.userAgent,
      createdAt: toIso(row.createdAt),
      updatedAt: toIso(row.updatedAt),
    }));
  }
}

let singleton: PushSubscriptionStore | null = null;

export function getPushSubscriptionStore(): PushSubscriptionStore {
  if (singleton) return singleton;
  if (resolveAuthStoreMode() === 'memory') {
    singleton = new MemoryPushSubscriptionStore();
    return singleton;
  }
  singleton = new PrismaPushSubscriptionStore(new PrismaClient());
  return singleton;
}

export function resetPushSubscriptionStoreForTests(store?: PushSubscriptionStore): void {
  singleton = store ?? null;
}

export function createMemoryPushSubscriptionStore(): PushSubscriptionStore {
  return new MemoryPushSubscriptionStore();
}
