import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const apiBase = process.env.E2E_API_BASE ?? 'http://localhost:4000/api/v1';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

async function expectNoCriticalAxe(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  // Fail CI on critical a11y only (serious color-contrast on marketing chrome is tracked separately).
  const critical = results.violations.filter((v) => v.impact === 'critical');
  expect(critical, JSON.stringify(critical, null, 2)).toEqual([]);
}

/** Drive the premium DatePicker (button + calendar dialog), not a native date input. */
async function pickIsoDate(page: Page, triggerName: string | RegExp, iso: string) {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) throw new Error(`Invalid ISO date: ${iso}`);
  const targetLabel = `${MONTHS[month - 1]} ${year}`;

  await page.getByRole('button', { name: triggerName }).click();
  const dialog = page.getByRole('dialog', { name: 'Choose date' });
  await expect(dialog).toBeVisible();

  for (let i = 0; i < 36; i += 1) {
    const current = ((await dialog.locator('.date-picker-month').textContent()) ?? '').trim();
    if (current === targetLabel) break;
    const [curMonthName, curYearRaw] = current.split(/\s+/);
    const curMonth = MONTHS.indexOf(curMonthName as (typeof MONTHS)[number]);
    const curYear = Number(curYearRaw);
    const curIdx = curYear * 12 + curMonth;
    const targetIdx = year * 12 + (month - 1);
    if (curIdx < targetIdx) {
      await dialog.getByRole('button', { name: 'Next month' }).click();
    } else {
      await dialog.getByRole('button', { name: 'Previous month' }).click();
    }
  }

  await expect(dialog.locator('.date-picker-month')).toHaveText(targetLabel);
  await dialog.getByRole('gridcell', { name: String(day), exact: true }).click();
  await expect(dialog).toBeHidden();
}

test.describe('STUDENTOS Phase 14 smoke', () => {
  test('public landing shows brand and has no critical axe issues', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: /STUDENTOS/i }).first()).toBeVisible();
    await expect(page.getByRole('heading').first()).toBeVisible();
    await expectNoCriticalAxe(page);
  });

  test('login page axe', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
    await expectNoCriticalAxe(page);
  });

  test('register → verify → semester → security export', async ({ page, request }) => {
    const email = `e2e-${Date.now()}@example.com`;
    const password = 'password1234';

    await page.goto('/register');
    await page.getByLabel('Display name').fill('E2E Student');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel(/Password/).fill(password);
    await page.getByRole('button', { name: /create account|register/i }).click();
    await expect(page).toHaveURL(/\/app/);

    // Memory-store helper — more reliable in CI than one-time email token UI races.
    const force = await request.post(`${apiBase}/test/force-verify`, {
      data: { email },
    });
    expect(force.ok()).toBeTruthy();

    // Clear session and sign in again so access JWT has emailVerified=true.
    await page.evaluate(() => sessionStorage.removeItem('studentos.accessToken'));
    await page.context().clearCookies();
    await page.goto('/login');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/app/, { timeout: 20_000 });

    await page.goto('/app/semesters');
    await expect(page.getByRole('heading', { name: 'Your semesters', exact: true })).toBeVisible();
    await page.getByLabel('Name').fill('E2E Fall');
    await pickIsoDate(page, /Start date/i, '2026-09-01');
    await pickIsoDate(page, /End date/i, '2026-12-15');
    await page.getByRole('button', { name: /create semester/i }).click();
    await expect(page.getByText('E2E Fall')).toBeVisible({ timeout: 10_000 });

    await page.goto('/app/security');
    await expect(page.getByRole('heading', { name: /security/i })).toBeVisible();
    await expectNoCriticalAxe(page);

    const exportResponse = page.waitForResponse(
      (res) => res.url().includes('/me/export') && res.request().method() === 'GET',
    );
    await page.getByRole('button', { name: /download export/i }).click();
    const res = await exportResponse;
    expect(res.ok()).toBeTruthy();
    const body = (await res.json()) as { formatVersion?: string };
    expect(body.formatVersion).toBe('studentos_export_v1');
    await expect(page.getByText('Export downloaded.')).toBeVisible();
  });
});
