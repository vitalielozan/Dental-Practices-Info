import assert from 'node:assert/strict';
import { once } from 'node:events';
import { setTimeout } from 'node:timers/promises';
import test from 'node:test';
import express from 'express';
import { passwordResetConfig } from '../src/config/passwordResetConfig.js';
import User from '../src/models/User.js';
import { createAuthRouter } from '../src/routes/authRouter.js';
import { createResendProvider } from '../src/services/emailProvider.js';
import { requestPasswordReset } from '../src/services/passwordResetService.js';
import { hashResetToken } from '../src/services/resetTokens.js';
import { createTestEmailAdapter, linkFromEmail } from './helpers/resetEmail.js';

const origin = 'http://localhost:3000';
const config = { minutes: 15, origin };
const email = 'synthetic@example.test';

async function setup(t, testSend, overrides = {}) {
  const env = { NODE_ENV: 'test', PASSWORD_RESET_ENABLED: 'true', EMAIL_PROVIDER: 'test', APP_PUBLIC_URL: origin, ...overrides };
  const prior = Object.fromEntries(Object.keys(env).map((key) => [key, process.env[key]]));
  Object.assign(process.env, env);
  t.after(() => {
    for (const [key, value] of Object.entries(prior)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  const app = express();
  app.use(express.json());
  app.use('/api/auth', createAuthRouter({ passwordReset: { testSend } }));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return async (route, body) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/${route}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-Host': 'untrusted.example.test' },
      body: JSON.stringify(body), signal: AbortSignal.timeout(3000),
    });
    return { status: response.status, cache: response.headers.get('cache-control'), body: await response.json() };
  };
}

test('reset configuration requires trusted URL, bounded expiry and complete provider settings', () => {
  const env = { NODE_ENV: 'production', PASSWORD_RESET_ENABLED: 'true', EMAIL_PROVIDER: 'resend',
    APP_PUBLIC_URL: 'https://app.example.test', EMAIL_FROM: email, RESEND_API_KEY: 're_synthetic' };
  assert.equal(passwordResetConfig(env).origin, env.APP_PUBLIC_URL);
  for (const invalid of [{ APP_PUBLIC_URL: 'http://localhost:3000' }, { APP_PUBLIC_URL: 'https://app.example.test/?next=evil' },
    { APP_PUBLIC_URL: 'https://user@app.example.test' }, { RESEND_API_KEY: '' }, { EMAIL_FROM: 'invalid' },
    { PASSWORD_RESET_MINUTES: '31' }, { PASSWORD_RESET_ENABLED: 'false' }, { EMAIL_PROVIDER: 'test' }, { NODE_ENV: 'test' }]) {
    assert.equal(passwordResetConfig({ ...env, ...invalid }), null);
  }
});

test('Resend provider sends both template variants and sanitizes provider exceptions', async () => {
  const item = { to: email, subject: 'Reset', html: '<p>Reset</p>', text: 'Reset' };
  const sender = createResendProvider({ key: 'synthetic', from: 'sender@example.test' }, async (url, options) => {
    assert.equal(url, 'https://api.resend.com/emails');
    assert.equal(options.redirect, 'error');
    assert.ok(options.signal instanceof AbortSignal);
    assert.deepEqual(JSON.parse(options.body), { ...item, to: [email], from: 'sender@example.test' });
    return new Response(null, { status: 201 });
  });
  await sender(item);
  const failed = createResendProvider({ key: 'synthetic', from: email }, async () => { throw new Error('private data'); });
  await assert.rejects(failed(item), { message: 'Email delivery failed' });
});

test('generic forgot response uses the controlled adapter and trusted fragment link', async (t) => {
  const adapter = createTestEmailAdapter();
  const request = await setup(t, adapter.send);
  let tokenHash;
  t.mock.method(User, 'findOneAndUpdate', async (filter, patch) => {
    if (filter.email !== email) return null;
    tokenHash = patch.$set.resetPasswordToken;
    return { email };
  });
  const known = await request('forgot-password', { email, locale: 'de' });
  const unknown = await request('forgot-password', { email: 'unknown@example.test', locale: 'en' });
  assert.equal(known.status, 202);
  assert.equal(known.cache, 'no-store');
  assert.deepEqual(known, unknown);
  for (let attempt = 0; !adapter.messages.length && attempt < 20; attempt++) await setTimeout(10);
  assert.equal(adapter.messages.length, 1);
  const [message] = adapter.messages;
  const link = linkFromEmail(message);
  assert.equal(link.origin, origin);
  assert.equal(link.pathname, '/reset-password');
  assert.equal(link.search, '');
  const token = new URLSearchParams(link.hash.slice(1)).get('token');
  assert.match(token, /^[a-f0-9]{64}$/);
  assert.equal(tokenHash, hashResetToken(token));
  assert.equal(JSON.stringify(known).includes(token), false);
  assert.match(message.html, /lang="de"/);
  assert.match(message.text, /15 Minuten/);
  assert.doesNotMatch(message.html, /<img|<script/);
});

test('unavailable or incomplete configuration closes both routes before touching persistence', async (t) => {
  const request = await setup(t, undefined, { APP_PUBLIC_URL: 'http://external.example.test' });
  const issue = t.mock.method(User, 'findOneAndUpdate', async () => { throw new Error('unexpected database use'); });
  assert.equal((await request('forgot-password', { email })).status, 503);
  assert.equal((await request('reset-password', { newPassword: 'a-valid-password', resetToken: 'a'.repeat(64) })).status, 503);
  assert.equal(issue.mock.callCount(), 0);
});

test('failed delivery clears its token without clearing a newer issuance', async (t) => {
  let current;
  t.mock.method(User, 'findOneAndUpdate', async (_filter, patch) => {
    current = patch.$set.resetPasswordToken;
    return { _id: 'synthetic-id', email };
  });
  t.mock.method(User, 'updateOne', async (filter, patch) => {
    assert.equal(filter._id, 'synthetic-id');
    assert.deepEqual(patch.$unset, { resetPasswordToken: 1, resetPasswordExpire: 1 });
    if (current === filter.resetPasswordToken) current = null;
  });
  const failure = () => { throw new Error('synthetic provider failure'); };
  await requestPasswordReset(email, 'en', config, failure);
  assert.equal(current, null);
  const delivery = Promise.withResolvers();
  const older = requestPasswordReset(email, 'en', config, () => delivery.promise);
  const adapter = createTestEmailAdapter();
  await requestPasswordReset(email, 'en', config, adapter.send);
  const newer = current;
  delivery.reject(new Error('older delivery failed'));
  await older;
  assert.equal(current, newer);
  assert.match(adapter.messages[0].html, /lang="en"/);
});

test('reset rejects oversized and malformed inputs before persistence', async (t) => {
  const request = await setup(t, createTestEmailAdapter().send);
  const consume = t.mock.method(User, 'findOneAndUpdate', async () => null);
  const invalidPassword = await request('reset-password', { resetToken: 'a'.repeat(64), newPassword: 'é'.repeat(37) });
  const invalidLink = await request('reset-password', { resetToken: { token: 'a'.repeat(64) }, newPassword: 'valid-password' });
  assert.equal(invalidPassword.status, 400);
  assert.equal(invalidPassword.body.code, 'INVALID_PASSWORD');
  assert.equal(invalidLink.body.code, 'INVALID_RESET_LINK');
  assert.equal(consume.mock.callCount(), 0);
});
