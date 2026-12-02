import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test as base, expect } from '@playwright/test';
import { origin, password } from './synthetic.mjs';

export const sessionHeaders = { Origin: origin, 'X-Session-Request': '1' };

export function fixturePath(name) {
  return join(process.env.DENTAL_E2E_FIXTURES, name);
}

export const test = base.extend({
  initialLocale: ['en', { option: true }],
  showCookieConsent: [false, { option: true }],
  // Playwright requires destructuring even when a fixture has no dependencies.
  // eslint-disable-next-line no-empty-pattern
  practices: async ({}, use) => {
    await use(JSON.parse(await readFile(fixturePath('fixtures.json'), 'utf8')));
  },
  page: async ({ page, context, initialLocale, showCookieConsent }, use) => {
    await context.route('**/*', (route) => new URL(route.request().url()).origin === origin
      ? route.continue() : route.abort());
    await context.addInitScript(({ locale, showConsent }) => {
      if (!showConsent) localStorage.setItem('cookieConsent', 'necessary');
      if (locale && !localStorage.getItem('locale')) localStorage.setItem('locale', locale);
    }, { locale: initialLocale, showConsent: showCookieConsent });
    await use(page);
  },
});
export { expect };

export function responseFor(page, path, method = 'POST') {
  return page.waitForResponse((response) =>
    new URL(response.url()).pathname === path && response.request().method() === method);
}

export async function login(page, account, value = password, status = 200) {
  await page.goto('/login');
  await page.getByLabel('Email Address').fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill(value);
  const pending = responseFor(page, '/api/auth/login');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  const response = await pending;
  expect(response.status()).toBe(status);
  if (status === 200) await expect(page).toHaveURL(account.role === 'dentist' ? '/dentist-dashboard' : '/patient-home');
  else await expect(page.getByText('Invalid credentials')).toBeVisible();
  return response;
}

export async function accountMenu(page) {
  const mobile = page.getByRole('button', { name: /Navigation menu|Navigationsmenü/ });
  if (await mobile.isVisible() && await mobile.getAttribute('aria-expanded') === 'false') await mobile.click();
  const account = page.getByRole('button', { name: /Account menu|Kontomenü/ });
  if (await account.getAttribute('aria-expanded') === 'false') await account.click();
  await expect(account).toHaveAttribute('aria-expanded', 'true');
}

export async function registerThroughApi(request, account) {
  const response = await request.post('/api/auth/register', {
    headers: sessionHeaders, data: { ...account, password },
  });
  expect(response.status()).toBe(201);
  return response.json();
}

export async function refreshCookie(context) {
  const cookie = (await context.cookies(`${origin}/api/auth/refresh`)).find(({ name }) => name === 'dental_refresh');
  expect(Boolean(cookie)).toBe(true);
  return cookie;
}

export async function assertNoAuthStorage(page, secretValues = []) {
  const data = await page.evaluate(() => ({
    local: Object.keys(localStorage), session: Object.keys(sessionStorage),
    content: JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage), document.cookie]),
  }));
  expect(data.local.filter((key) => !['persist:ui-v2', 'locale', 'cookieConsent', 'cookiePreferences'].includes(key))).toEqual([]);
  expect(data.session).toEqual([]);
  expect(/eyJ[\w-]+\.[\w-]+\.[\w-]+|dental_refresh|accessToken|resetToken/i.test(data.content)).toBe(false);
  for (const secret of secretValues) expect(data.content.includes(secret)).toBe(false);
}

export function berlinAppointmentTime(days = 8) {
  const date = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date(Date.now() + days * 86_400_000));
  return `${date}T11:30`;
}
