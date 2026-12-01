import { readFile } from 'node:fs/promises';
import { assertNoAuthStorage, expect, fixturePath, login, responseFor, test } from './fixtures.mjs';
import { accounts, origin, password } from './synthetic.mjs';

test('controlled reset email works once, invalidates the signed-in session and changes the password', async ({ page, context }) => {
  const updatedPassword = 'Synthetic-Replaced!27';
  await login(page, accounts.reset);
  const forgot = await context.newPage();
  await forgot.goto('/forgot-password');
  let publicMessage;
  for (const email of ['qa-no-account@example.test', accounts.reset.email]) {
    await forgot.getByLabel('Email Address').fill(email);
    const request = responseFor(forgot, '/api/auth/forgot-password');
    await forgot.getByRole('button', { name: 'Send Reset Link' }).click();
    const response = await request;
    expect(response.status()).toBe(202);
    const body = await response.json();
    publicMessage ??= body;
    expect(body).toEqual(publicMessage);
    await expect(forgot.getByRole('status')).toHaveText('If an account exists, a reset link will be sent.');
  }
  await forgot.close();
  let href;
  await expect.poll(async () => {
    try {
      href = await readFile(fixturePath('reset-link.txt'), 'utf8');
      return href.length > 0;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      return false;
    }
  }).toBe(true);
  const address = new URL(href);
  const resetToken = new URLSearchParams(address.hash.slice(1)).get('token');
  expect(address.origin).toBe(origin);
  expect(address.pathname).toBe('/reset-password');
  expect(/^[a-f0-9]{64}$/.test(resetToken ?? '')).toBe(true);
  const submit = async () => {
    const reset = await context.newPage();
    await reset.goto(href);
    await expect(reset).toHaveURL('/reset-password');
    await assertNoAuthStorage(reset, [resetToken]);
    await reset.getByLabel('New Password', { exact: true }).fill(updatedPassword);
    await reset.getByLabel('Confirm Password').fill(updatedPassword);
    const response = responseFor(reset, '/api/auth/reset-password');
    await reset.getByRole('button', { name: 'Reset Password', exact: true }).click();
    return { reset, status: (await response).status() };
  };
  const successful = await submit();
  expect(successful.status).toBe(200);
  await expect(successful.reset.getByRole('status')).toHaveText('Your password was reset. Sign in with your new password.');
  await successful.reset.close();
  const restoring = responseFor(page, '/api/auth/refresh');
  await page.reload();
  expect((await restoring).status()).toBe(401);
  await expect(page).toHaveURL('/login');
  const reused = await submit();
  expect(reused.status).toBe(400);
  await expect(reused.reset.getByRole('alert')).toContainText('This reset link is invalid or has expired');
  await login(page, accounts.reset, password, 401);
  await login(page, accounts.reset, updatedPassword);
});
