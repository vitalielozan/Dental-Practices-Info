import { readFile } from 'node:fs/promises';
import axe from 'axe-core';
import { expect, fixturePath, test } from './fixtures.mjs';

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const publicPages = [
  ['home', '/'],
  ['practice search', '/praxen?zip=54321'],
  ['practice profile', ({ search21 }) => `/praxis/${search21}`],
  ['login', '/login'],
  ['registration', '/signup'],
  ['forgot password', '/forgot-password'],
  ['reset password form', `/reset-password#token=${'a'.repeat(64)}`],
];
const privatePages = [
  ['patient dashboard', '/patient-home', 'patient'],
  ['patient appointments', '/patient-appointments', 'patient'],
  ['dentist dashboard', '/dentist-dashboard', 'dentist'],
  ['dentist appointments', '/dentist-appointments', 'dentist'],
  ['account settings', '/dentist-settings', 'dentist'],
];

async function scan(page, locale, dark = false) {
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', locale);
  if (dark) await page.getByRole('button', { name: /Dark mode|Dunkles Design/ }).click();
  await page.waitForLoadState('networkidle');
  await page.evaluate(axe.source);
  const violations = await page.evaluate(async (rules) => {
    const result = await window.axe.run({ runOnly: { type: 'tag', values: rules } });
    return result.violations.map(({ id, nodes }) => ({
      id, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
    }));
  }, tags);
  expect(violations).toEqual([]);
}

for (const locale of ['de', 'en']) {
  test.describe(`axe ${locale}`, () => {
    test.use({ initialLocale: locale, reducedMotion: 'reduce' });
    for (const [label, path, role] of [...publicPages, ...privatePages]) {
      test(label, async ({ page, context, practices }) => {
        if (role) {
          const { sessions } = JSON.parse(await readFile(fixturePath('dashboard-fixtures.json'), 'utf8'));
          await context.addCookies([sessions[`${locale}-${path.slice(1)}`].cookie]);
        }
        await page.goto(typeof path === 'function' ? path(practices) : path);
        await scan(page, locale);
      });
    }

    test('dark practice search at narrow viewport', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto('/praxen?zip=54321');
      await scan(page, locale, true);
    });
  });
}

test('keyboard navigation focuses the new main landmark and restores mobile menu focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const menu = page.getByRole('button', { name: 'Navigation menu' });
  await menu.focus();
  await page.keyboard.press('Space');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await page.keyboard.press('Enter');
  const practices = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Practices' });
  await practices.press('Enter');
  await expect(page).toHaveURL('/praxen');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page).toHaveTitle('Find dental practices | DentaFinder');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  const bounds = await menu.boundingBox();
  expect(Math.min(bounds.width, bounds.height)).toBeGreaterThanOrEqual(24);
});

test('homepage reflows when the browser default text size is doubled', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(page.getByRole('button', { name: 'Find practices' })).toBeVisible();
});
