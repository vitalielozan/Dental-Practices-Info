import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Praxis from '../src/models/Praxis.js';
import Appointment from '../src/models/Appointment.js';
import Favorite from '../src/models/Favorite.js';
import Comment from '../src/models/Comment.js';
import Session from '../src/models/Session.js';
import praxisRoutes from '../src/routes/praxisRoutes.js';
import appointmentRoutes from '../src/routes/appointmentRoutes.js';
import favoriteRoutes from '../src/routes/favoriteRoutes.js';
import commentRoutes from '../src/routes/commentRoutes.js';

process.env.JWT_SECRET = 'synthetic-authorization-test-key-only';
process.env.SESSION_ORIGIN = 'http://localhost:3000';
process.env.NODE_ENV = 'test';
mongoose.set('bufferCommands', false);

const dentistId = new mongoose.Types.ObjectId();
const otherDentistId = new mongoose.Types.ObjectId();
const patientId = new mongoose.Types.ObjectId();
const otherPatientId = new mongoose.Types.ObjectId();
const praxisId = new mongoose.Types.ObjectId();
const appointmentId = new mongoose.Types.ObjectId();
const commentId = new mongoose.Types.ObjectId();
const sid = new mongoose.Types.ObjectId();
const futureDate = new Date(Date.now() + 86_400_000).toISOString();
const app = express();
app.use(express.json());
app.use('/api/praxen', praxisRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/comments', commentRoutes);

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

function tokenFor(id, expiresIn = 600) {
  return jwt.sign({ id, sid }, process.env.JWT_SECRET, {
    expiresIn, issuer: 'dental-practices-api', audience: 'dental-practices-web',
  });
}

function mockUser(t, role = 'patient', id = patientId) {
  t.mock.method(Session, 'findOne', async (filter) =>
    filter._id === String(sid) && filter.user === String(id) ? { version: '0' } : null);
  t.mock.method(User, 'findById', (requestedId) => ({
    select: async () => String(requestedId) === String(id)
      ? { _id: id, role, fullName: 'Synthetic User' } : null,
  }));
}

async function request(path, { method = 'GET', body, token } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, body: response.status === 204 ? null : await response.json() };
}

function practice(owner = dentistId) {
  const value = new Praxis({
    _id: praxisId,
    title: 'Synthetic Dental Practice',
    type: 'Klinik',
    location: 'Test City',
    services: ['Cleaning'],
    workingHours: [{ day: 'Monday', open: '09:00', close: '17:00' }],
    praxis: {
      description: 'Public description',
      address: [{ street: 'Test Street', hausNr: '1', zip: '12345', city: 'Test City' }],
      contactEmail: 'contact@example.test',
      contactPhone: '000',
      user: owner,
    },
  });
  value.save = async () => value;
  value.deleteOne = async () => ({});
  return value;
}

const practiceBody = {
  title: 'Synthetic Dental Practice',
  location: 'Test City',
  workingHours: [{ day: 'Monday', open: '09:00', close: '17:00' }],
  praxis: {
    address: [{ street: 'Test Street', hausNr: '1', zip: '12345', city: 'Test City' }],
    contactEmail: 'contact@example.test',
    contactPhone: '000',
  },
};

test('public practice routes expose only public fields and reject invalid IDs', async (t) => {
  t.mock.method(Praxis, 'find', () => ({
    sort: () => ({ limit: async () => [practice()] }),
  }));
  t.mock.method(Praxis, 'findOne', async () => practice());
  const list = await request('/api/praxen');
  const single = await request(`/api/praxen/${praxisId}`);
  assert.equal(list.status, 200);
  assert.equal(single.status, 200);
  assert.equal(list.body[0].praxis.user, undefined);
  assert.equal(single.body.praxis.user, undefined);
  assert.equal(single.body.praxis.address[0]._id, undefined);
  assert.equal((await request('/api/praxen/invalid')).status, 400);
});

test('protected resource routes deny missing, invalid, and expired JWTs', async () => {
  assert.equal((await request('/api/praxen', { method: 'POST', body: practiceBody })).status, 401);
  assert.equal((await request('/api/favorites/me')).status, 401);
  assert.equal((await request('/api/comments', { method: 'POST', body: {} })).status, 401);
  assert.equal((await request('/api/appointments/me', { token: 'invalid' })).status, 401);
  const expired = tokenFor(patientId, -1);
  assert.equal((await request('/api/appointments/me', { token: expired })).status, 401);
});

