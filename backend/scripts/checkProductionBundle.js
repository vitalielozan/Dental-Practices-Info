import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/app.js';

process.env.NODE_ENV = 'production';
process.env.APP_PUBLIC_URL = 'https://portfolio.example.test';
const server = createApp().listen(0, '127.0.0.1');
await once(server, 'listening');
try {
  const origin = `http://127.0.0.1:${server.address().port}`;
  for (const route of ['/', '/praxen', '/dentist-dashboard', '/reset-password']) {
    const response = await fetch(`${origin}${route}`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('strict-transport-security'), 'max-age=31536000');
    assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
    assert.match(response.headers.get('content-type'), /^text\/html/);
    const html = await response.text();
    assert.match(html, /id="root"/);
    assert.match(html, /data-public-demo="true"/);
    if (route === '/reset-password') {
      assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
      assert.equal(response.headers.get('cache-control'), 'no-store');
    }
    if (route === '/') {
      const asset = html.match(/src="(\/assets\/[^"]+\.js)"/)?.[1];
      assert.ok(asset, 'The built HTML must link to a compiled script');
      const script = await fetch(`${origin}${asset}`);
      assert.equal(script.status, 200);
      assert.match(script.headers.get('content-type'), /javascript/);
      assert.match(script.headers.get('cache-control'), /immutable/);
      const source = await script.text();
      assert.doesNotMatch(source, /__VITE_PRELOAD__/);
      const uncompressed = await fetch(`${origin}${asset}`, { headers: { 'Accept-Encoding': 'identity' } });
      assert.equal(source, await uncompressed.text());
    }
  }
  const oldUpload = await fetch(`${origin}/uploads/synthetic.jpg`);
  assert.equal(oldUpload.status, 404);
  const protectedRoute = await fetch(`${origin}/api/auth/get-user`);
  assert.equal(protectedRoute.status, 403);
  for (const route of ['/api/auth/register', '/api/auth/forgot-password', '/api/appointments']) {
    const response = await fetch(`${origin}${route}`, { method: 'POST' });
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal((await response.json()).code, 'DEMO_READ_ONLY');
  }
  console.log('Production Express bundle, SPA paths and response policies verified on loopback.');
} finally {
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
    server.closeAllConnections();
  });
}
