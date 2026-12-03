import { readFile } from 'node:fs/promises';
import { expect, fixturePath, registerThroughApi, test } from './fixtures.mjs';
import { origin, syntheticAccount } from './synthetic.mjs';

test('initial HTML has trusted repeatable metadata without client rendering', async ({ request }) => {
  for (const [path, title] of [
    ['/', 'DentaFinder'], ['/praxen', 'Zahnarztpraxen finden | DentaFinder'],
    ['/about', 'Über DentaFinder | DentaFinder'], ['/faq', 'Häufige Fragen | DentaFinder'],
  ]) {
    const response = await request.get(path, { headers: {
      Host: 'alternate.example.test', 'X-Forwarded-Host': 'forwarded.example.test',
    } });
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain('<html lang="de"');
    expect(html).toContain(`<title>${title}</title>`);
    expect(html).toContain(`rel="canonical" href="${origin}${path}"`);
    expect(html).toContain(`property="og:url" content="${origin}${path}"`);
    expect(html).toMatch(/name="description" content="[^"]+"/);
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).not.toContain('example.test');
    expect(html).not.toContain('hreflang');
    expect(response.headers()['x-robots-tag']).toBe('index, follow');
  }
  const search = await request.get('/praxen?q=synthetic-query-canary');
  expect(search.headers()).toMatchObject({ 'x-robots-tag': 'noindex, follow', 'cache-control': 'no-store' });
  const html = await search.text();
  expect(html).toContain(`rel="canonical" href="${origin}/praxen"`);
  expect(html).not.toContain('synthetic-query-canary');
});

test('public sitemap contains stable pages and excludes all synthetic profiles and private routes', async ({ request, practices }) => {
  const robots = await request.get('/robots.txt');
  expect(await robots.text()).toBe(`User-agent: *\nDisallow:\nSitemap: ${origin}/sitemap.xml\n`);
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.headers()['content-type']).toContain('application/xml');
  expect(sitemap.headers()['cache-control']).toBe('public, max-age=300');
  const xml = await sitemap.text();
  expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
  expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, loc]) => loc)).toEqual(
    ['/', '/praxen', '/about', '/faq', '/accessibility', '/sitemap'].map((path) => origin + path),
  );
  const active = await request.get(`/praxis/${practices.search21}`);
  expect(active.status()).toBe(200);
  expect(active.headers()['x-robots-tag']).toBe('noindex, follow');
  const archived = await request.get(`/praxis/${practices.retired}`);
  expect(archived.status()).toBe(404);
  expect(archived.headers()['x-robots-tag']).toBe('noindex, nofollow');
  expect(await archived.text()).not.toContain('Synthetic Retired');
});

test('practice metadata escapes markup and serializes JSON-LD safely', async ({ request }) => {
  const account = await registerThroughApi(request, syntheticAccount('qa-seo-metadata', 'Synthetic Metadata', 'dentist'));
  const title = 'QA & "</script><em id="metadata-canary">"';
  const response = await request.post('/api/praxen', {
    headers: { Authorization: `Bearer ${account.token}` },
    data: {
      title, location: 'QA Metadata', workingHours: [{ day: 'Montag', open: '09:00', close: '17:00' }],
      praxis: { address: [{ street: 'QA Street', hausNr: '1', city: 'QA Metadata', zip: '12340' }],
        contactEmail: 'synthetic-metadata@example.test', contactPhone: '00000000' },
    },
  });
  expect(response.status()).toBe(201);
  const { _id } = await response.json();
  const profile = await request.get(`/praxis/${_id}`);
  const html = await profile.text();
  expect(html).toContain('QA &amp; &quot;&lt;/script&gt;&lt;em');
  expect(html).not.toContain('<em id="metadata-canary">');
  expect(html).not.toContain('synthetic-metadata@example.test');
  const [, json] = html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/);
  expect(json).not.toContain('<');
  expect(JSON.parse(json).itemListElement.at(-1)).toMatchObject({ position: 3, name: title, item: `${origin}/praxis/${_id}` });
  const home = await request.get('/');
  const [, site] = (await home.text()).match(/<script type="application\/ld\+json">([^]*?)<\/script>/);
  expect(JSON.parse(site)).toMatchObject({ '@type': 'WebSite', name: 'DentaFinder', url: `${origin}/` });
});

test('headers prevent private caching and static variants negotiate public cache safely', async ({ request }) => {
  for (const path of ['/login', '/signup', '/forgot-password', '/reset-password?opaque=synthetic',
    '/patient-settings', '/dentist-dashboard', '/impressum', '/api/auth/get-user', '/api/praxen',
    '/api/auth/profile-image/synthetic.jpg', '/uploads/synthetic.jpg', '/temporary-test-page']) {
    const response = await request.get(path);
    expect(response.headers()).toMatchObject({
      'x-robots-tag': 'noindex, nofollow', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY',
    });
    expect(response.headers()['x-powered-by']).toBeUndefined();
    expect((await response.text())).not.toContain('rel="canonical"');
  }
  const home = await request.get('/');
  const headers = home.headers();
  expect(headers['cache-control']).toBe('no-cache');
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(headers['content-security-policy']).not.toContain('unsafe-');
  expect(headers['permissions-policy']).toContain('camera=()');
  expect(headers['strict-transport-security']).toBeUndefined();
  const [, url] = (await home.text()).match(/src="(\/assets\/[^"]+\.js)"/);
  let original;
  for (const encoding of ['identity', 'gzip', 'br']) {
    const asset = await request.get(url, { headers: { 'Accept-Encoding': encoding } });
    expect(asset.status()).toBe(200);
    expect(asset.headers()['cache-control']).toBe('public, max-age=31536000, immutable');
    expect(asset.headers().vary).toContain('Accept-Encoding');
    expect(asset.headers()['content-encoding']).toBe(encoding === 'identity' ? undefined : encoding);
    const body = await asset.text();
    original ??= body;
    expect(body).toBe(original);
  }
  expect((await request.get(`${url}.br`)).status()).toBe(404);
  expect((await request.get('/index.html')).status()).toBe(404);
});

test('public showcase displays examples with interactive account and request paths disabled', async ({ browser, practices }) => {
  const demo = await readFile(fixturePath('demo-origin.txt'), 'utf8');
  const context = await browser.newContext();
  try {
    await context.route('**/*', (route) => new URL(route.request().url()).origin === demo ? route.continue() : route.abort());
    const page = await context.newPage();
    const securityErrors = [];
    page.on('console', (message) => {
      if (message.text().includes('Content Security Policy')) securityErrors.push(message.text());
    });
    await page.goto(`${demo}/praxis/${practices.search21}`);
    await expect(page.getByRole('heading', { name: 'Synthetic Search 21' })).toBeVisible();
    await expect(page.getByText('Terminanfragen sind hier deaktiviert.', { exact: false })).toBeVisible();
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    const submit = await context.request.post(`${demo}/api/appointments`, { data: { date: 'synthetic' } });
    expect(submit.status()).toBe(403);
    expect((await submit.json()).code).toBe('DEMO_READ_ONLY');
    await page.goto(`${demo}/signup`);
    await expect(page.getByRole('heading', { name: 'Über DentaFinder' })).toBeVisible();
    await expect(page.getByRole('textbox')).toHaveCount(0);
    expect(await context.cookies()).toEqual([]);
    expect(securityErrors).toEqual([]);
  } finally {
    await context.close();
  }
});