test('role restrictions block patients from practice writes and dentist listing', async (t) => {
  mockUser(t);
  const token = tokenFor(patientId);
  assert.equal((await request('/api/praxen', { method: 'POST', body: practiceBody, token })).status, 403);
  assert.equal((await request(`/api/praxen/${praxisId}`, { method: 'PATCH', body: { title: 'Changed' }, token })).status, 403);
  assert.equal((await request(`/api/praxen/user/${dentistId}`, { token })).status, 403);
  assert.equal((await request('/api/appointments/dentist', { token })).status, 403);
});

test('dentist creation derives owner and rejects ownership and nested metadata injection', async (t) => {
  mockUser(t, 'dentist', dentistId);
  t.mock.method(User, 'exists', async () => true);
  let created;
  t.mock.method(Praxis, 'create', async (input) => { created = input; return practice(input.praxis.user); });
  const token = tokenFor(dentistId);
  assert.equal((await request('/api/praxen', {
    method: 'POST', token, body: { ...practiceBody, praxis: { ...practiceBody.praxis, user: otherDentistId } },
  })).status, 400);
  assert.equal((await request('/api/praxen', {
    method: 'POST', token, body: { ...practiceBody, praxis: { ...practiceBody.praxis, address: [{ ...practiceBody.praxis.address[0], _id: String(otherDentistId) }] } },
  })).status, 400);
  const allowed = await request('/api/praxen', { method: 'POST', token, body: practiceBody });
  assert.equal(allowed.status, 201);
  assert.equal(String(created.praxis.user), String(dentistId));
  assert.equal(allowed.body.praxis.user, undefined);
});

test('practice updates and private listings enforce ownership without disclosure', async (t) => {
  mockUser(t, 'dentist', dentistId);
  const ownPractice = practice();
  const update = t.mock.method(Praxis, 'findOneAndUpdate', async (filter, change, options) => {
    assert.deepEqual(filter, { _id: String(praxisId), 'praxis.user': dentistId, archivedAt: null });
    assert.deepEqual(change, { $set: { title: 'Updated Practice', 'praxis.contactPhone': '123' } });
    assert.equal(options.runValidators, true);
    ownPractice.title = change.$set.title;
    ownPractice.praxis.contactPhone = change.$set['praxis.contactPhone'];
    return ownPractice;
  });
  t.mock.method(Praxis, 'find', async (filter) => {
    assert.equal(String(filter['praxis.user']), String(dentistId));
    return [ownPractice];
  });
  const token = tokenFor(dentistId);
  assert.equal((await request(`/api/praxen/user/${otherDentistId}`, { token })).status, 404);
  assert.equal((await request(`/api/praxen/user/${dentistId}`, { token })).status, 200);
  assert.equal((await request(`/api/praxen/${praxisId}`, {
    method: 'PATCH', token, body: { praxis: { user: String(otherDentistId) } },
  })).status, 400);
  assert.equal(update.mock.callCount(), 0);
  const allowed = await request(`/api/praxen/${praxisId}`, {
    method: 'PATCH', token, body: { title: 'Updated Practice', praxis: { contactPhone: '123' } },
  });
  assert.equal(allowed.status, 200);
  assert.equal(allowed.body.title, 'Updated Practice');
  assert.equal(String(ownPractice.praxis.user), String(dentistId));
});

test('another dentist cannot update or delete an unowned practice', async (t) => {
  mockUser(t, 'dentist', otherDentistId);
  const filter = { _id: String(praxisId), 'praxis.user': otherDentistId, archivedAt: null };
  t.mock.method(Praxis, 'findOneAndUpdate', async (value) => {
    assert.deepEqual(value, filter);
    return null;
  });
  const token = tokenFor(otherDentistId);
  assert.equal((await request(`/api/praxen/${praxisId}`, {
    method: 'PATCH', token, body: { title: 'Changed' },
  })).status, 404);
  assert.equal((await request(`/api/praxen/${praxisId}`, { method: 'DELETE', token })).status, 404);
});

test('practice owner archives with the ownership filter on the write itself', async (t) => {
  mockUser(t, 'dentist', dentistId);
  const remove = t.mock.method(Praxis, 'findOneAndUpdate', async (filter, patch) => {
    assert.deepEqual(filter, { _id: String(praxisId), 'praxis.user': dentistId, archivedAt: null });
    assert.ok(patch.$set.archivedAt instanceof Date);
    return practice();
  });
  const result = await request(`/api/praxen/${praxisId}`, {
    method: 'DELETE', token: tokenFor(dentistId),
  });
  assert.equal(result.status, 200);
  assert.equal(remove.mock.callCount(), 1);
});

