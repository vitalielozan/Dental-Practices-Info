import test, { before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import crypto from 'node:crypto';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Appointment from '../src/models/Appointment.js';
import Praxis from '../src/models/Praxis.js';
import Session from '../src/models/Session.js';
import authRouter from '../src/routes/authRouter.js';
import appointmentRoutes from '../src/routes/appointmentRoutes.js';
import { consumeResetToken } from '../src/services/passwordResetService.js';
import { createRateLimiter } from '../src/middleware/rateLimit.js';

process.env.JWT_SECRET = 'synthetic-account-security-test-key-only';
process.env.SESSION_ORIGIN = 'http://localhost:3000';
process.env.NODE_ENV = 'test';
mongoose.set('bufferCommands', false);

const ownId = new mongoose.Types.ObjectId();
const otherId = new mongoose.Types.ObjectId();
const sid = new mongoose.Types.ObjectId();
const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/appointments', appointmentRoutes);

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});

beforeEach((t) => {
  t.mock.method(Session, 'findOne', async (filter) =>
    filter._id === String(sid) && filter.user === String(ownId) ? { version: '0' } : null);
  t.mock.method(Session, 'create', async (fields) => ({ ...fields, _id: sid }));
});

function makeUser(id = ownId) {
  const user = new User({
    _id: id,
    fullName: 'Test Patient',
    email: 'person@example.test',
    role: 'patient',
    password: 'stored-hash-marker',
    resetPasswordToken: 'stored-reset-marker',
    resetPasswordExpire: new Date(Date.now() + 1000),
  });
  user.comparePassword = async (value) => value === 'ValidPassword1!';
  user.save = async () => user;
  user.deleteOne = async () => ({});
  return user;
}

function queryResult(value, selections = []) {
  return {
    select(fields) {
      selections.push(fields);
      return Promise.resolve(value);
    },
    then(resolve, reject) {
      return Promise.resolve(value).then(resolve, reject);
    },
  };
}

function tokenFor(id = ownId, expiresIn = 600) {
  return jwt.sign({ id, sid }, process.env.JWT_SECRET, {
    expiresIn, issuer: 'dental-practices-api', audience: 'dental-practices-web',
  });
}

async function request(path, { method = 'GET', body, token } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      Origin: 'http://localhost:3000',
      'X-Session-Request': '1',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, body: await response.json() };
}

function assertSafeUser(user) {
  assert.deepEqual(Object.keys(user).sort(),
    ['_id', 'email', 'fullName', 'profileImageUrl', 'role'].sort());
  assert.equal('password' in user, false);
  assert.equal('resetPasswordToken' in user, false);
  assert.equal('resetPasswordExpire' in user, false);
}

test('registration keeps the existing response shape and excludes secret fields', async (t) => {
  const user = makeUser();
  t.mock.method(User, 'findOne', () => queryResult(null));
  t.mock.method(User, 'create', async () => user);
  const result = await request('/api/auth/register', {
    method: 'POST',
    body: { fullName: 'Test Patient', email: 'person@example.test', password: 'ValidPassword1!', role: 'patient' },
  });
  assert.equal(result.status, 201);
  assert.equal(result.body.id, String(ownId));
  assertSafeUser(result.body.user);
  assert.equal(jwt.verify(result.body.token, process.env.JWT_SECRET).id, String(ownId));
});

test('login succeeds with explicit password selection and fails with bad credentials', async (t) => {
  const user = makeUser();
  const selections = [];
  t.mock.method(User, 'findOne', () => queryResult(user, selections));
  const good = await request('/api/auth/login', {
    method: 'POST', body: { email: user.email, password: 'ValidPassword1!' },
  });
  assert.equal(good.status, 200);
  assertSafeUser(good.body.user);
  assert.equal(selections[0], '+password +sessionVersion');

  const bad = await request('/api/auth/login', {
    method: 'POST', body: { email: user.email, password: 'wrong' },
  });
  assert.equal(bad.status, 401);
  assert.equal('user' in bad.body, false);
  assert.equal('token' in bad.body, false);
});

test('login rejects an unknown account without a user payload', async (t) => {
  t.mock.method(User, 'findOne', () => queryResult(null));
  const result = await request('/api/auth/login', {
    method: 'POST', body: { email: 'unknown@example.test', password: 'ValidPassword1!' },
  });
  assert.equal(result.status, 401);
  assert.equal('user' in result.body, false);
});

test('authentication routes reject selector objects and unexpected account fields', async (t) => {
  t.mock.method(User, 'findOne', () => { throw new Error('query must not run'); });
  const login = await request('/api/auth/login', {
    method: 'POST', body: { email: { $ne: null }, password: 'ValidPassword1!' },
  });
  assert.equal(login.status, 400);
  const register = await request('/api/auth/register', {
    method: 'POST',
    body: { fullName: 'Synthetic User', email: 'person@example.test', password: 'ValidPassword1!', role: 'admin' },
  });
  assert.equal(register.status, 400);
});

