import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createHash, randomBytes } from 'node:crypto';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import authRouter from '../src/routes/authRouter.js';
import Session from '../src/models/Session.js';
import User from '../src/models/User.js';
import { sessionConfig } from '../src/config/sessionConfig.js';

process.env.NODE_ENV = 'test';
process.env.SESSION_ORIGIN = 'http://localhost:3000';
process.env.SESSION_ACCESS_SECONDS = '600';
process.env.SESSION_REFRESH_SECONDS = '604800';
process.env.JWT_SECRET = randomBytes(32).toString('hex');
mongoose.set('bufferCommands', false);

const app = express();
app.set('trust proxy', 'loopback');
app.use(express.json());
app.use('/api/auth', authRouter);
let server;
let baseUrl;
before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}/api/auth`;
});
after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const same = (left, right) => String(left) === String(right);
const copy = (record) => ({ ...record, used: record.used.map((item) => ({ ...item })) });
const getCookie = (response) => response.cookie?.split(';')[0];
const getRefresh = (response) => getCookie(response)?.split('=')[1];
const credentials = { email: 'synthetic@example.test', password: 'synthetic-password' };
let client = 0;

// Model calls are in memory. The matcher applies the production filters and makes
// the update indivisible within this fixture. It does not exercise MongoDB.
function fixture(t) {
  client += 1;
  const rows = [];
  const user = new User({
    ...credentials, fullName: 'Synthetic User', role: 'patient',
    resetPasswordToken: 'synthetic-field', resetPasswordExpire: new Date(),
  });
  let present = true;
  user.comparePassword = async (value) => value === user.password;
  t.mock.method(user, 'save', async () => user);
  t.mock.method(user, 'deleteOne', async () => { present = false; });
  t.mock.method(User, 'findOne', ({ email }) => {
    const result = () => present && email === user.email ? user : null;
    return {
      select: async () => result(),
      then(resolve, reject) { return Promise.resolve(result()).then(resolve, reject); },
    };
  });
  t.mock.method(User, 'findById', (id) => ({
    select: async () => present && same(id, user._id) ? user : null,
    then(resolve, reject) { return Promise.resolve(present && same(id, user._id) ? user : null).then(resolve, reject); },
  }));
  t.mock.method(User, 'create', async () => user);

  function match(row, filter) {
    if ('revokedAt' in filter && row.revokedAt !== filter.revokedAt) return false;
    if (filter.expiresAt && !(row.expiresAt > filter.expiresAt.$gt)) return false;
    if (filter._id && !same(row._id, filter._id)) return false;
    if (filter.user && !same(row.user, filter.user)) return false;
    if (filter.refreshHash && row.refreshHash !== filter.refreshHash) return false;
    if (filter.rotationCount && !(row.rotationCount < filter.rotationCount.$lt)) return false;
    if (filter['used.hash'] && !row.used.some((item) => item.hash === filter['used.hash'])) return false;
    if (filter.$or && !filter.$or.some((branch) => match(row, branch))) return false;
    const used = filter.used?.$elemMatch;
    return !used || row.used.some((item) => item.hash === used.hash &&
      (!used.rotatedAt.$lte || item.rotatedAt <= used.rotatedAt.$lte) &&
      (!used.rotatedAt.$gt || item.rotatedAt > used.rotatedAt.$gt));
  }
  function update(filter, change) {
    const row = rows.find((candidate) => match(candidate, filter));
    if (!row) return null;
    Object.assign(row, change.$set);
    if (change.$push) row.used.push(change.$push.used);
    if (change.$inc) row.rotationCount += change.$inc.rotationCount;
    return copy(row);
  }
  t.mock.method(Session, 'create', async (fields) => {
    const row = { ...fields, _id: new mongoose.Types.ObjectId(), used: [], revokedAt: null, rotationCount: 0 };
    rows.push(row);
    return copy(row);
  });
  const methods = {
    find: t.mock.method(Session, 'findOne', async (filter) => {
      const row = rows.find((candidate) => match(candidate, filter));
      return row ? copy(row) : null;
    }),
    rotate: t.mock.method(Session, 'findOneAndUpdate', async (filter, change) => update(filter, change)),
    replay: t.mock.method(Session, 'updateOne', async (filter, change) => ({
      modifiedCount: update(filter, change) ? 1 : 0,
    })),
    revoke: t.mock.method(Session, 'updateMany', async (filter, change) => {
      let modifiedCount = 0;
      while (update(filter, change)) modifiedCount += 1;
      return { modifiedCount };
    }),
  };
  return { rows, user, methods, update };
}

async function request(path, {
  method = 'POST', body, token, cookie, origin = process.env.SESSION_ORIGIN, marker = '1',
} = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    signal: AbortSignal.timeout(3000),
    method,
    headers: {
      'X-Forwarded-For': `192.0.2.${client}`,
      ...(origin ? { Origin: origin } : {}),
      ...(marker ? { 'X-Session-Request': marker } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body && JSON.stringify(body),
  });
  return {
    status: response.status,
    cookie: response.headers.get('set-cookie'),
    cache: response.headers.get('cache-control'),
    body: response.status === 204 ? null : await response.json(),
  };
}

const login = () => request('/login', { body: credentials });
const refresh = (session) => request('/refresh', { cookie: getCookie(session) });
const getUser = (session) => request('/get-user', { method: 'GET', token: session.body.token });

function assertIssued(response, row) {
  const refreshToken = getRefresh(response);
  assert.match(refreshToken, /^[\w-]{43}$/);
  assert.equal(row.refreshHash, sha256(refreshToken));
  assert.equal(JSON.stringify(row).includes(refreshToken), false);
  assert.equal(JSON.stringify(response.body).includes(refreshToken), false);
  assert.deepEqual(Object.keys(response.body.user).sort(),
    ['_id', 'email', 'fullName', 'profileImageUrl', 'role']);
  assert.match(response.cookie, /; HttpOnly/i);
  assert.match(response.cookie, /; SameSite=Strict/i);
  assert.match(response.cookie, /; Path=\/api\/auth/i);
  assert.doesNotMatch(response.cookie, /; Domain=/i);
  assert.equal(/Expires=([^;]+)/.exec(response.cookie)?.[1], row.expiresAt.toUTCString());
  assert.equal(response.cache, 'no-store');
  const claims = jwt.verify(response.body.token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  assert.equal(claims.exp - claims.iat, 600);
  assert.equal(claims.sid, String(row._id));
}

test('login creates a hashed session and returns access credentials plus a development cookie', async (t) => {
  const { rows } = fixture(t);
  const response = await login();
  assert.equal(response.status, 200);
  assert.equal(rows.length, 1);
  assertIssued(response, rows[0]);
  assert.doesNotMatch(response.cookie, /; Secure/i);
  assert.equal((await getUser(response)).status, 200);
});

test('registration establishes a session using production cookie settings', async (t) => {
  const { rows } = fixture(t);
  const oldMode = process.env.NODE_ENV;
  const oldOrigin = process.env.SESSION_ORIGIN;
  t.after(() => {
    process.env.NODE_ENV = oldMode;
    process.env.SESSION_ORIGIN = oldOrigin;
  });
  process.env.NODE_ENV = 'production';
  process.env.SESSION_ORIGIN = 'https://dental.example.test';
  const response = await request('/register', {
    body: { ...credentials, email: 'new@example.test', fullName: 'Synthetic User', role: 'patient' },
  });
  assert.equal(response.status, 201);
  assertIssued(response, rows[0]);
  assert.match(response.cookie, /^__Secure-dental_refresh=/);
  assert.match(response.cookie, /; Secure/i);
});

test('refresh restores the user and rotates the hash without extending absolute expiration', async (t) => {
  const { rows } = fixture(t);
  const original = await login();
  const expiresAt = rows[0].expiresAt;
  const rotated = await refresh(original);
  assert.equal(rotated.status, 200);
  assertIssued(rotated, rows[0]);
  assert.notEqual(getRefresh(rotated), getRefresh(original));
  assert.equal(rows[0].used[0].hash, sha256(getRefresh(original)));
  assert.equal(rows[0].expiresAt, expiresAt);
});

test('a session expired in MongoDB is denied before TTL removes it', async (t) => {
  const { rows } = fixture(t);
  const original = await login();
  rows[0].expiresAt = new Date(Date.now() - 1);
  assert.equal((await refresh(original)).status, 401);
  assert.equal((await getUser(original)).status, 401);
  assert.equal(rows[0].rotationCount, 0);
});

test('revoked sessions reject refresh and previously issued access JWTs', async (t) => {
  const { rows } = fixture(t);
  const original = await login();
  rows[0].revokedAt = new Date();
  assert.equal((await refresh(original)).status, 401);
  assert.equal((await getUser(original)).status, 401);
  assert.equal(rows[0].rotationCount, 0);
});

test('recognized old refresh token replay outside the grace window revokes the family', async (t) => {
  const { rows } = fixture(t);
  const original = await login();
  const rotated = await refresh(original);
  const rotatedAgain = await refresh(rotated);
  rows[0].used[0].rotatedAt = new Date(Date.now() - 31_000);
  const replay = await refresh(original);
  assert.equal(replay.status, 401);
  assert.equal(replay.cookie, null);
  assert.ok(rows[0].revokedAt);
  assert.equal((await refresh(rotatedAgain)).status, 401);
  assert.equal((await getUser(rotatedAgain)).status, 401);
});

test('concurrent refreshes using the same cookie yield one rotation and no revocation', async (t) => {
  const { rows, methods, update } = fixture(t);
  const original = await login();
  let releaseFirst;
  // Hold both handlers at the compare-and-swap boundary before releasing them.
  methods.rotate.mock.mockImplementation(async (filter, change) => {
    if (!releaseFirst) {
      await new Promise((resolve) => { releaseFirst = resolve; });
    } else {
      releaseFirst();
    }
    return update(filter, change);
  });
  const responses = await Promise.all([refresh(original), refresh(original)]);
  assert.deepEqual(responses.map((response) => response.status).sort(), [200, 409]);
  const losing = responses.find(({ status }) => status === 409);
  assert.equal(losing.cookie, null);
  assert.equal('token' in losing.body, false);
  assert.equal(rows[0].rotationCount, 1);
  assert.equal(rows[0].revokedAt, null);
});

test('logout with the just-rotated cookie revokes the family and clears the browser cookie', async (t) => {
  const { rows } = fixture(t);
  const original = await login();
  const rotated = await refresh(original);
  const response = await request('/logout', { cookie: getCookie(original) });
  assert.equal(response.status, 204);
  assert.match(response.cookie, /^dental_refresh=;/);
  assert.match(response.cookie, /; Path=\/api\/auth/i);
  assert.match(response.cookie, /Expires=Thu, 01 Jan 1970/i);
  assert.ok(rows[0].revokedAt);
  assert.equal((await getUser(rotated)).status, 401);
  assert.equal((await refresh(rotated)).status, 401);
});

test('logout can revoke the current session when its cookie is unavailable', async (t) => {
  const { rows } = fixture(t);
  const original = await login();
  const response = await request('/logout', { token: original.body.token });
  assert.equal(response.status, 204);
  assert.ok(rows[0].revokedAt);
  assert.equal((await getUser(original)).status, 401);
});

test('a failed revocation does not claim logout or clear the refresh cookie', async (t) => {
  const { rows, methods } = fixture(t);
  const original = await login();
  methods.revoke.mock.mockImplementation(async () => { throw new Error('Synthetic database failure'); });
  const response = await request('/logout', { cookie: getCookie(original) });
  assert.equal(response.status, 503);
  assert.equal(response.cookie, null);
  assert.equal(rows[0].revokedAt, null);
});

test('logout revokes both sessions when cookie and bearer describe different tabs', async (t) => {
  const { rows } = fixture(t);
  const first = await login();
  const second = await login();
  const unrelated = await login();
  const response = await request('/logout', { token: first.body.token, cookie: getCookie(second) });
  assert.equal(response.status, 204);
  assert.match(response.cookie, /^dental_refresh=;/);
  assert.ok(rows[0].revokedAt && rows[1].revokedAt);
  assert.equal(rows[2].revokedAt, null);
  for (const previous of [first, second]) {
    assert.equal((await refresh(previous)).status, 401);
    assert.equal((await getUser(previous)).status, 401);
  }
  assert.equal((await getUser(unrelated)).status, 200);
});

test('a session persistence outage rejects both bearer access and refresh', async (t) => {
  const { rows, methods } = fixture(t);
  const original = await login();
  methods.find.mock.mockImplementation(async () => { throw new Error('Synthetic database failure'); });
  for (const response of [await getUser(original), await refresh(original)]) {
    assert.equal(response.status, 503);
    assert.equal(response.cache, 'no-store');
    assert.equal(response.cookie, null);
    assert.deepEqual(response.body, { message: 'Session service unavailable' });
  }
  assert.equal(rows[0].rotationCount, 0);
});

test('rotation limit preserves replay history while refusing another rotation', async (t) => {
  const { rows } = fixture(t);
  const original = await login();
  const current = await refresh(original);
  rows[0].rotationCount = 4096;
  assert.equal((await refresh(current)).status, 401);
  assert.equal(rows[0].used.length, 1);
  assert.equal(rows[0].refreshHash, sha256(getRefresh(current)));
  rows[0].used[0].rotatedAt = new Date(Date.now() - 31_000);
  assert.equal((await refresh(original)).status, 401);
  assert.ok(rows[0].revokedAt);
});

test('password change invalidates every session for that account at once', async (t) => {
  const { rows, user } = fixture(t);
  const first = await login();
  const rotated = await refresh(first);
  assert.equal(rotated.status, 200);
  const second = await login();
  const response = await request('/edit-user', {
    method: 'PUT', token: first.body.token, cookie: getCookie(rotated),
    body: { oldPassword: credentials.password, newPassword: 'new-synthetic-password' },
  });
  assert.equal(response.status, 200);
  assert.match(response.cookie, /^dental_refresh=;/);
  assert.equal('token' in response.body, false);
  assert.deepEqual(user.$where, { sessionVersion: null });
  assert.ok(rows.every((row) => row.version !== user.sessionVersion));
  for (const previous of [first, rotated, second]) {
    assert.equal((await refresh(previous)).status, 401);
    assert.equal((await getUser(previous)).status, 401);
  }
});

test('account deletion invalidates access and refresh from all devices', async (t) => {
  const { user } = fixture(t);
  const first = await login();
  const second = await login();
  const response = await request(`/${user._id}`, { method: 'DELETE', token: first.body.token, cookie: getCookie(first) });
  assert.equal(response.status, 200);
  assert.match(response.cookie, /^dental_refresh=;/);
  for (const previous of [first, second]) {
    assert.equal((await refresh(previous)).status, 401);
    assert.equal((await getUser(previous)).status, 401);
  }
});

test('password change does not clear a cookie attached to a different bearer session', async (t) => {
  fixture(t);
  const first = await login();
  const second = await login();
  const response = await request('/edit-user', {
    method: 'PUT', token: first.body.token, cookie: getCookie(second),
    body: { oldPassword: credentials.password, newPassword: 'new-synthetic-password' },
  });
  assert.equal(response.status, 200);
  assert.equal(response.cookie, null);
  assert.equal((await getUser(first)).status, 401);
  assert.equal((await getUser(second)).status, 401);
});

test('Mongoose sends password hash and session version in the same conditional update', async (t) => {
  const user = User.hydrate({
    _id: new mongoose.Types.ObjectId(), ...credentials, fullName: 'Synthetic User',
    sessionVersion: 'prior-version',
  });
  user.$where = { sessionVersion: user.sessionVersion };
  user.sessionVersion = 'replacement-version';
  user.password = 'new-synthetic-password';
  const write = t.mock.method(User.collection, 'updateOne', async (filter, change) => {
    assert.deepEqual(filter, { _id: user._id, sessionVersion: 'prior-version' });
    assert.equal(change.$set.sessionVersion, 'replacement-version');
    assert.match(change.$set.password, /^\$2/);
    return { matchedCount: 1, modifiedCount: 1 };
  });
  await user.save();
  assert.equal(write.mock.callCount(), 1);
});

test('cookie endpoints reject absent or cross-origin requests and missing CSRF marker', async (t) => {
  const { rows, methods } = fixture(t);
  for (const path of ['/login', '/register', '/refresh', '/logout']) {
    for (const options of [{ origin: null }, { origin: 'https://other.example.test' }, { marker: null }]) {
      const denied = await request(path, { ...options, body: credentials });
      assert.equal(denied.status, 403);
      assert.equal(denied.cookie, null);
    }
  }
  assert.equal(rows.length, 0);
  assert.equal(methods.find.mock.callCount(), 0);
  assert.equal(methods.revoke.mock.callCount(), 0);
  assert.equal(methods.replay.mock.callCount(), 0);
});

test('wrong JWT algorithm, audience and missing session claim are rejected before persistence', async (t) => {
  const { user, methods } = fixture(t);
  const opts = { issuer: 'dental-practices-api', audience: 'dental-practices-web', expiresIn: 600 };
  const claims = { id: String(user._id), sid: String(new mongoose.Types.ObjectId()) };
  for (const token of [
    jwt.sign(claims, process.env.JWT_SECRET, { ...opts, algorithm: 'HS384' }),
    jwt.sign(claims, process.env.JWT_SECRET, { ...opts, audience: 'other-app' }),
    jwt.sign({ id: claims.id }, process.env.JWT_SECRET, opts),
  ]) {
    assert.equal((await request('/get-user', { method: 'GET', token })).status, 401);
  }
  assert.equal(methods.find.mock.callCount(), 0);
});

test('session configuration rejects unsafe origins and invalid lifetimes', (t) => {
  const keys = ['NODE_ENV', 'SESSION_ORIGIN', 'SESSION_ACCESS_SECONDS', 'SESSION_REFRESH_SECONDS'];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  t.after(() => Object.assign(process.env, previous));

  process.env.NODE_ENV = 'development';
  process.env.SESSION_ORIGIN = 'https://other.example.test';
  assert.throws(sessionConfig, /Invalid session origin/);
  process.env.SESSION_ORIGIN = 'https://localhost:3000';
  assert.equal(sessionConfig().cookieOptions.secure, true);

  process.env.NODE_ENV = 'production';
  process.env.SESSION_ORIGIN = 'http://localhost:3000';
  assert.throws(sessionConfig, /Invalid session origin/);
  process.env.SESSION_ORIGIN = 'https://dental.example.test';
  process.env.SESSION_ACCESS_SECONDS = '901';
  assert.throws(sessionConfig, /Invalid SESSION_ACCESS_SECONDS/);
  process.env.SESSION_ACCESS_SECONDS = '600';
  process.env.SESSION_REFRESH_SECONDS = '2592001';
  assert.throws(sessionConfig, /Invalid SESSION_REFRESH_SECONDS/);
});
