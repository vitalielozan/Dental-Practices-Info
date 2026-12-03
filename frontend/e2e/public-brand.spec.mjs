import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, registerThroughApi, test } from './fixtures.mjs';
import { password, syntheticAccount } from './synthetic.mjs';

test.use({ initialLocale: null, reducedMotion: 'reduce' });

const viewports = [
  ['1920x1080', 1920, 1080],
  ['desktop', 1440, 900],
  ['1024x768', 1024, 768],
  ['tablet', 768, 1024],
  ['mobile', 390, 844],
  ['360x800', 360, 800],
];

async function assertNoOverflow(page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

for (const [device, width, height] of viewports) {
  test(`DentaFinder public layout at ${width} × ${height}`, async ({ page, practices }) => {
    await page.setViewportSize({ width, height });
    const output = join('visual-evidence.local', 'after', device);
    await mkdir(output, { recursive: true });

    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const routes = [
      ['home', '/', 'Ihre Zahnarztpraxis. Einfach finden.'],
      ['search', '/praxen?zip=54321', 'Zahnarztpraxen finden'],
      ['detail', `/praxis/${practices.search21}`, 'Synthetic Search 21'],
      ['login', '/login', 'Willkommen zurück'],
    ];

    for (const [name, path, title] of routes) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
      await expect(page.locator('html')).toHaveAttribute('lang', 'de');
      await expect(page.getByRole('main')).toHaveCount(1);
      if (name === 'home') {
        await expect(page.getByRole('searchbox').or(page.getByLabel('Ort oder Postleitzahl'))).toBeVisible();
        await expect.poll(() => page.locator('.df-hero-image img').evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
        await expect(page.getByRole('heading', { name: /Synthetic/ }).first()).toBeVisible();
      }
      if (name === 'search') {
        await expect(page.getByText('22 Praxen gefunden')).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Synthetic Search 21' })).toBeVisible();
        const unratedPractice = page.getByRole('article').filter({
          has: page.getByRole('heading', { name: 'Synthetic Search 20', exact: true }),
        });
        const rating = unratedPractice.locator('.df-rating');
        await rating.scrollIntoViewIfNeeded();
        await expect(rating).toHaveText('Noch keine Bewertungen');
        await expect(rating).toBeVisible();
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        expect(await page.locator('.df-practice-card').first().evaluate((card) =>
          Number.parseFloat(getComputedStyle(card).transitionDuration))).toBeLessThan(0.01);
      }
      if (name === 'detail') await expect(page.getByText('4,0 von 5 · 1 Bewertung')).toBeVisible();
      if (name === 'login') await expect(page.getByLabel('E-Mail-Adresse')).toBeVisible();
      await assertNoOverflow(page);
      await page.screenshot({ path: join(output, `${name}.png`), animations: 'disabled' });
      if (name === 'home' && ['desktop', 'tablet', 'mobile'].includes(device)) {
        const ratings = page.locator('main .df-rating');
        for (const rating of await ratings.all()) {
          await rating.scrollIntoViewIfNeeded();
          await expect(rating).not.toHaveText('Bewertungen werden geladen');
        }
        await page.locator('main img').evaluateAll(async (images) => {
          for (const image of images) image.loading = 'eager';
          await Promise.all(images.map((image) => image.decode()));
        });
        await page.screenshot({ path: join(output, 'home-full.png'), animations: 'disabled', fullPage: true });
      }
    }
    expect(errors).toEqual([]);
  });
}

test('German default, keyboard navigation, language selection and password visibility', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  const skip = page.getByRole('link', { name: 'Zum Inhalt springen' });
  await expect(skip).toBeAttached();
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await expect(skip).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();

  const mobile = page.getByRole('button', { name: 'Navigationsmenü' });
  await mobile.focus();
  await page.keyboard.press('Enter');
  await expect(mobile).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(mobile).toHaveAttribute('aria-expanded', 'false');
  await expect(mobile).toBeFocused();

  const theme = page.getByRole('button', { name: 'Dunkles Design' });
  await theme.click();
  await expect(theme).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', 'dark');
  await assertNoOverflow(page);

  await page.goto('/login');
  const language = page.getByRole('button', { name: 'Sprache' });
  await language.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'English' }).press('Enter');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('button', { name: 'Language' })).toBeFocused();
  const field = page.getByLabel('Password', { exact: true });
  await expect(field).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Show password' }).press('Space');
  await expect(field).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Hide password' }).press('Space');
  await expect(field).toHaveAttribute('type', 'password');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
});