test('registration cannot assign a profile image reference', async (t) => {
  const lookup = t.mock.method(User, 'findOne', () => { throw new Error('must not query'); });
  const result = await request('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Synthetic User', email: 'person@example.test', password: 'SyntheticPassword1!',
      role: 'patient', profileImageUrl: '/api/auth/profile-image/59b7b221-cf6d-437c-ba81-18c9a70e4d35',
    },
  });
  assert.equal(result.status, 400);
  assert.equal(lookup.mock.callCount(), 0);
});

test('get-user returns only allowlisted fields', async (t) => {
  const user = makeUser();
  const selections = [];
  t.mock.method(User, 'findById', () => queryResult(user, selections));
  const result = await request('/api/auth/get-user', { token: tokenFor() });
  assert.equal(result.status, 200);
  assertSafeUser(result.body);
  assert.equal(selections[0], '_id fullName email role profileImageUrl +sessionVersion');
});

test('invalid and expired JWTs are rejected before user lookup', async (t) => {
  let lookups = 0;
  t.mock.method(User, 'findById', () => { lookups += 1; });
  const invalid = await request('/api/auth/get-user', { token: 'invalid.jwt.token' });
  const expiredToken = tokenFor(ownId, -1);
  const expired = await request('/api/auth/get-user', { token: expiredToken });
  assert.equal(invalid.status, 401);
  assert.equal(expired.status, 401);
  assert.equal(lookups, 0);
});

test('profile image upload requires authentication', async () => {
  const result = await request('/api/auth/upload-image', { method: 'POST' });
  assert.equal(result.status, 401);
});

test('password and image updates reject another user ID and preserve owner responses', async (t) => {
  const user = makeUser();
  const imageUrl = '/api/auth/profile-image/59b7b221-cf6d-437c-ba81-18c9a70e4d35';
  user.profileImageUrl = imageUrl;
  const selections = [];
  t.mock.method(User, 'findById', () => queryResult(user, selections));
  const authorization = tokenFor();
  const wrongPassword = await request('/api/auth/edit-user', {
    method: 'PUT', token: authorization,
    body: { userId: String(otherId), oldPassword: 'ValidPassword1!', newPassword: 'NewPassword1!' },
  });
  assert.equal(wrongPassword.status, 403);
  const wrongImage = await request('/api/auth/update-image', {
    method: 'PUT', token: authorization,
    body: { userId: String(otherId), profileImageUrl: '/uploads/image.jpg' },
  });
  assert.equal(wrongImage.status, 403);

  const confirmedImage = await request('/api/auth/update-image', {
    method: 'PUT', token: authorization,
    body: { userId: String(ownId), profileImageUrl: imageUrl },
  });
  assert.equal(confirmedImage.status, 200);
  assertSafeUser(confirmedImage.body.user);
  assert.equal(confirmedImage.body.user.profileImageUrl, imageUrl);

  const changedPassword = await request('/api/auth/edit-user', {
    method: 'PUT', token: authorization,
    body: { userId: String(ownId), oldPassword: 'ValidPassword1!', newPassword: 'NewPassword1!' },
  });
  assert.equal(changedPassword.status, 200);
  assertSafeUser(changedPassword.body.user);
  assert.equal(user.resetPasswordToken, null);
  assert.equal(user.resetPasswordExpire, null);
  assert.ok(selections.includes('+password +resetPasswordToken +resetPasswordExpire +sessionVersion'));
  assert.equal((await request('/api/auth/get-user', { token: authorization })).status, 401);
});

test('account deletion requires the authenticated owner', async (t) => {
  const user = makeUser();
  let deleted = 0;
  user.deleteOne = async () => { deleted += 1; };
  t.mock.method(User, 'findById', () => queryResult(user));
  const authorization = tokenFor();
  const denied = await request(`/api/auth/${otherId}`, { method: 'DELETE', token: authorization });
  assert.equal(denied.status, 403);
  assert.equal(deleted, 0);
  const allowed = await request(`/api/auth/${ownId}`, { method: 'DELETE', token: authorization });
  assert.equal(allowed.status, 200);
  assert.equal(deleted, 1);
});

test('account updates reject malformed optional IDs before reaching persistence', async (t) => {
  const lookup = t.mock.method(User, 'findById', () => queryResult(makeUser()));
  const authorization = tokenFor();
  const wrongPasswordId = await request('/api/auth/edit-user', {
    method: 'PUT', token: authorization,
    body: { userId: [String(ownId)], oldPassword: 'ValidPassword1!', newPassword: 'NewPassword1!' },
  });
  assert.equal(wrongPasswordId.status, 400);
  const wrongImageId = await request('/api/auth/update-image', {
    method: 'PUT', token: authorization,
    body: { userId: '', profileImageUrl: '/uploads/image.jpg' },
  });
  assert.equal(wrongImageId.status, 400);
  assert.equal(lookup.mock.callCount(), 2);
});

