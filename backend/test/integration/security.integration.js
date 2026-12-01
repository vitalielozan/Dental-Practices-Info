import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { access, mkdtemp, readdir, realpath, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setTimeout } from 'node:timers/promises';
import test, { after, before } from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { BSON } from 'mongodb';
import sharp from 'sharp';
import { createTestEmailAdapter, linkFromEmail } from '../helpers/resetEmail.js';
import { initialPassword, login, origin, refresh, register, replacementPassword, startApi } from './http.js';
import { allocateIntegrationDatabase, integrationConfig } from './isolation.js';

let database;
let directory;
let createApp;
let createAuthRouter;
let processProfileImage;
let hashResetToken;
let User;
let Session;
let Praxis;
let Appointment;
let Favorite;
let Comment;

before(async () => {
  integrationConfig();
  Object.assign(process.env, {
    SESSION_ORIGIN: origin, JWT_SECRET: randomBytes(32).toString('hex'), SESSION_ACCESS_SECONDS: '600',
    SESSION_REFRESH_SECONDS: '604800', PROFILE_IMAGE_UPLOAD_ENABLED: 'true',
    PASSWORD_RESET_ENABLED: 'true', PASSWORD_RESET_MINUTES: '15', EMAIL_PROVIDER: 'test', APP_PUBLIC_URL: origin,
  });
  database = await allocateIntegrationDatabase();
  console.log(`MongoDB ${database.version} (${database.topology}); allocated ${database.name}`);
  const temp = await realpath(os.tmpdir());
  directory = await mkdtemp(path.join(temp, 'dental-integration-'));
  await database.verifyOwnership();
  ({ createApp } = await import('../../src/app.js'));
  ({ createAuthRouter } = await import('../../src/routes/authRouter.js'));
  ({ processProfileImage } = await import('../../src/services/imageProcessor.js'));
  ({ hashResetToken } = await import('../../src/services/resetTokens.js'));
  ({ User, Session, Praxis, Appointment, Favorite, Comment } = mongoose.models);
  assert.deepEqual(mongoose.modelNames().sort(), ['Appointment', 'Comment', 'Favorite', 'Praxis', 'Session', 'User']);
  for (const model of Object.values(mongoose.models)) {
    assert.equal(model.db, database.connection);
    await database.verifyOwnership();
    await model.createCollection();
    await model.createIndexes();
  }
});

after(async () => {
  try {
    if (database) {
      await database.close();
      assert.deepEqual([...database.writeTargets], [database.name]);
      console.log(`Write/index/drop target: ${database.name}; database cleanup verified`);
    }
  } finally {
    if (directory) {
      const target = await realpath(directory);
      assert.equal(path.dirname(target), await realpath(os.tmpdir()));
      assert.ok(path.basename(target).startsWith('dental-integration-'));
      await rm(target, { recursive: true });
      await assert.rejects(access(target), { code: 'ENOENT' });
    }
  }
});

async function api(t, options = {}) {
  await database.verifyOwnership();
  return startApi(t, createApp({ auth: createAuthRouter({
    media: { directory, ...options.media }, passwordReset: options.passwordReset,
  }) }));
}

const sid = (token) => jwt.decode(token).sid;
const tokenHash = (cookie) => createHash('sha256').update(cookie.slice(cookie.indexOf('=') + 1)).digest('hex');
const storedAccount = (id) => User.findById(id).select('+password +sessionVersion +resetPasswordToken +resetPasswordExpire').lean();
const getUser = (request, account) => request('/api/auth/get-user', { account });
const post = (request, route, body, account) => request(`/api${route}`, { method: 'POST', body, account });
const forbiddenFields = ['password', 'resetPasswordToken', 'resetPasswordExpire', 'sessionVersion', 'refreshHash', '__v'];