test('appointment creation uses nested practice owner and rejects client ownership', async (t) => {
  mockUser(t);
  t.mock.method(Praxis, 'findOne', async () => practice());
  t.mock.method(User, 'exists', async (filter) => String(filter._id) === String(dentistId) && filter.role === 'dentist');
  t.mock.method(Appointment, 'exists', async () => false);
  let created;
  t.mock.method(Appointment, 'create', async (input) => { created = input; return { _id: appointmentId, ...input, status: 'pending' }; });
  const token = tokenFor(patientId);
  assert.equal((await request('/api/appointments', {
    method: 'POST', token, body: { praxisId: String(praxisId), date: futureDate, patient: String(otherPatientId) },
  })).status, 400);
  const allowed = await request('/api/appointments', {
    method: 'POST', token, body: { praxisId: String(praxisId), date: futureDate },
  });
  assert.equal(allowed.status, 201);
  assert.equal(String(created.patient), String(patientId));
  assert.equal(String(created.dentist), String(dentistId));
  assert.equal('dentist' in allowed.body, false);
  assert.equal((await request('/api/appointments', {
    method: 'POST', token, body: { praxisId: 'invalid', date: futureDate },
  })).status, 400);
});

test('legacy title appointment lookup escapes regular-expression characters', async (t) => {
  mockUser(t);
  let titleQuery;
  t.mock.method(Praxis, 'find', (filter) => {
    titleQuery = filter.title;
    return { limit: async () => [] };
  });
  const result = await request('/api/appointments', {
    method: 'POST', token: tokenFor(patientId),
    body: { praxisTitle: 'Dental (East)', date: futureDate },
  });
  assert.equal(result.status, 404);
  assert.equal(titleQuery.test('Dental (East)'), true);
  assert.equal(titleQuery.test('Dental East'), false);
});

test('dentists cannot create patient appointments or use patient listing', async (t) => {
  mockUser(t, 'dentist', dentistId);
  const token = tokenFor(dentistId);
  assert.equal((await request('/api/appointments', {
    method: 'POST', token, body: { praxisId: String(praxisId), date: '2027-01-01' },
  })).status, 403);
  assert.equal((await request('/api/appointments/me', { token })).status, 403);
});

test('dentist appointment listing filters by currently owned practices', async (t) => {
  mockUser(t, 'dentist', dentistId);
  t.mock.method(Praxis, 'find', async () => [practice()]);
  let filter;
  t.mock.method(Appointment, 'find', (value) => {
    filter = value;
    return { populate() { return this; }, then(resolve) { return Promise.resolve([]).then(resolve); } };
  });
  const result = await request('/api/appointments/dentist', { token: tokenFor(dentistId) });
  assert.equal(result.status, 200);
  assert.deepEqual(filter, { praxis: { $in: [praxisId] } });
});

test('appointment cancellation requires patient or verified current practice owner', async (t) => {
  mockUser(t);
  t.mock.method(Appointment, 'findById', async () => ({
    patient: otherPatientId, praxis: praxisId, dentist: dentistId,
  }));
  const remove = t.mock.method(Appointment, 'findOneAndUpdate', async () => null);
  const denied = await request(`/api/appointments/${appointmentId}`, {
    method: 'DELETE', token: tokenFor(patientId),
  });
  assert.equal(denied.status, 404);
  assert.equal(remove.mock.callCount(), 0);
  assert.equal((await request('/api/appointments/invalid', {
    method: 'DELETE', token: tokenFor(patientId),
  })).status, 400);
});

test('practice ownership, not stored dentist field, authorizes dentist cancellation', async (t) => {
  mockUser(t, 'dentist', dentistId);
  t.mock.method(Appointment, 'findById', async () => ({
    patient: otherPatientId, praxis: praxisId, dentist: otherDentistId, status: 'pending', date: futureDate,
  }));
  t.mock.method(Praxis, 'findOne', async (filter) => {
    assert.deepEqual(filter, { _id: praxisId, 'praxis.user': dentistId });
    return practice();
  });
  const remove = t.mock.method(Appointment, 'findOneAndUpdate', async (filter, patch) => {
    assert.equal(filter._id, String(appointmentId));
    assert.equal(filter.praxis, praxisId);
    assert.deepEqual(filter.status, { $in: ['pending', null] });
    return { _id: appointmentId, praxis: praxisId, ...patch.$set, date: futureDate };
  });
  const result = await request(`/api/appointments/${appointmentId}`, {
    method: 'DELETE', token: tokenFor(dentistId),
  });
  assert.equal(result.status, 200);
  assert.equal(remove.mock.callCount(), 1);
});

