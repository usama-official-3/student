import { env, resolveAuthStoreMode } from '../config.js';
import { hashPassword } from '../lib/password.js';
import { getAuthStore } from './service.js';

/** Local-only demo account — memory store is empty after every API restart. */
export const DEMO_EMAIL = 'demo@studentos.local';
export const DEMO_PASSWORD = 'LocalVerify123!';

/**
 * Ensures the demo user exists when running the memory auth store in development.
 * Skipped in test/production and when AUTH_STORE=prisma.
 */
export async function ensureDevDemoUser(): Promise<void> {
  if (env.NODE_ENV === 'test' || env.NODE_ENV === 'production') return;
  if (resolveAuthStoreMode() !== 'memory') return;

  const store = getAuthStore();
  const existing = await store.findUserByEmail(DEMO_EMAIL);
  if (existing) {
    if (!existing.emailVerifiedAt) {
      await store.markEmailVerified(existing.id);
    }
    if (existing.timezone !== 'Asia/Dhaka') {
      await store.updateTimezone(existing.id, 'Asia/Dhaka');
    }
    console.log(`Dev demo ready: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
    return;
  }

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const user = await store.createUser({
    email: DEMO_EMAIL,
    passwordHash,
    displayName: 'Demo Student',
  });
  await store.markEmailVerified(user.id);
  await store.updateTimezone(user.id, 'Asia/Dhaka');
  console.log(`Dev demo seeded: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}
