import { accountMenu, assertNoAuthStorage, expect, login, refreshCookie, registerThroughApi,
  responseFor, sessionHeaders, test } from './fixtures.mjs';
import { accounts, origin, password, syntheticAccount } from './synthetic.mjs';

test('patient registration, login, reload, logout and protected navigation', async ({ page, context }) => {
  const patient = syntheticAccount('qa-browser-registration', 'QA Browser Registration');
  await page.goto('/patient-appointments');
  await expect(page).toHaveURL('/login');
  await page.getByRole('link', { name: 'Register' }).click();
  await page.getByLabel('Full Name').fill(patient.fullName);
  await page.getByLabel('Email Address').fill(patient.email);
  await page.getByLabel('Account Type').selectOption('patient');
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm Password').fill(password);
  const registering = responseFor(page, '/api/auth/register');
  await page.getByRole('button', { name: 'REGISTER', exact: true }).click();
  expect((await registering).status()).toBe(201);
  await expect(page).toHaveURL('/patient-home');
  await accountMenu(page);
  await page.getByRole('navigation').getByRole('link', { name: 'My Appointments' }).click();
  await expect(page.getByRole('heading', { name: 'My Appointments' })).toBeVisible();

  const restoring = responseFor(page, '/api/auth/refresh');
  await page.reload();
  const refreshed = await restoring;
  expect(refreshed.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'My Appointments' })).toBeVisible();
  const cookie = await refreshCookie(context);
  expect({ domain: cookie.domain, httpOnly: cookie.httpOnly, path: cookie.path, sameSite: cookie.sameSite, secure: cookie.secure })
    .toEqual({ domain: '127.0.0.1', httpOnly: true, path: '/api/auth', sameSite: 'Strict', secure: false });
  expect(cookie.expires).toBeGreaterThan(Date.now() / 1000);
  await assertNoAuthStorage(page, [(await refreshed.json()).token, cookie.value]);

  await accountMenu(page);
  const ending = responseFor(page, '/api/auth/logout');
  await page.getByRole('link', { name: 'Logout' }).click();
  expect((await ending).status()).toBe(204);
  await expect(page).toHaveURL('/');
  expect((await context.cookies(`${origin}/api/auth`)).some(({ name }) => name === cookie.name)).toBe(false);
  await page.goto('/patient-home');
  await expect(page).toHaveURL('/login');
  await login(page, patient, 'Synthetic-Wrong!26', 401);
  await login(page, patient);
});

test('a session revoked by a separate client cannot restore a protected page', async ({ page, context, playwright }) => {
  await registerThroughApi(context.request, syntheticAccount('qa-revocation', 'QA Revocation'));
  await page.goto('/patient-appointments');
  await expect(page.getByRole('heading', { name: 'My Appointments' })).toBeVisible();
  const cookie = await refreshCookie(context);
  const client = await playwright.request.newContext({ baseURL: origin });
  try {
    const revoked = await client.post('/api/auth/logout', {
      headers: { ...sessionHeaders, Cookie: `${cookie.name}=${cookie.value}` },
    });
    expect(revoked.status()).toBe(204);
  } finally {
    await client.dispose();
  }
  expect((await refreshCookie(context)).value === cookie.value).toBe(true);
  const restoring = responseFor(page, '/api/auth/refresh');
  await page.reload();
  expect((await restoring).status()).toBe(401);
  await expect(page).toHaveURL('/login');
});

