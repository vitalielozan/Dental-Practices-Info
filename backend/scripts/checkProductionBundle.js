import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/app.js';

process.env.NODE_ENV = 'production';
const server = createApp().listen(0, '127.0.0.1');
await once(server, 'listening');
try {
  const origin = `http://127.0.0.1:${server.address().port}`;
  for (const route of ['/', '/praxen', '/dentist-dashboard', '/reset-password']) {
    const response = await fetch(`${origin}${route}`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /^text\/html/);
    const html = await response.text();
    assert.match(html, /id="root"/);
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
      await script.arrayBuffer();
    }
  }
  const oldUpload = await fetch(`${origin}/uploads/synthetic.jpg`);
  assert.equal(oldUpload.status, 404);
  const protectedRoute = await fetch(`${origin}/api/auth/get-user`);
  assert.equal(protectedRoute.status, 401);
  console.log('Production Express bundle, SPA paths and response policies verified on loopback.');
} finally {
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
    server.closeAllConnections();
  });
}