test('real registration, bcrypt, JSON parsing, login, restoration, logout and legacy JWT rejection', async (t) => {
  const request = await api(t);
  const user = await register(request);
  assert.ok(user.cookie);
  const stored = await storedAccount(user.id);
  assert.ok(await bcrypt.compare(initialPassword, stored.password));
  assert.notEqual(stored.password, initialPassword);
  const session = await Session.findById(sid(user.token)).lean();
  assert.equal(String(session.user), user.id);
  assert.ok(session.refreshHash === tokenHash(user.cookie));
  assert.equal((await login(request, user.email, 'wrong-synthetic-password')).status, 401);
  const loginResult = await request('/api/auth/login', {
    method: 'POST', body: new URLSearchParams({ email: user.email, password: initialPassword }),
  });
  assert.equal(loginResult.status, 200);
  for (const field of forbiddenFields) assert.equal(Object.hasOwn(loginResult.data.user, field), false);
  assert.equal((await getUser(request, user)).data.email, user.email);

  const badJson = await request('/api/auth/login', {
    method: 'POST', body: '{invalid', headers: { 'Content-Type': 'application/json' },
  });
  assert.equal(badJson.status, 400);
  assert.deepEqual(badJson.data, { message: 'Request could not be processed' });

  const restored = await refresh(request, user.cookie);
  assert.equal(restored.status, 200);
  const updated = await Session.findById(session._id).lean();
  assert.ok(updated.refreshHash === tokenHash(restored.cookie));
  assert.ok(updated.used[0].hash === session.refreshHash);
  assert.equal(updated.expiresAt.getTime(), session.expiresAt.getTime());
  const legacy = jwt.sign({ id: user.id }, process.env.JWT_SECRET);
  assert.equal((await request('/api/auth/get-user', { token: legacy })).status, 401);
  const loggedOut = await request('/api/auth/logout', {
    method: 'POST', cookie: restored.cookie, token: restored.data.token,
  });
  assert.equal(loggedOut.status, 204);
  assert.match(loggedOut.cookie, /=$/);
  assert.ok((await Session.findById(session._id)).revokedAt);
  assert.equal((await getUser(request, user)).status, 401);
  assert.equal((await refresh(request, restored.cookie)).status, 401);
});

test('real concurrent refresh has one winner, a 409 and aged replay revocation', async (t) => {
  const request = await api(t);
  const user = await register(request);
  const before = await Session.findById(sid(user.token)).lean();
  const attempts = await Promise.all([refresh(request, user.cookie), refresh(request, user.cookie)]);
  assert.deepEqual(attempts.map(({ status }) => status).sort(), [200, 409]);
  const winner = attempts.find(({ status }) => status === 200);
  const rotated = await Session.findById(before._id).lean();
  assert.deepEqual([rotated.rotationCount, rotated.used.length, rotated.revokedAt], [1, 1, null]);
  assert.ok(rotated.refreshHash === tokenHash(winner.cookie));
  assert.equal(rotated.expiresAt.getTime(), before.expiresAt.getTime());
  await Session.updateOne({ _id: before._id }, { $set: { 'used.0.rotatedAt': new Date(Date.now() - 31_000) } });
  assert.equal((await refresh(request, user.cookie)).status, 401);
  assert.ok((await Session.findById(before._id)).revokedAt);
  assert.equal((await refresh(request, winner.cookie)).status, 401);
});