test('two tabs coordinate session restoration through Web Locks and sync account changes and logout', async ({ page, context }) => {
  await registerThroughApi(context.request, syntheticAccount('qa-tab-original', 'QA First Tab Account'));
  await page.goto('/patient-appointments');
  await expect(page.getByRole('heading', { name: 'My Appointments' })).toBeVisible();
  expect(await page.evaluate(() => typeof navigator.locks?.request)).toBe('function');
  expect(await page.evaluate(() => typeof BroadcastChannel)).toBe('function');
  const second = await context.newPage();
  await page.evaluate(() => new Promise((acquired) => {
    void navigator.locks.request('dental-session', () => new Promise((release) => {
      window.releaseTestLock = release;
      acquired();
    }));
  }));
  const restoring = responseFor(second, '/api/auth/refresh');
  try {
    await second.goto('/patient-appointments');
    await expect.poll(() => page.evaluate(async () =>
      (await navigator.locks.query()).pending.some(({ name }) => name === 'dental-session'))).toBe(true);
  } finally {
    await page.evaluate(() => window.releaseTestLock());
  }
  expect((await restoring).status()).toBe(200);
  await expect(second.getByRole('heading', { name: 'My Appointments' })).toBeVisible();
  await login(page, accounts.tabs);
  await expect(second).toHaveURL('/login');
  await second.goto('/patient-appointments');
  await expect(second.getByRole('heading', { name: 'My Appointments' })).toBeVisible();
  await accountMenu(second);
  await expect(second.getByRole('navigation', { name: 'Main navigation' })
    .getByText(accounts.tabs.fullName, { exact: true })).toBeVisible();
  await accountMenu(page);
  await page.getByRole('link', { name: 'Logout' }).click();
  await expect(page).toHaveURL('/');
  await expect(second).toHaveURL('/login');
});

test('two browser pages present the same refresh cookie concurrently and recover from a real conflict', async ({ page, context }) => {
  await registerThroughApi(context.request, syntheticAccount('qa-refresh-race', 'QA Refresh Race'));
  const second = await context.newPage();
  for (const tab of [page, second]) {
    await tab.goto('/patient-appointments');
    await expect(tab.getByRole('heading', { name: 'My Appointments' })).toBeVisible();
  }
  const refresh = '**/api/auth/refresh';
  const ready = Promise.withResolvers();
  const captured = [];
  const forward = async (route) => {
    const headers = await route.request().allHeaders();
    captured.push(headers.cookie);
    if (captured.length === 2) ready.resolve();
    await ready.promise;
    await route.fulfill({ response: await route.fetch({ headers, maxRedirects: 0 }) });
  };
  await Promise.all([page.route(refresh, forward), second.route(refresh, forward)]);
  const statuses = await Promise.all([page, second].map((tab) => tab.evaluate(async () => {
    const response = await fetch('/api/auth/refresh', { method: 'POST', headers: { 'X-Session-Request': '1' } });
    return response.status;
  })));
  expect(Boolean(captured[0]) && captured[0] === captured[1]).toBe(true);
  expect(statuses.sort()).toEqual([200, 409]);
  await Promise.all([page.unroute(refresh, forward), second.unroute(refresh, forward)]);
  await Promise.all([page.reload(), second.reload()]);
  for (const tab of [page, second]) await expect(tab.getByRole('heading', { name: 'My Appointments' })).toBeVisible();
});

test('the app retries a real refresh conflict after another tab has rotated the cookie', async ({ page, context, playwright }) => {
  await registerThroughApi(context.request, syntheticAccount('qa-refresh-retry', 'QA Refresh Retry'));
  const second = await context.newPage();
  await second.goto('/patient-appointments');
  await expect(second.getByRole('heading', { name: 'My Appointments' })).toBeVisible();
  const stale = await refreshCookie(context);
  const client = await playwright.request.newContext({ baseURL: origin });
  const responses = [];
  page.on('response', (response) => {
    if (new URL(response.url()).pathname === '/api/auth/refresh') responses.push(response.status());
  });
  try {
    await page.route('**/api/auth/refresh', async (route) => {
      const rotated = await second.evaluate(async () => {
        const response = await fetch('/api/auth/refresh', { method: 'POST', headers: { 'X-Session-Request': '1' } });
        return response.status;
      });
      expect(rotated).toBe(200);
      const conflict = await client.post('/api/auth/refresh', {
        headers: { ...sessionHeaders, Cookie: `${stale.name}=${stale.value}` },
      });
      await route.fulfill({ response: conflict });
    }, { times: 1 });
    await page.goto('/patient-appointments');
    await expect(page.getByRole('heading', { name: 'My Appointments' })).toBeVisible();
    expect(responses).toEqual([409, 200]);
    expect((await refreshCookie(context)).value === stale.value).toBe(false);
  } finally {
    await client.dispose();
  }
});
