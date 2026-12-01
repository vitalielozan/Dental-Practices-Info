import { readFile } from 'node:fs/promises';
import { accountMenu, expect, fixturePath, login, registerThroughApi, responseFor, test } from './fixtures.mjs';
import { accounts, origin, syntheticAccount } from './synthetic.mjs';

test('private profile media is normalized, replaced and retained after invalid uploads', async ({ page, playwright }) => {
  await login(page, accounts.patient);
  const avatar = page.getByRole('button', { name: 'Account menu' }).getByRole('img', { name: 'Profile' });
  async function editImage() {
    await accountMenu(page);
    await page.getByRole('button', { name: 'Edit Image' }).click();
    return page.getByRole('dialog');
  }
  let firstImage;
  let currentImage;
  for (const color of ['red', 'blue']) {
    const dialog = await editImage();
    await dialog.locator('input[type=file]').setInputFiles(fixturePath(`${color}.png`));
    const uploaded = responseFor(page, '/api/auth/upload-image');
    await dialog.getByRole('button', { name: 'Upload Image' }).click();
    const result = await uploaded;
    expect(result.status()).toBe(200);
    const { imageUrl } = await result.json();
    expect(imageUrl).toMatch(/^\/api\/auth\/profile-image\/[a-f0-9-]+$/);
    firstImage ??= imageUrl;
    currentImage = imageUrl;
    await expect(dialog).toBeHidden();
    await expect(avatar).toHaveAttribute('src', /^blob:/);
    await expect.poll(() => avatar.evaluate((image) => image.naturalWidth)).toBe(32);
  }
  expect(currentImage).not.toBe(firstImage);
  const previous = await avatar.getAttribute('src');
  const dialog = await editImage();
  const input = dialog.locator('input[type=file]');
  const submit = dialog.getByRole('button', { name: 'Upload Image' });
  await input.setInputFiles({ name: 'unsupported.txt', mimeType: 'text/plain', buffer: Buffer.from('Synthetic text') });
  await expect(dialog.getByRole('alert')).toHaveText(/matching extension/);
  await expect(submit).toBeDisabled();
  const png = await readFile(fixturePath('blue.png'));
  await input.setInputFiles({ name: 'corrupted.png', mimeType: 'image/png', buffer: png.subarray(0, -12) });
  const rejected = responseFor(page, '/api/auth/upload-image');
  await submit.click();
  expect((await rejected).status()).toBe(422);
  await expect(dialog.getByRole('alert')).toHaveText(/image is damaged/i);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(avatar).toHaveAttribute('src', previous);

  const stranger = await playwright.request.newContext({ baseURL: origin });
  try {
    expect((await stranger.get(currentImage)).status()).toBe(401);
    const { token } = await registerThroughApi(stranger, syntheticAccount('qa-media-stranger', 'QA Media Stranger'));
    expect((await stranger.get(currentImage, { headers: { Authorization: `Bearer ${token}` } })).status()).toBe(404);
  } finally {
    await stranger.dispose();
  }
  const retrieval = responseFor(page, currentImage, 'GET');
  await page.reload();
  const image = await retrieval;
  expect(image.status()).toBe(200);
  expect(image.headers()['content-type']).toBe('image/jpeg');
  await expect(avatar).toHaveAttribute('src', /^blob:/);
  await expect.poll(() => avatar.evaluate((element) => element.naturalWidth)).toBe(32);
});
