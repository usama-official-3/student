import { env, resolveAuthStoreMode } from '../config.js';
import { getPushSubscriptionStore } from '../notifications/pushStore.js';
import { getEmailProvider } from '../email/index.js';
import { newId, randomToken, sha256Hex } from '../lib/crypto.js';
import { signAccessToken } from '../lib/jwt.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { MemoryAuthStore } from './memoryStore.js';
import { PrismaAuthStore } from './prismaStore.js';
import type { AuthStore } from './store.js';
import { toPublicUser, type PublicUser, type UserRecord } from './types.js';

export class AuthError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number,
  ) {
    super(message);
  }
}

let storeSingleton: AuthStore | null = null;
let memoryStore: MemoryAuthStore | null = null;

export function getAuthStore(): AuthStore {
  if (storeSingleton) return storeSingleton;
  if (resolveAuthStoreMode() === 'memory') {
    memoryStore = new MemoryAuthStore();
    storeSingleton = memoryStore;
  } else {
    storeSingleton = new PrismaAuthStore();
  }
  return storeSingleton;
}

export function getMemoryAuthStore(): MemoryAuthStore | null {
  return memoryStore;
}

export function resetAuthStoreForTests(store?: AuthStore): void {
  storeSingleton = store ?? null;
  memoryStore = store instanceof MemoryAuthStore ? store : null;
}

function refreshExpiry(): Date {
  const expires = new Date();
  expires.setDate(expires.getDate() + env.REFRESH_TOKEN_TTL_DAYS);
  return expires;
}

async function issueSession(user: UserRecord, userAgent?: string | null) {
  const accessToken = await signAccessToken({
    sub: user.id,
    email: user.email,
    emailVerified: Boolean(user.emailVerifiedAt),
  });

  const refreshRaw = randomToken(48);
  const familyId = newId();
  const refreshId = newId();
  await getAuthStore().createRefreshToken({
    id: refreshId,
    userId: user.id,
    tokenHash: sha256Hex(refreshRaw),
    familyId,
    expiresAt: refreshExpiry(),
    userAgent: userAgent ?? null,
  });

  const csrfToken = randomToken(24);

  return {
    user: toPublicUser(user),
    accessToken,
    refreshToken: refreshRaw,
    csrfToken,
  };
}

async function sendVerificationEmail(user: UserRecord, rawToken: string) {
  const link = `${env.APP_PUBLIC_URL}/verify-email?token=${encodeURIComponent(rawToken)}`;
  await getEmailProvider().send({
    to: user.email,
    subject: 'Verify your STUDENTOS email',
    text: `Verify your email: ${link}`,
    html: `<p>Welcome to STUDENTOS.</p><p><a href="${link}">Verify your email</a></p><p>Or paste: ${link}</p>`,
  });
}

export async function registerUser(input: {
  email: string;
  password: string;
  displayName?: string;
  userAgent?: string;
}) {
  const store = getAuthStore();
  const passwordHash = await hashPassword(input.password);
  let user: UserRecord;
  try {
    user = await store.createUser({
      email: input.email,
      passwordHash,
      displayName: input.displayName ?? null,
    });
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'CONFLICT') {
      throw new AuthError('Email already registered', 'CONFLICT', 409);
    }
    throw error;
  }

  const rawVerify = randomToken(32);
  await store.invalidateEmailTokensForUser(user.id);
  await store.createEmailToken({
    id: newId(),
    userId: user.id,
    tokenHash: sha256Hex(rawVerify),
    expiresAt: new Date(Date.now() + env.EMAIL_VERIFY_TTL_HOURS * 3600_000),
  });
  await sendVerificationEmail(user, rawVerify);

  return issueSession(user, input.userAgent);
}

export async function loginUser(input: {
  email: string;
  password: string;
  userAgent?: string;
}) {
  const user = await getAuthStore().findUserByEmail(input.email);
  if (!user || !(await verifyPassword(user.passwordHash, input.password))) {
    throw new AuthError('Invalid email or password', 'UNAUTHORIZED', 401);
  }
  return issueSession(user, input.userAgent);
}

export async function refreshSession(rawRefresh: string, userAgent?: string) {
  const store = getAuthStore();
  const existing = await store.findRefreshByHash(sha256Hex(rawRefresh));
  if (!existing) {
    throw new AuthError('Invalid refresh token', 'UNAUTHORIZED', 401);
  }
  if (existing.revokedAt) {
    await store.revokeRefreshFamily(existing.familyId);
    throw new AuthError('Refresh token reuse detected', 'UNAUTHORIZED', 401);
  }
  if (existing.expiresAt.getTime() < Date.now()) {
    throw new AuthError('Refresh token expired', 'UNAUTHORIZED', 401);
  }

  const user = await store.findUserById(existing.userId);
  if (!user) {
    throw new AuthError('Invalid refresh token', 'UNAUTHORIZED', 401);
  }

  const newRaw = randomToken(48);
  const newIdToken = newId();
  await store.createRefreshToken({
    id: newIdToken,
    userId: user.id,
    tokenHash: sha256Hex(newRaw),
    familyId: existing.familyId,
    expiresAt: refreshExpiry(),
    userAgent: userAgent ?? existing.userAgent,
  });
  await store.revokeRefresh(existing.id, newIdToken);

  const accessToken = await signAccessToken({
    sub: user.id,
    email: user.email,
    emailVerified: Boolean(user.emailVerifiedAt),
  });

  return {
    user: toPublicUser(user),
    accessToken,
    refreshToken: newRaw,
    csrfToken: randomToken(24),
  };
}