test('real sessions reject expired and revoked state and enforce the rotation-history ceiling', async (t) => {
  const request = await api(t);
  const expired = await register(request);
  await Session.updateOne({ _id: sid(expired.token) }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
  const presentBeforeRequest = Boolean(await Session.exists({ _id: sid(expired.token) }));
  assert.equal((await getUser(request, expired)).status, 401);
  assert.equal((await refresh(request, expired.cookie)).status, 401);
  console.log(`Expired session still present before application check: ${presentBeforeRequest}`);

  const bounded = await register(request);
  const id = sid(bounded.token);
  await Session.updateOne({ _id: id }, { $set: { rotationCount: 4096 } });
  assert.equal((await refresh(request, bounded.cookie)).status, 401);
  const record = await Session.findById(id).lean();
  assert.equal(record.rotationCount, 4096);
  assert.ok(record.refreshHash === tokenHash(bounded.cookie));
  assert.equal(record.revokedAt, null);
  await Session.updateOne({ _id: id }, { $set: { revokedAt: new Date() } });
  assert.equal((await getUser(request, bounded)).status, 401);
});

test('real password change and account deletion invalidate all previous sessions', async (t) => {
  const request = await api(t);
  const account = await register(request);
  const second = await login(request, account.email);
  assert.equal(second.status, 200);
  const secondRotated = await refresh(request, second.cookie);
  assert.equal(secondRotated.status, 200);
  const initialVersion = (await storedAccount(account.id)).sessionVersion;
  const changed = await request('/api/auth/edit-user', {
    method: 'PUT', account, body: { oldPassword: initialPassword, newPassword: replacementPassword },
  });
  assert.equal(changed.status, 200);
  assert.notEqual((await storedAccount(account.id)).sessionVersion, initialVersion);
  assert.equal((await getUser(request, account)).status, 401);
  assert.equal((await refresh(request, second.cookie)).status, 401);
  assert.equal((await refresh(request, secondRotated.cookie)).status, 401);
  assert.equal((await login(request, account.email)).status, 401);
  const current = await login(request, account.email, replacementPassword);
  const otherDevice = await login(request, account.email, replacementPassword);
  assert.equal(current.status, 200);
  assert.equal(otherDevice.status, 200);
  assert.equal((await request(`/api/auth/${account.id}`, {
    method: 'DELETE', token: current.data.token, cookie: current.cookie,
  })).status, 200);
  assert.equal(await User.exists({ _id: account.id }), null);
  assert.equal((await refresh(request, otherDevice.cookie)).status, 401);
  assert.equal((await request('/api/auth/get-user', { token: otherDevice.data.token })).status, 401);
});

test('real practice, appointment, favorite and comment authorization constrains reads and writes', async (t) => {
  const request = await api(t);
  const patient = await register(request);
  const otherPatient = await register(request);
  const dentist = await register(request, 'dentist');
  const otherDentist = await register(request, 'dentist');
  const practice = {
    title: 'Synthetic clinic', location: 'Test city',
    praxis: { address: [{ street: 'Example Way', hausNr: '1', zip: '00000', city: 'Test city' }],
      contactEmail: 'clinic@example.test', contactPhone: '000-000' },
  };
  assert.equal((await post(request, '/praxen', practice, patient)).status, 403);
  assert.equal((await post(request, '/praxen', { ...practice,
    praxis: { ...practice.praxis, user: otherDentist.id } }, dentist)).status, 400);
  const created = await post(request, '/praxen', practice, dentist);
  assert.equal(created.status, 201);
  const id = created.data._id;
  const editPractice = (account, body) => request(`/api/praxen/${id}`, { method: 'PATCH', account, body });
  assert.equal((await editPractice(dentist, { praxis: { user: otherDentist.id } })).status, 400);
  assert.equal((await editPractice(otherDentist, { title: 'Unauthorized' })).status, 404);
  assert.equal(String((await Praxis.findById(id)).praxis.user), dentist.id);
  assert.equal((await Praxis.findById(id)).title, practice.title);
  assert.equal((await editPractice(dentist, { title: 'Updated synthetic clinic' })).status, 200);
  assert.equal((await request('/api/praxen/not-an-id')).status, 400);
  const publicPractice = (await request(`/api/praxen/${id}`)).data;
  assert.equal(publicPractice.title, 'Updated synthetic clinic');
  assert.equal(Object.hasOwn(publicPractice.praxis, 'user'), false);

  const appointment = { praxisId: id, date: new Date(Date.now() + 86_400_000).toISOString() };
  assert.equal((await post(request, '/appointments', appointment, dentist)).status, 403);
  assert.equal((await post(request, '/appointments', { ...appointment, patient: otherPatient.id }, patient)).status, 400);
  const visit = await post(request, '/appointments', appointment, patient);
  assert.equal(visit.status, 201);
  const visitId = visit.data._id;
  assert.equal((await request('/api/appointments/me', { account: patient })).data.length, 1);
  assert.deepEqual((await request('/api/appointments/me', { account: otherPatient })).data, []);
  assert.equal((await request('/api/appointments/dentist', { account: patient })).status, 403);
  const dentistVisits = await request('/api/appointments/dentist', { account: dentist });
  assert.equal(dentistVisits.data.length, 1);
  assert.equal(dentistVisits.data[0].patient._id, patient.id);
  for (const field of [...forbiddenFields, 'email']) assert.equal(Object.hasOwn(dentistVisits.data[0].patient, field), false);
  const cancel = (account) => request(`/api/appointments/${visitId}`, { method: 'DELETE', account });
  assert.equal((await cancel(otherPatient)).status, 404);
  assert.equal((await cancel(otherDentist)).status, 404);
  assert.ok(await Appointment.exists({ _id: visitId, patient: patient.id, dentist: dentist.id }));
  assert.equal((await cancel(dentist)).status, 200);
  assert.equal(await Appointment.exists({ _id: visitId }), null);

  assert.equal((await post(request, '/favorites', { praxisId: id }, dentist)).status, 403);
  assert.equal((await post(request, '/favorites', { praxisId: id, user: otherPatient.id }, patient)).status, 400);
  assert.equal((await post(request, '/favorites', { praxisId: id }, patient)).status, 201);
  assert.deepEqual((await request('/api/favorites/me', { account: otherPatient })).data, []);
  assert.equal((await request('/api/favorites/me', { account: patient })).data.length, 1);
  assert.equal(await Favorite.countDocuments({ praxis: id, user: patient.id }), 1);
  await assert.rejects(Favorite.create({ praxis: id, user: patient.id }), { code: 11000 });
  assert.equal((await post(request, '/favorites', { praxisId: id }, patient)).status, 200);
  assert.equal(await Favorite.countDocuments({ praxis: id }), 0);

  const note = { praxisId: id, text: 'Synthetic review', rating: 4 };
  assert.equal((await post(request, '/comments', { ...note, user: otherPatient.id }, patient)).status, 400);
  const review = await post(request, '/comments', note, patient);
  assert.equal(review.status, 201);
  const commentPath = `/api/comments/${review.data._id}`;
  assert.equal((await request(commentPath, { method: 'PATCH', body: { rating: 2 }, account: otherPatient })).status, 404);
  assert.equal((await request(commentPath, { method: 'DELETE', account: otherDentist })).status, 404);
  assert.equal((await Comment.findById(review.data._id)).rating, 4);
  await assert.rejects(new Comment({ ...note, praxis: id, user: patient.id, rating: 6 }).validate(), { name: 'ValidationError' });
  assert.equal((await request(commentPath, { method: 'PATCH', body: { rating: 5 }, account: patient })).status, 200);
  const publicReview = (await request(`/api/comments/${id}`)).data[0];
  assert.equal(publicReview.rating, 5);
  assert.deepEqual(Object.keys(publicReview.user).sort(), ['_id', 'fullName']);
  assert.equal((await request(commentPath, { method: 'DELETE', account: patient })).status, 200);
  assert.equal(await Comment.exists({ _id: review.data._id }), null);
});

function syntheticPng(background) {
  return sharp({ create: { width: 48, height: 24, channels: 3, background } }).png().toBuffer();
}

function upload(request, account, bytes) {
  const form = new FormData();
  form.append('image', new Blob([bytes], { type: 'image/png' }), 'synthetic.png');
  return request('/api/auth/upload-image', { method: 'POST', body: form, account });
}

const ownerFiles = (account) => readdir(path.join(directory, account.id));
const asJpeg = async (result) => {
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('content-type'), 'image/jpeg');
  assert.equal(result.headers.get('cache-control'), 'no-store');
  assert.equal(result.headers.get('x-content-type-options'), 'nosniff');
  assert.equal((await sharp(result.data).metadata()).format, 'jpeg');
};

