import { config as loadEnv } from 'dotenv';
import { z } from 'zod';

loadEnv();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string().optional(),
  AUTH_STORE: z.enum(['memory', 'prisma']).optional(),
  JWT_ACCESS_SECRET: z.string().min(32).default('dev-only-access-secret-change-me-32b'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
  COOKIE_SECURE: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  EMAIL_PROVIDER: z.enum(['console', 'resend', 'memory']).default('console'),
  EMAIL_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default('STUDENTOS <noreply@studentos.local>'),
  EMAIL_VERIFY_TTL_HOURS: z.coerce.number().int().positive().default(24),
  PASSWORD_RESET_TTL_MINUTES: z.coerce.number().int().positive().default(60),
  APP_PUBLIC_URL: z.string().default('http://localhost:5173'),
  /** Public base URL of this API (for uploaded asset links). Defaults to localhost:PORT. */
  API_PUBLIC_URL: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  AI_PROVIDER: z.enum(['auto', 'mock', 'gemini']).default('auto'),
  AI_MODEL: z.string().default('gemini-3.8-flash'),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),
  /** Kill switch. Push stays off unless this is exactly "true" and VAPID keys are set. */
  PUSH_ENABLED: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

export const corsOrigins = env.CORS_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export function resolveAuthStoreMode(): 'memory' | 'prisma' {
  if (env.AUTH_STORE) {
    return env.AUTH_STORE;
  }
  if (env.NODE_ENV === 'test') {
    return 'memory';
  }
  if (!env.DATABASE_URL) {
    return 'memory';
  }
  return 'prisma';
}

export const cookieSecure = env.COOKIE_SECURE ?? env.NODE_ENV === 'production';

let pushConfiguredOverride: boolean | null = null;

/** Test-only override. Pass null to restore env-based detection. */
export function setPushConfiguredForTests(value: boolean | null): void {
  pushConfiguredOverride = value;
}

/** True only when the kill switch is on and all VAPID values are present. */
export function isPushConfigured(): boolean {
  if (pushConfiguredOverride !== null) return pushConfiguredOverride;
  return Boolean(
    env.PUSH_ENABLED &&
      env.VAPID_PUBLIC_KEY &&
      env.VAPID_PRIVATE_KEY &&
      env.VAPID_SUBJECT,
  );
}
