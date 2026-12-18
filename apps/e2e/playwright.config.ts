import { defineConfig, devices } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const webPort = Number(process.env.E2E_WEB_PORT ?? 4173);
const apiPort = Number(process.env.E2E_API_PORT ?? 4000);
/** Use localhost so it matches the web bundle default API base (`localhost:4000`). */
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${webPort}`;

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 90_000,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npm run start -w @studentos/api',
      cwd: root,
      url: `http://localhost:${apiPort}/api/v1/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        ...process.env,
        PORT: String(apiPort),
        AUTH_STORE: 'memory',
        EMAIL_PROVIDER: 'memory',
        AI_PROVIDER: 'mock',
        ALLOW_TEST_HELPERS: '1',
        // Keep development so dotenv optional; force helper flags above win.
        NODE_ENV: 'development',
        CORS_ORIGIN: baseURL,
        APP_PUBLIC_URL: baseURL,
        // Prefer CI secret when present so Actions and local e2e stay aligned.
        JWT_ACCESS_SECRET:
          process.env.JWT_ACCESS_SECRET ?? 'e2e-access-secret-at-least-32-chars!!',
      },
    },
    {
      command: `npm run preview -w @studentos/web -- --host localhost --port ${webPort}`,
      cwd: root,
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