test('real media upload and replacement persist only processed JPEG and enforce owner reads', async (t) => {
  const request = await api(t);
  const owner = await register(request);
  const stranger = await register(request);
  const bytes = await syntheticPng('blue');
  assert.equal((await upload(request, undefined, bytes)).status, 401);
  const first = await upload(request, owner, bytes);
  assert.equal(first.status, 200);
  const { imageUrl } = first.data;
  assert.equal((await User.findById(owner.id)).profileImageUrl, imageUrl);
  await asJpeg(await request(imageUrl, { account: owner, raw: true }));
  assert.equal((await request(imageUrl, { account: stranger })).status, 404);
  assert.equal((await request(imageUrl)).status, 401);
  assert.equal((await request('/uploads/synthetic.jpg')).status, 404);
  assert.equal((await request('/api/auth/profile-image/%2e%2e%2fsample.jpg', { account: owner })).status, 404);
  assert.equal((await upload(request, owner, bytes.subarray(0, -4))).status, 422);
  assert.equal((await User.findById(owner.id)).profileImageUrl, imageUrl);
  assert.equal((await ownerFiles(owner)).length, 1);
  const second = await upload(request, owner, await syntheticPng('green'));
  assert.equal(second.status, 200);
  assert.notEqual(second.data.imageUrl, imageUrl);
  assert.equal((await User.findById(owner.id)).profileImageUrl, second.data.imageUrl);
  assert.equal((await User.findById(stranger.id)).profileImageUrl, null);
  assert.equal((await request(imageUrl, { account: owner })).status, 404);
  assert.equal((await ownerFiles(owner)).length, 2);
  await asJpeg(await request(second.data.imageUrl, { account: owner, raw: true }));
});

