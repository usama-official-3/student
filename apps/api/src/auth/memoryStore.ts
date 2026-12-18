import { newId } from '../lib/crypto.js';
import type { AuthStore } from './store.js';
import { defaultTheme, type StoredTheme } from './themeTypes.js';
import type { OneTimeTokenRecord, RefreshTokenRecord, UserRecord } from './types.js';

export class MemoryAuthStore implements AuthStore {
  users = new Map<string, UserRecord>();
  usersByEmail = new Map<string, string>();
  refresh = new Map<string, RefreshTokenRecord>();
  refreshByHash = new Map<string, string>();
  emailTokens = new Map<string, OneTimeTokenRecord>();
  emailByHash = new Map<string, string>();
  passwordTokens = new Map<string, OneTimeTokenRecord>();
  passwordByHash = new Map<string, string>();
  themes = new Map<string, StoredTheme>();

  clear(): void {
    this.users.clear();
    this.usersByEmail.clear();
    this.refresh.clear();
    this.refreshByHash.clear();
    this.emailTokens.clear();
    this.emailByHash.clear();
    this.passwordTokens.clear();
    this.passwordByHash.clear();
    this.themes.clear();
  }

  async createUser(input: {
    email: string;
    passwordHash: string;
    displayName?: string | null;
  }): Promise<UserRecord> {
    const email = input.email.toLowerCase();
    if (this.usersByEmail.has(email)) {
      throw Object.assign(new Error('Email already registered'), { code: 'CONFLICT' });
    }
    const now = new Date();
    const user: UserRecord = {
      id: newId(),
      email,
      passwordHash: input.passwordHash,
      displayName: input.displayName ?? null,
      emailVerifiedAt: null,
      timezone: 'Asia/Dhaka',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    this.users.set(user.id, user);
    this.usersByEmail.set(email, user.id);
    this.themes.set(user.id, defaultTheme());
    return user;
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const id = this.usersByEmail.get(email.toLowerCase());
    if (!id) return null;
    const user = this.users.get(id) ?? null;
    if (!user || user.deletedAt) return null;
    return user;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    const user = this.users.get(id) ?? null;
    if (!user || user.deletedAt) return null;
    return user;
  }

  async markEmailVerified(userId: string): Promise<UserRecord> {
    const user = await this.findUserById(userId);
    if (!user) throw new Error('User not found');
    user.emailVerifiedAt = new Date();
    user.updatedAt = new Date();
    return user;
  }

  async updateTimezone(userId: string, timezone: string): Promise<UserRecord> {
    const user = await this.findUserById(userId);
    if (!user) throw new Error('User not found');
    user.timezone = timezone;
    user.updatedAt = new Date();
    return user;
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    const user = await this.findUserById(userId);
    if (!user) throw new Error('User not found');
    user.passwordHash = passwordHash;
    user.updatedAt = new Date();
  }

  async softDeleteUser(userId: string): Promise<void> {
    const user = this.users.get(userId);
    if (!user || user.deletedAt) throw new Error('User not found');
    this.usersByEmail.delete(user.email.toLowerCase());
    user.email = `deleted_${userId}@invalid.local`;
    user.displayName = null;
    user.passwordHash = 'deleted';
    user.emailVerifiedAt = null;
    user.deletedAt = new Date();
    user.updatedAt = new Date();
    this.usersByEmail.set(user.email, userId);
  }

  async createRefreshToken(
    input: Omit<RefreshTokenRecord, 'createdAt' | 'revokedAt' | 'replacedBy'> & {
      revokedAt?: Date | null;
      replacedBy?: string | null;
    },
  ): Promise<RefreshTokenRecord> {
    const record: RefreshTokenRecord = {
      ...input,
      revokedAt: input.revokedAt ?? null,
      replacedBy: input.replacedBy ?? null,
      createdAt: new Date(),
    };
    this.refresh.set(record.id, record);
    this.refreshByHash.set(record.tokenHash, record.id);
    return record;
  }

  async findRefreshByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    const id = this.refreshByHash.get(tokenHash);
    if (!id) return null;
    return this.refresh.get(id) ?? null;
  }

  async revokeRefresh(id: string, replacedBy?: string): Promise<void> {
    const record = this.refresh.get(id);
    if (!record) return;
    record.revokedAt = new Date();
    if (replacedBy) record.replacedBy = replacedBy;
  }

  async revokeRefreshFamily(familyId: string): Promise<void> {
    for (const record of this.refresh.values()) {
      if (record.familyId === familyId && !record.revokedAt) {
        record.revokedAt = new Date();
      }
    }
  }

  async revokeAllRefreshForUser(userId: string): Promise<void> {
    for (const record of this.refresh.values()) {
      if (record.userId === userId && !record.revokedAt) {
        record.revokedAt = new Date();
      }
    }
  }

  async invalidateEmailTokensForUser(userId: string): Promise<void> {
    for (const token of this.emailTokens.values()) {
      if (token.userId === userId && !token.usedAt) {
        token.usedAt = new Date();
      }
    }
  }

  async createEmailToken(
    input: Omit<OneTimeTokenRecord, 'createdAt' | 'usedAt'>,
  ): Promise<OneTimeTokenRecord> {
    const record: OneTimeTokenRecord = { ...input, usedAt: null, createdAt: new Date() };
    this.emailTokens.set(record.id, record);
    this.emailByHash.set(record.tokenHash, record.id);
    return record;
  }

  async findEmailTokenByHash(tokenHash: string): Promise<OneTimeTokenRecord | null> {
    const id = this.emailByHash.get(tokenHash);
    if (!id) return null;
    return this.emailTokens.get(id) ?? null;
  }

  async markEmailTokenUsed(id: string): Promise<void> {
    const token = this.emailTokens.get(id);
    if (token) token.usedAt = new Date();
  }

  async invalidatePasswordTokensForUser(userId: string): Promise<void> {
    for (const token of this.passwordTokens.values()) {
      if (token.userId === userId && !token.usedAt) {
        token.usedAt = new Date();
      }
    }
  }

  async createPasswordToken(
    input: Omit<OneTimeTokenRecord, 'createdAt' | 'usedAt'>,
  ): Promise<OneTimeTokenRecord> {
    const record: OneTimeTokenRecord = { ...input, usedAt: null, createdAt: new Date() };
    this.passwordTokens.set(record.id, record);
    this.passwordByHash.set(record.tokenHash, record.id);
    return record;
  }

  async findPasswordTokenByHash(tokenHash: string): Promise<OneTimeTokenRecord | null> {
    const id = this.passwordByHash.get(tokenHash);
    if (!id) return null;
    return this.passwordTokens.get(id) ?? null;
  }

  async markPasswordTokenUsed(id: string): Promise<void> {
    const token = this.passwordTokens.get(id);
    if (token) token.usedAt = new Date();
  }

  async getTheme(userId: string): Promise<StoredTheme> {
    return this.themes.get(userId) ?? defaultTheme();
  }

  async updateTheme(userId: string, theme: StoredTheme): Promise<StoredTheme> {
    this.themes.set(userId, theme);
    return theme;
  }
}