test('a dentist listed on the appointment cannot cancel it without practice ownership', async (t) => {
  mockUser(t, 'dentist', otherDentistId);
  t.mock.method(Appointment, 'findById', async () => ({
    patient: patientId, praxis: praxisId, dentist: otherDentistId,
  }));
  t.mock.method(Praxis, 'findOne', async (filter) => {
    assert.deepEqual(filter, { _id: praxisId, 'praxis.user': otherDentistId });
    return null;
  });
  const remove = t.mock.method(Appointment, 'findOneAndUpdate', async () => null);
  const denied = await request(`/api/appointments/${appointmentId}`, {
    method: 'DELETE', token: tokenFor(otherDentistId),
  });
  assert.equal(denied.status, 404);
  assert.equal(remove.mock.callCount(), 0);
});

test('patient appointment listing and cancellation use the authenticated patient', async (t) => {
  mockUser(t);
  let filter;
  t.mock.method(Appointment, 'find', (value) => {
    filter = value;
    return { populate: async () => [] };
  });
  const token = tokenFor(patientId);
  assert.equal((await request('/api/appointments/me', { token })).status, 200);
  assert.deepEqual(filter, { patient: patientId });
  t.mock.method(Appointment, 'findById', async () => ({
    patient: patientId, praxis: praxisId, status: 'pending', date: futureDate,
  }));
  const remove = t.mock.method(Appointment, 'findOneAndUpdate', async (value, patch) => {
    assert.equal(value._id, String(appointmentId));
    assert.equal(value.patient, patientId);
    return { _id: appointmentId, praxis: praxisId, ...patch.$set, date: futureDate };
  });
  assert.equal((await request(`/api/appointments/${appointmentId}`, {
    method: 'DELETE', token,
  })).status, 200);
  assert.equal(remove.mock.callCount(), 1);
});

test('favorite routes enforce patient role, own account, and valid practice', async (t) => {
  mockUser(t);
  t.mock.method(Praxis, 'exists', async () => true);
  let filter;
  const remove = t.mock.method(Favorite, 'deleteOne', async () => ({}));
  const create = t.mock.method(Favorite, 'updateOne', async (value, _change, options) => {
    filter = value;
    assert.equal(options.upsert, true);
  });
  const token = tokenFor(patientId);
  assert.equal((await request(`/api/favorites/${praxisId}`, {
    method: 'PUT', token, body: { user: String(otherPatientId) },
  })).status, 400);
  assert.equal((await request('/api/favorites/invalid', {
    method: 'PUT', token,
  })).status, 400);
  assert.equal(remove.mock.callCount(), 0);
  assert.equal(create.mock.callCount(), 0);
  const allowed = await request(`/api/favorites/${praxisId}`, {
    method: 'PUT', token,
  });
  assert.equal(allowed.status, 204);
  assert.equal(String(filter.user), String(patientId));
  assert.equal(String(filter.praxis), String(praxisId));
});

test('dentists cannot manage patient favorites', async (t) => {
  mockUser(t, 'dentist', dentistId);
  const token = tokenFor(dentistId);
  assert.equal((await request('/api/favorites/me', { token })).status, 403);
  assert.equal((await request(`/api/favorites/${praxisId}`, {
    method: 'PUT', token,
  })).status, 403);
});

test('favorite listing queries only the authenticated patient and sanitizes practice', async (t) => {
  mockUser(t);
  let filter;
  t.mock.method(Favorite, 'find', (value) => {
    filter = value;
    return { populate: async () => [{ _id: new mongoose.Types.ObjectId(), user: patientId, praxis: practice() }] };
  });
  const result = await request('/api/favorites/me', { token: tokenFor(patientId) });
  assert.equal(result.status, 200);
  assert.deepEqual(filter, { user: patientId });
  assert.equal(result.body[0].praxis.praxis.user, undefined);
});