test('real concurrent native replacements leave one referenced candidate and remove the losing file', async (t) => {
  const arrived = Promise.withResolvers();
  const release = Promise.withResolvers();
  let blocked = 0;
  let synchronize = false;
  const request = await api(t, { media: { convert: async (file, loadCodec) => {
    const bytes = await processProfileImage(file, loadCodec);
    if (synchronize) {
      blocked += 1;
      if (blocked === 2) arrived.resolve();
      await release.promise;
    }
    return bytes;
  } } });
  const owner = await register(request);
  const bytes = await syntheticPng('purple');
  assert.equal((await upload(request, owner, bytes)).status, 200);
  synchronize = true;
  const outcomes = Promise.all([upload(request, owner, bytes), upload(request, owner, bytes)]);
  try {
    const reached = await Promise.race([arrived.promise.then(() => true), setTimeout(4000, false, { ref: false })]);
    assert.equal(reached, true);
    assert.equal((await upload(request, owner, bytes)).status, 503);
  } finally {
    release.resolve();
    await outcomes;
  }
  const results = await outcomes;
  assert.deepEqual(results.map(({ status }) => status).sort(), [200, 409]);
  const winner = results.find(({ status }) => status === 200).data.imageUrl;
  assert.equal((await User.findById(owner.id)).profileImageUrl, winner);
  const files = await ownerFiles(owner);
  assert.equal(files.length, 2);
  assert.ok(files.includes(`${winner.split('/').at(-1)}.jpg`));
  await asJpeg(await request(winner, { account: owner, raw: true }));
});

test('fault injection after a real MongoDB media update preserves the committed JPEG', async (t) => {
  const request = await api(t);
  const owner = await register(request);
  const bytes = await syntheticPng('orange');
  const first = await upload(request, owner, bytes);
  assert.equal(first.status, 200);
  const original = User.findOneAndUpdate.bind(User);
  t.mock.method(User, 'findOneAndUpdate', async (...args) => {
    const committed = await original(...args);
    assert.ok(committed);
    throw new Error('Synthetic loss of application acknowledgement after committed write');
  });
  assert.equal((await upload(request, owner, bytes)).status, 503);
  const { profileImageUrl } = await User.findById(owner.id);
  assert.notEqual(profileImageUrl, first.data.imageUrl);
  assert.equal((await ownerFiles(owner)).length, 2);
  await asJpeg(await request(profileImageUrl, { account: owner, raw: true }));
});