test('dentist appointment responses allowlist populated patient fields', async (t) => {
  const user = makeUser();
  user.role = 'dentist';
  const populated = [];
  t.mock.method(User, 'findById', () => queryResult(user));
  t.mock.method(Praxis, 'find', (filter) => {
    assert.deepEqual(filter, { 'praxis.user': ownId });
    return Promise.resolve([{ _id: new mongoose.Types.ObjectId() }]);
  });
  t.mock.method(Appointment, 'find', () => ({
    populate(path, fields) {
      populated.push([path, fields]);
      return this;
    },
    then(resolve, reject) {
      return Promise.resolve([{
        _id: String(new mongoose.Types.ObjectId()),
        date: new Date().toISOString(),
        patient: { _id: String(otherId), fullName: 'Other Patient', email: 'private@example.test', password: 'stored-hash-marker' },
      }]).then(resolve, reject);
    },
  }));
  const result = await request('/api/appointments/dentist', { token: tokenFor() });
  assert.equal(result.status, 200);
  assert.deepEqual(result.body[0].patient, { _id: String(otherId), fullName: 'Other Patient' });
  assert.deepEqual(populated[1], ['patient', '_id fullName']);
});

test('patient accounts cannot access the dentist appointment endpoint', async (t) => {
  t.mock.method(User, 'findById', () => queryResult(makeUser()));
  t.mock.method(Appointment, 'find', () => { throw new Error('query must not run'); });
  const result = await request('/api/appointments/dentist', { token: tokenFor() });
  assert.equal(result.status, 403);
});

test('forgot-password is closed and identical for known and unknown addresses', async (t) => {
  t.mock.method(User, 'findOne', () => { throw new Error('address lookup must not occur'); });
  const known = await request('/api/auth/forgot-password', {
    method: 'POST', body: { email: 'person@example.test' },
  });
  const unknown = await request('/api/auth/forgot-password', {
    method: 'POST', body: { email: 'unknown@example.test' },
  });
  assert.equal(known.status, 503);
  assert.deepEqual(known.body, unknown.body);
  assert.equal('resetToken' in known.body, false);
  assert.equal('userId' in known.body, false);
});

test('reset endpoint rejects legacy tokens while email delivery is unavailable', async () => {
  const result = await request('/api/auth/reset-password', {
    method: 'POST', body: { resetToken: 'a'.repeat(64), newPassword: 'NewPassword1!' },
  });
  assert.equal(result.status, 503);
  assert.equal('token' in result.body, false);
});

test('reset tokens are random, hashed, short lived, and absent from JSON', () => {
  assert.equal(User.schema.path('password').options.select, false);
  assert.equal(User.schema.path('resetPasswordToken').options.select, false);
  assert.equal(User.schema.path('resetPasswordExpire').options.select, false);
  const user = makeUser();
  const first = user.generateResetToken();
  const second = user.generateResetToken();
  assert.match(first, /^[a-f0-9]{64}$/);
  assert.notEqual(first, second);
  assert.notEqual(user.resetPasswordToken, second);
  assert.equal(user.resetPasswordToken, crypto.createHash('sha256').update(`password-reset:v1:${second}`).digest('hex'));
  const remaining = user.resetPasswordExpire.getTime() - Date.now();
  assert.ok(remaining > 14 * 60 * 1000 && remaining <= 15 * 60 * 1000);
  const json = user.toJSON();
  assert.equal('password' in json, false);
  assert.equal('resetPasswordToken' in json, false);
  assert.equal('resetPasswordExpire' in json, false);
});

test('atomic reset consumes a token once and rejects expiry', async (t) => {
  const rawToken = 'b'.repeat(64);
  const tokenHash = crypto.createHash('sha256').update(`password-reset:v1:${rawToken}`).digest('hex');
  let storedExpiry = new Date(Date.now() + 60_000);
  let storedHash = tokenHash;
  t.mock.method(User, 'findOneAndUpdate', async (filter, update) => {
    assert.ok(update.$set.password.startsWith('$2'));
    assert.match(update.$set.sessionVersion, /^[a-f0-9]{32}$/);
    assert.deepEqual(update.$unset, { resetPasswordToken: 1, resetPasswordExpire: 1 });
    if (storedHash !== filter.resetPasswordToken || storedExpiry <= filter.resetPasswordExpire.$gt) return null;
    storedHash = null;
    return { _id: ownId };
  });
  assert.ok(await consumeResetToken(rawToken, 'NewPassword1!'));
  assert.equal(await consumeResetToken(rawToken, 'NewPassword1!'), null);
  storedHash = tokenHash;
  storedExpiry = new Date(Date.now() - 1000);
  assert.equal(await consumeResetToken(rawToken, 'NewPassword1!'), null);
});

test('rate limiter rejects requests after the configured threshold', () => {
  let now = 1000;
  const limit = createRateLimiter({ limit: 2, windowMs: 60_000, now: () => now });
  const req = { ip: 'test-ip' };
  let status;
  const res = {
    set() { return this; },
    status(code) { status = code; return this; },
    json() { return this; },
  };
  let passed = 0;
  limit(req, res, () => { passed += 1; });
  limit(req, res, () => { passed += 1; });
  limit(req, res, () => { passed += 1; });
  assert.equal(passed, 2);
  assert.equal(status, 429);
  now += 60_001;
  limit(req, res, () => { passed += 1; });
  assert.equal(passed, 3);
});