test('public comments exclude private user fields and validate IDs', async (t) => {
  t.mock.method(Praxis, 'exists', async () => true);
  t.mock.method(Comment, 'find', () => ({
    populate() { return this; },
    sort: async () => [{
      _id: commentId, text: 'Synthetic feedback', rating: 5, praxis: praxisId,
      user: { _id: patientId, fullName: 'Synthetic Patient', email: 'private@example.test', password: 'secret' },
    }],
  }));
  const result = await request(`/api/comments/${praxisId}`);
  assert.equal(result.status, 200);
  assert.deepEqual(result.body[0].user, { _id: String(patientId), fullName: 'Synthetic Patient' });
  assert.equal((await request('/api/comments/invalid')).status, 400);
});

test('comment creation rejects impersonation and invalid rating', async (t) => {
  mockUser(t);
  const token = tokenFor(patientId);
  assert.equal((await request('/api/comments', {
    method: 'POST', token, body: { praxisId: String(praxisId), text: 'Synthetic feedback', rating: 6 },
  })).status, 400);
  assert.equal((await request('/api/comments', {
    method: 'POST', token, body: { praxisId: String(praxisId), text: 'Synthetic feedback', rating: 5, user: String(otherPatientId) },
  })).status, 400);
});

test('an account with an unsupported role cannot write comments', async (t) => {
  mockUser(t, 'unsupported');
  const lookup = t.mock.method(Praxis, 'exists', async () => true);
  const save = t.mock.method(Comment.prototype, 'save', async () => {});
  const result = await request('/api/comments', {
    method: 'POST', token: tokenFor(patientId),
    body: { praxisId: String(praxisId), text: 'Synthetic feedback', rating: 5 },
  });
  assert.equal(result.status, 403);
  assert.equal(lookup.mock.callCount(), 0);
  assert.equal(save.mock.callCount(), 0);
});

test('valid comment creation derives author and returns only public fields', async (t) => {
  mockUser(t);
  t.mock.method(Praxis, 'exists', async () => true);
  let saved;
  t.mock.method(Comment.prototype, 'save', async function () {
    saved = this;
    return this;
  });
  t.mock.method(Comment.prototype, 'populate', async function () {
    return this;
  });
  const result = await request('/api/comments', {
    method: 'POST', token: tokenFor(patientId),
    body: { praxisId: String(praxisId), text: 'Synthetic feedback', rating: 5 },
  });
  assert.equal(result.status, 201);
  assert.equal(String(saved.user), String(patientId));
  assert.equal(result.body.user._id, String(patientId));
  assert.equal('password' in result.body, false);
  assert.equal('__v' in result.body, false);
});

test('comment modification is scoped to the authenticated author', async (t) => {
  mockUser(t);
  const filter = { _id: String(commentId), user: patientId };
  t.mock.method(Comment, 'findOne', async (value) => {
    assert.deepEqual(value, filter);
    return null;
  });
  const update = t.mock.method(Comment, 'findOneAndUpdate', () => assert.fail('denied edit reached the write'));
  t.mock.method(Comment, 'deleteOne', async (value) => {
    assert.deepEqual(value, filter);
    return { deletedCount: 0 };
  });
  const token = tokenFor(patientId);
  assert.equal((await request(`/api/comments/${commentId}`, {
    method: 'PATCH', token, body: { text: 'Changed text' },
  })).status, 404);
  assert.equal((await request(`/api/comments/${commentId}`, {
    method: 'DELETE', token,
  })).status, 404);
  assert.equal((await request(`/api/comments/${commentId}`, {
    method: 'PATCH', token, body: { user: String(patientId) },
  })).status, 400);
  assert.equal(update.mock.callCount(), 0);
});

test('comment author may update allowed fields without changing authorship', async (t) => {
  mockUser(t);
  const comment = new Comment({
    _id: commentId, text: 'Original text', rating: 4, user: patientId, praxis: praxisId,
  });
  t.mock.method(Comment, 'findOne', async () => comment);
  t.mock.method(Praxis, 'exists', async () => true);
  t.mock.method(Comment, 'findOneAndUpdate', (filter, change, options) => {
    assert.deepEqual(filter, { _id: String(commentId), user: patientId, praxis: praxisId });
    assert.deepEqual(change, { $set: { text: 'Updated text', rating: 5 } });
    assert.equal(options.runValidators, true);
    comment.set(change.$set);
    return { populate: async () => comment };
  });
  const result = await request(`/api/comments/${commentId}`, {
    method: 'PATCH', token: tokenFor(patientId),
    body: { text: 'Updated text', rating: 5 },
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.text, 'Updated text');
  assert.equal(result.body.rating, 5);
  assert.equal(String(comment.user), String(patientId));
  assert.equal(result.body.user._id, String(patientId));
});
