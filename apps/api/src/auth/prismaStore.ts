import { Prisma } from '@prisma/client';
import { getPrisma } from '../db.js';
import { newId } from '../lib/crypto.js';
import type { AuthStore } from './store.js';
import { defaultTheme, normalizeStoredTheme, type StoredTheme } from './themeTypes.js';
import type { OneTimeTokenRecord, RefreshTokenRecord, UserRecord } from './types.js';

function mapUser(row: {
  id: string;
  email: string;
  passwordHash: string;
  displayName: string | null;
  emailVerifiedAt: Date | null;
  timezone: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}): UserRecord {
  return row;
}

export class PrismaAuthStore implements AuthStore {
  private client() {
    const prisma = getPrisma();
    if (!prisma) {
      throw new Error('DATABASE_URL is required for prisma auth store');
    }
    return prisma;
  }

  async createUser(input: {
    email: string;
    passwordHash: string;
    displayName?: string | null;
  }): Promise<UserRecord> {
    const prisma = this.client();
    try {
      const user = await prisma.user.create({
        data: {
          email: input.email.toLowerCase(),
          passwordHash: input.passwordHash,
          displayName: input.displayName ?? null,
          timezone: 'Asia/Dhaka',
          settings: {
            create: {
              gradeScaleJson: {},
              gpaPolicyJson: {},
            },
          },
        },
      });
      return mapUser(user);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw Object.assign(new Error('Email already registered'), { code: 'CONFLICT' });
      }
      throw error;
    }
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const user = await this.client().user.findFirst({
      where: { email: email.toLowerCase(), deletedAt: null },
    });
    return user ? mapUser(user) : null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    const user = await this.client().user.findFirst({ where: { id, deletedAt: null } });
    return user ? mapUser(user) : null;
  }

  async markEmailVerified(userId: string): Promise<UserRecord> {
    const user = await this.client().user.update({
      where: { id: userId },
      data: { emailVerifiedAt: new Date() },
    });
    return mapUser(user);
  }

  async updateTimezone(userId: string, timezone: string): Promise<UserRecord> {
    const user = await this.client().user.update({
      where: { id: userId },
      data: { timezone },
    });
    return mapUser(user);
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.client().user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  }

  async softDeleteUser(userId: string): Promise<void> {
    await this.client().user.update({
      where: { id: userId },
      data: {
        email: `deleted_${userId}@invalid.local`,
        displayName: null,
        passwordHash: 'deleted',
        emailVerifiedAt: null,
        deletedAt: new Date(),
      },
    });
  }

  async createRefreshToken(
    input: Omit<RefreshTokenRecord, 'createdAt' | 'revokedAt' | 'replacedBy'> & {
      revokedAt?: Date | null;
      replacedBy?: string | null;
    },
  ): Promise<RefreshTokenRecord> {
    return this.client().refreshToken.create({
      data: {
        id: input.id,
        userId: input.userId,
        tokenHash: input.tokenHash,
        familyId: input.familyId,
        expiresAt: input.expiresAt,
        userAgent: input.userAgent,
        revokedAt: input.revokedAt ?? null,
        replacedBy: input.replacedBy ?? null,
      },
    });
  }

  async findRefreshByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    return this.client().refreshToken.findFirst({ where: { tokenHash } });
  }

  async revokeRefresh(id: string, replacedBy?: string): Promise<void> {
    await this.client().refreshToken.update({
      where: { id },
      data: { revokedAt: new Date(), replacedBy: replacedBy ?? null },
    });
  }

  async revokeRefreshFamily(familyId: string): Promise<void> {
    await this.client().refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllRefreshForUser(userId: string): Promise<void> {
    await this.client().refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async invalidateEmailTokensForUser(userId: string): Promise<void> {
    await this.client().emailVerificationToken.updateMany({
      where: { userId, usedAt: null },
      data: { usedAt: new Date() },
    });
  }

  async createEmailToken(
    input: Omit<OneTimeTokenRecord, 'createdAt' | 'usedAt'>,
  ): Promise<OneTimeTokenRecord> {
    return this.client().emailVerificationToken.create({
      data: {
        id: input.id ?? newId(),
        userId: input.userId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
      },
    });
  }

  async findEmailTokenByHash(tokenHash: string): Promise<OneTimeTokenRecord | null> {
    return this.client().emailVerificationToken.findFirst({ where: { tokenHash } });
  }

  async markEmailTokenUsed(id: string): Promise<void> {
    await this.client().emailVerificationToken.update({
      where: { id },
      data: { usedAt: new Date() },
    });
  }

  async invalidatePasswordTokensForUser(userId: string): Promise<void> {
    await this.client().passwordResetToken.updateMany({
      where: { userId, usedAt: null },
      data: { usedAt: new Date() },
    });
  }

  async createPasswordToken(
    input: Omit<OneTimeTokenRecord, 'createdAt' | 'usedAt'>,
  ): Promise<OneTimeTokenRecord> {
    return this.client().passwordResetToken.create({
      data: {
        id: input.id ?? newId(),
        userId: input.userId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
      },
    });
  }

  async findPasswordTokenByHash(tokenHash: string): Promise<OneTimeTokenRecord | null> {
    return this.client().passwordResetToken.findFirst({ where: { tokenHash } });
  }

  async markPasswordTokenUsed(id: string): Promise<void> {
    await this.client().passwordResetToken.update({
      where: { id },
      data: { usedAt: new Date() },
    });
  }

  async getTheme(userId: string): Promise<StoredTheme> {
    const settings = await this.client().userSettings.findUnique({ where: { userId } });
    if (!settings) return defaultTheme();
    return normalizeStoredTheme({
      mode: settings.themeMode,
      paletteId: settings.themePaletteId,
      custom: settings.themeCustomJson,
    });
  }

  async updateTheme(userId: string, theme: StoredTheme): Promise<StoredTheme> {
    await this.client().userSettings.upsert({
      where: { userId },
      create: {
        userId,
        gradeScaleJson: {},
        gpaPolicyJson: {},
        themeMode: theme.mode,
        themePaletteId: theme.paletteId,
        themeCustomJson: theme.custom,
      },
      update: {
        themeMode: theme.mode,
        themePaletteId: theme.paletteId,
        themeCustomJson: theme.custom,
      },
    });
    return theme;
  }
}
