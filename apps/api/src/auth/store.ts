import type { OneTimeTokenRecord, RefreshTokenRecord, UserRecord } from './types.js';
import type { StoredTheme } from './themeTypes.js';

export interface AuthStore {
  createUser(input: {
    email: string;
    passwordHash: string;
    displayName?: string | null;
  }): Promise<UserRecord>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  markEmailVerified(userId: string): Promise<UserRecord>;
  updateTimezone(userId: string, timezone: string): Promise<UserRecord>;
  updatePassword(userId: string, passwordHash: string): Promise<void>;
  softDeleteUser(userId: string): Promise<void>;

  createRefreshToken(
    input: Omit<RefreshTokenRecord, 'createdAt' | 'revokedAt' | 'replacedBy'> & {
      revokedAt?: Date | null;
      replacedBy?: string | null;
    },
  ): Promise<RefreshTokenRecord>;
  findRefreshByHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
  revokeRefresh(id: string, replacedBy?: string): Promise<void>;
  revokeRefreshFamily(familyId: string): Promise<void>;
  revokeAllRefreshForUser(userId: string): Promise<void>;

  invalidateEmailTokensForUser(userId: string): Promise<void>;
  createEmailToken(input: Omit<OneTimeTokenRecord, 'createdAt' | 'usedAt'>): Promise<OneTimeTokenRecord>;
  findEmailTokenByHash(tokenHash: string): Promise<OneTimeTokenRecord | null>;
  markEmailTokenUsed(id: string): Promise<void>;

  invalidatePasswordTokensForUser(userId: string): Promise<void>;
  createPasswordToken(
    input: Omit<OneTimeTokenRecord, 'createdAt' | 'usedAt'>,
  ): Promise<OneTimeTokenRecord>;
  findPasswordTokenByHash(tokenHash: string): Promise<OneTimeTokenRecord | null>;
  markPasswordTokenUsed(id: string): Promise<void>;

  getTheme(userId: string): Promise<StoredTheme>;
  updateTheme(userId: string, theme: StoredTheme): Promise<StoredTheme>;
}