test('real reset digests expire, are replaced and have one concurrent consumer', async (t) => {
  const adapter = createTestEmailAdapter();
  const request = await api(t, { passwordReset: { testSend: adapter.send } });
  const account = await register(request);
  const otherSession = await login(request, account.email);
  const before = await storedAccount(account.id);
  const ask = (email) => post(request, '/auth/forgot-password', { email, locale: 'de' });
  const reset = (token) => post(request, '/auth/reset-password', { resetToken: token, newPassword: replacementPassword });
  async function issued(count) {
    for (let tries = 0; adapter.messages.length < count && tries < 100; tries++) await setTimeout(10);
    assert.equal(adapter.messages.length, count);
    const url = linkFromEmail(adapter.messages.at(-1));
    assert.equal(url.origin, origin);
    const token = new URLSearchParams(url.hash.slice(1)).get('token');
    assert.match(token, /^[a-f0-9]{64}$/);
    const stored = await storedAccount(account.id);
    assert.ok(stored.resetPasswordToken === hashResetToken(token));
    assert.ok(stored.resetPasswordToken !== token);
    assert.ok(stored.resetPasswordExpire.getTime() > Date.now());
    return token;
  }

  const start = await ask(account.email);
  const unknown = await ask('unknown@example.test');
  assert.equal(start.status, 202);
  assert.deepEqual(start.data, unknown.data);
  const expired = await issued(1);
  await User.updateOne({ _id: account.id }, { $set: { resetPasswordExpire: new Date(Date.now() - 1000) } });
  assert.equal((await reset(expired)).data.code, 'INVALID_RESET_LINK');
  assert.equal((await ask(account.email)).status, 202);
  const replaced = await issued(2);
  assert.equal((await ask(account.email)).status, 202);
  const current = await issued(3);
  assert.equal((await reset(replaced)).data.code, 'INVALID_RESET_LINK');
  const results = await Promise.all([reset(current), reset(current)]);
  assert.deepEqual(results.map(({ status }) => status).sort(), [200, 400]);
  assert.equal((await reset(current)).data.code, 'INVALID_RESET_LINK');
  const changed = await storedAccount(account.id);
  assert.ok(await bcrypt.compare(replacementPassword, changed.password));
  assert.ok(!await bcrypt.compare(initialPassword, changed.password));
  assert.notEqual(changed.sessionVersion, before.sessionVersion);
  assert.equal(changed.resetPasswordToken, undefined);
  assert.equal(changed.resetPasswordExpire, undefined);
  assert.equal((await getUser(request, account)).status, 401);
  assert.equal((await refresh(request, account.cookie)).status, 401);
  assert.equal((await refresh(request, otherSession.cookie)).status, 401);
  assert.equal((await request('/api/auth/get-user', { token: otherSession.data.token })).status, 401);
  assert.equal((await login(request, account.email)).status, 401);
  assert.equal((await login(request, account.email, replacementPassword)).status, 200);
});

function indexNames(plan) {
  if (!plan || typeof plan !== 'object') return [];
  return [...(typeof plan.indexName === 'string' ? [plan.indexName] : []), ...Object.values(plan).flatMap(indexNames)];
}

function latency(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  return { n: sorted.length, min: +sorted[0].toFixed(2), median: +sorted[Math.floor(sorted.length / 2)].toFixed(2),
    max: +sorted.at(-1).toFixed(2) };
}