export async function logoutSession(rawRefresh: string | undefined, pushEndpoint?: string) {
  let userId: string | undefined;
  if (rawRefresh) {
    const store = getAuthStore();
    const existing = await store.findRefreshByHash(sha256Hex(rawRefresh));
    if (existing) {
      userId = existing.userId;
      if (!existing.revokedAt) {
        await store.revokeRefresh(existing.id);
      }
    }
  }
  if (!userId || !pushEndpoint) return;
  try {
    await getPushSubscriptionStore().unsubscribe(userId, pushEndpoint);
  } catch {
    /* Logout must succeed even when push cleanup fails. */
  }
}

export async function getMe(userId: string): Promise<PublicUser> {
  const user = await getAuthStore().findUserById(userId);
  if (!user) {
    throw new AuthError('Unauthorized', 'UNAUTHORIZED', 401);
  }
  return toPublicUser(user);
}

export async function verifyEmail(rawToken: string): Promise<PublicUser> {
  const store = getAuthStore();
  const record = await store.findEmailTokenByHash(sha256Hex(rawToken));
  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    throw new AuthError('Invalid or expired verification token', 'VALIDATION_ERROR', 400);
  }
  await store.markEmailTokenUsed(record.id);
  const user = await store.markEmailVerified(record.userId);
  return toPublicUser(user);
}

export async function resendVerification(userId: string) {
  const store = getAuthStore();
  const user = await store.findUserById(userId);
  if (!user) {
    throw new AuthError('Unauthorized', 'UNAUTHORIZED', 401);
  }
  if (user.emailVerifiedAt) {
    return { sent: false as const, reason: 'already_verified' as const };
  }
  const raw = randomToken(32);
  await store.invalidateEmailTokensForUser(user.id);
  await store.createEmailToken({
    id: newId(),
    userId: user.id,
    tokenHash: sha256Hex(raw),
    expiresAt: new Date(Date.now() + env.EMAIL_VERIFY_TTL_HOURS * 3600_000),
  });
  await sendVerificationEmail(user, raw);
  return { sent: true as const };
}

export async function forgotPassword(email: string) {
  const store = getAuthStore();
  const user = await store.findUserByEmail(email);
  // Always generic — no enumeration
  if (!user) {
    return { ok: true as const };
  }
  const raw = randomToken(32);
  await store.invalidatePasswordTokensForUser(user.id);
  await store.createPasswordToken({
    id: newId(),
    userId: user.id,
    tokenHash: sha256Hex(raw),
    expiresAt: new Date(Date.now() + env.PASSWORD_RESET_TTL_MINUTES * 60_000),
  });
  const link = `${env.APP_PUBLIC_URL}/reset-password?token=${encodeURIComponent(raw)}`;
  await getEmailProvider().send({
    to: user.email,
    subject: 'Reset your STUDENTOS password',
    text: `Reset your password: ${link}`,
    html: `<p><a href="${link}">Reset your password</a></p><p>Or paste: ${link}</p>`,
  });
  return { ok: true as const };
}

export async function resetPassword(rawToken: string, newPassword: string) {
  const store = getAuthStore();
  const record = await store.findPasswordTokenByHash(sha256Hex(rawToken));
  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    throw new AuthError('Invalid or expired reset token', 'VALIDATION_ERROR', 400);
  }
  await store.markPasswordTokenUsed(record.id);
  const passwordHash = await hashPassword(newPassword);
  await store.updatePassword(record.userId, passwordHash);
  await store.revokeAllRefreshForUser(record.userId);
  return { ok: true as const };
}

export async function deleteAccount(userId: string, confirm: string) {
  if (confirm !== 'DELETE') {
    throw new AuthError('Confirmation must be exactly DELETE', 'VALIDATION_ERROR', 400);
  }
  const store = getAuthStore();
  const user = await store.findUserById(userId);
  if (!user) {
    throw new AuthError('Unauthorized', 'UNAUTHORIZED', 401);
  }
  if (!user.emailVerifiedAt) {
    throw new AuthError('Verify your email to perform this action', 'EMAIL_UNVERIFIED', 403);
  }
  await store.revokeAllRefreshForUser(userId);
  await store.invalidateEmailTokensForUser(userId);
  await store.invalidatePasswordTokensForUser(userId);
  try {
    await getPushSubscriptionStore().deleteAllForUser(userId);
  } catch {
    /* Soft-delete still proceeds when push cleanup fails. */
  }
  await store.softDeleteUser(userId);
  return { deleted: true as const };
}