test('homepage search, result states and accessible opening-hours dialog', async ({ page, practices }) => {
  await page.goto('/');
  const location = page.getByLabel('Ort oder Postleitzahl');
  await location.fill('QA Berlin');
  await page.getByRole('button', { name: 'Praxen finden', exact: true }).click();
  await expect(page).toHaveURL('/praxen?city=QA+Berlin');
  await expect(page.getByText('22 Praxen gefunden')).toBeVisible();
  await page.goto('/');
  await location.fill('54321');
  await page.getByRole('button', { name: 'Praxen finden', exact: true }).click();
  await expect(page).toHaveURL('/praxen?zip=54321');
  await expect(page.getByText('22 Praxen gefunden')).toBeVisible();

  await page.goto('/praxen?q=NoSuchSyntheticPractice');
  await expect(page.getByText('Keine Praxen entsprechen Ihrer Suche.')).toBeVisible();
  await page.getByRole('link', { name: 'Filter zurücksetzen' }).click();
  await expect(page).toHaveURL('/praxen');

  await page.goto('/praxen?limit=invalid');
  await expect(page.getByRole('alert')).toHaveText('Prüfen Sie Ihre Suchfilter und versuchen Sie es erneut.');

  await page.goto(`/praxis/${practices.search21}`);
  await expect(page.getByRole('link', { name: 'practice@example.test' })).toBeVisible();
  await expect(page.getByText('Synthetic QA service')).toBeVisible();
  await expect(page.getByText('Synthetic QA review.')).toBeVisible();
  const trigger = page.getByRole('button', { name: 'Alle Sprechzeiten ansehen' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Sprechzeiten' });
  await expect(dialog.getByText(/09:00.*17:00/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('favorites from search are reflected in the practice profile', async ({ page, context, practices }) => {
  await registerThroughApi(context.request, syntheticAccount('qa-public-favorite', 'QA Public Favorites'));
  await page.goto('/praxen?q=Synthetic+Search+21');
  const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Synthetic Search 21' }) });
  await card.getByRole('button', { name: 'Zu Favoriten hinzufügen' }).click();
  await expect(card.getByRole('button', { name: 'Aus Favoriten entfernen' })).toHaveAttribute('aria-pressed', 'true');
  await card.getByRole('link', { name: 'Synthetic Search 21' }).click();
  await expect(page).toHaveURL(`/praxis/${practices.search21}`);
  await expect(page.getByRole('button', { name: 'Aus Favoriten entfernen' })).toHaveAttribute('aria-pressed', 'true');
});

test('public information pages and invalid reset render in both languages', async ({ page }) => {
  const routes = ['/about', '/contact', '/faq', '/privacy', '/terms', '/impressum', '/accessibility', '/sitemap',
    '/signup', '/forgot-password', '/reset-password', '/missing-synthetic-route'];
  await page.setViewportSize({ width: 390, height: 844 });
  for (const locale of ['de', 'en']) {
    await page.goto('/');
    if (locale === 'en') {
      await page.getByRole('button', { name: 'Sprache' }).click();
      await page.getByRole('button', { name: 'English' }).click();
    }
    for (const route of routes) {
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(/[a-z]+:[a-z]+/i);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await assertNoOverflow(page);
      if (route === '/reset-password') await expect(page.getByRole('alert')).toBeVisible();
    }
  }
});

test('search skeleton, retry and real results recover after a transient error', async ({ page }) => {
  let release;
  const pending = new Promise((resolve) => { release = resolve; });
  let requestCount = 0;
  await page.route('**/api/praxen/search?**', async (route) => {
    if (++requestCount === 1) {
      await pending;
      await route.fulfill({ status: 503, json: { message: 'Synthetic test response' } });
    } else await route.fallback();
  });
  try {
    await page.goto('/praxen?zip=54321');
    await expect(page.getByRole('status', { name: 'Praxen werden gesucht…' })).toBeVisible();
  } finally {
    release();
  }
  await expect(page.getByRole('alert')).toContainText('Die Praxissuche ist vorübergehend nicht verfügbar.');
  await page.getByRole('button', { name: 'Erneut versuchen' }).click();
  await expect(page.getByText('22 Praxen gefunden')).toBeVisible();
});

test('appointment sign-in returns a patient to the selected practice', async ({ page, practices, request }) => {
  const patient = syntheticAccount('qa-public-request', 'QA Public Request');
  await registerThroughApi(request, patient);
  const profile = `/praxis/${practices.search21}`;
  await page.goto(profile);
  await page.getByRole('link', { name: 'Zur Terminanfrage anmelden' }).click();
  await page.getByLabel('E-Mail-Adresse').fill(patient.email);
  await page.getByLabel('Passwort', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
  await expect(page).toHaveURL(`${profile}#practice-appointment`);
  const form = page.locator('#practice-appointment');
  await expect(form).toBeFocused();
  await expect(form.locator('input[type=datetime-local]')).toBeVisible();
});

test('first visit needs no consent or storage and retires old feature keys', async ({ page, context }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
    await assertNoOverflow(page);
    await page.getByRole('link', { name: 'Datenschutz', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Datenschutzerklärung' })).toBeVisible();
    await page.evaluate(() => {
      for (const key of ['cookieConsent', 'cookiePreferences', 'persist:ui-v2', 'persist:root', 'token']) {
        localStorage.setItem(key, 'synthetic-retired-value');
      }
    });
    await page.reload();
    await expect(page.getByRole('main')).toBeVisible();
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
    await expect(page.getByRole('dialog')).toHaveCount(0);
});