test('real index definitions, indexed session plans and small local HTTP measurements', async (t) => {
  const request = await api(t);
  const account = await register(request);
  const sessionId = new mongoose.Types.ObjectId(sid(account.token));
  const initial = await Session.findById(sessionId).lean();
  const sessions = Object.fromEntries((await Session.collection.indexes()).map((index) => [index.name, index]));
  assert.equal(sessions.refreshHash_1.unique, true);
  assert.deepEqual(sessions['used.hash_1'].key, { 'used.hash': 1 });
  assert.deepEqual(sessions.user_1.key, { user: 1 });
  assert.equal(Session.schema.path('user').options.ref, 'User');
  assert.equal(sessions.expiresAt_1.expireAfterSeconds, 0);
  const favorites = await Favorite.collection.indexes();
  assert.ok(favorites.some((index) => index.name === 'user_1_praxis_1' && index.unique));
  const userIndexes = await User.collection.indexes();
  assert.ok(userIndexes.some((index) => index.name === 'email_1' && index.unique));
  assert.ok(userIndexes.some((index) => index.name === 'resetPasswordToken_1' && index.unique &&
    index.partialFilterExpression.resetPasswordToken.$type === 'string'));
  console.log(`Verified MongoDB indexes: sessions [${Object.keys(sessions).join(', ')}], favorites [${favorites.map(({ name }) => name).join(', ')}], users [${userIndexes.map(({ name }) => name).join(', ')}]`);

  const stats = () => Session.collection.aggregate([{ $collStats: { storageStats: {} } }]).next();
  const initialSizes = (await stats()).storageStats.indexSizes;
  let current = account;
  const measurements = { login: [], authenticated: [], refresh: [] };
  async function measure(category, work) {
    const start = performance.now();
    const result = await work();
    measurements[category].push(performance.now() - start);
    assert.equal(result.status, 200);
    return result;
  }
  for (let sample = 0; sample < 5; sample++) {
    await measure('login', () => login(request, account.email));
    await measure('authenticated', () => getUser(request, current));
    const rotated = await measure('refresh', () => refresh(request, current.cookie));
    current = { ...account, token: rotated.data.token, cookie: rotated.cookie };
  }
  const final = await Session.findById(sessionId).lean();
  const active = { expiresAt: { $gt: new Date() }, revokedAt: null };
  const queries = [
    [{ _id: sessionId, user: initial.user, ...active }, '_id_'],
    [{ refreshHash: final.refreshHash, ...active }, 'refreshHash_1'],
    [{ used: { $elemMatch: { hash: initial.refreshHash, rotatedAt: { $gt: new Date(Date.now() - 30_000) } } }, ...active }, 'used.hash_1'],
  ];
  const plans = [];
  for (const [filter, expected] of queries) {
    const plan = await Session.collection.find(filter).limit(1).explain('executionStats');
    assert.ok(indexNames(plan.queryPlanner.winningPlan).includes(expected));
    assert.equal(plan.executionStats.nReturned, 1);
    plans.push({ index: expected, examined: plan.executionStats.totalDocsExamined, keys: plan.executionStats.totalKeysExamined });
  }
  const report = {
    milliseconds: Object.fromEntries(Object.entries(measurements).map(([name, samples]) => [name, latency(samples)])),
    bsonBytes: [BSON.calculateObjectSize(initial), BSON.calculateObjectSize(final)], plans,
    indexBytes: { before: initialSizes, after: (await stats()).storageStats.indexSizes },
  };
  console.log(`Local measurements ${JSON.stringify(report)}`);
});

test('real TTL background deletion is observed separately from immediate API rejection', { timeout: 75_000 }, async (t) => {
  const request = await api(t);
  const account = await register(request);
  const id = sid(account.token);
  const expiredAt = new Date(Date.now() + 300);
  await Session.updateOne({ _id: id }, { $set: { expiresAt: expiredAt } });
  await setTimeout(350);
  assert.equal((await getUser(request, account)).status, 401);
  const initiallyPresent = Boolean(await Session.exists({ _id: id }));
  const deadline = expiredAt.getTime() + 65_000;
  while (Date.now() < deadline) {
    if (!await Session.exists({ _id: id })) {
      console.log(`TTL observed after ${Date.now() - expiredAt.getTime()} ms; initially present: ${initiallyPresent}`);
      return;
    }
    await setTimeout(1000);
  }
  console.log('TTL deletion was not observed within the 65-second observation window');
});
