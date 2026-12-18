import { expect, test } from '@playwright/test';

test.describe('StudentOS PWA checks', () => {
  test('manifest, icons, offline page, and service worker are available', async ({ page }) => {
    await page.goto('/');

    const manifestLink = page.locator('link[rel="manifest"]');
    await expect(manifestLink).toHaveCount(1);
    const manifestHref = await manifestLink.getAttribute('href');
    expect(manifestHref).toBeTruthy();

    const manifest = await page.request.get(manifestHref!);
    expect(manifest.ok()).toBeTruthy();
    const body = await manifest.json();
    expect(body.name).toBe('StudentOS');
    expect(body.display).toBe('standalone');
    expect(body.theme_color).toBe('#0d9488');
    expect(Array.isArray(body.icons)).toBeTruthy();
    expect(body.icons.length).toBeGreaterThan(0);

    for (const icon of body.icons) {
      const res = await page.request.get(new URL(icon.src, page.url()).toString());
      expect(res.ok(), icon.src).toBeTruthy();
    }

    const offline = await page.request.get('/offline.html');
    expect(offline.ok()).toBeTruthy();
    expect(await offline.text()).toContain('You are offline');

    await page.waitForFunction(async () => {
      const regs = await navigator.serviceWorker.getRegistrations();
      return regs.length > 0;
    });
    const swProbe = await page.evaluate(async () => {
      const regs = await navigator.serviceWorker.getRegistrations();
      const scriptURL = regs[0]?.active?.scriptURL ?? regs[0]?.installing?.scriptURL ?? null;
      const sw = await fetch('/sw.js');
      const text = await sw.text();
      return {
        scriptURL,
        hasPushHandlers: text.includes('push-handlers'),
        hasSkipWaitingGate: text.includes('SKIP_WAITING'),
        hasNetworkOnly: text.includes('NetworkOnly'),
      };
    });
    expect(swProbe.scriptURL).toContain('/sw.js');
    expect(swProbe.hasPushHandlers).toBeTruthy();
    expect(swProbe.hasSkipWaitingGate).toBeTruthy();
    expect(swProbe.hasNetworkOnly).toBeTruthy();
  });

  test('security page exposes honest push settings after register', async ({ page }) => {
    const email = `pwa-${Date.now()}@example.com`;
    const password = 'password1234';
    await page.goto('/register');
    await page.getByLabel('Display name').fill('PWA Student');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel(/Password/).fill(password);
    await page.getByRole('button', { name: /create account|register/i }).click();
    await expect(page).toHaveURL(/\/app/);

    await page.goto('/app/security');
    await expect(page.getByRole('heading', { name: /^Security/i })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator('#push-settings-title')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('[data-push-status]')).toBeVisible();
    await expect(page.getByRole('button', { name: /Enable on this browser/i })).toBeDisabled();
  });
});

