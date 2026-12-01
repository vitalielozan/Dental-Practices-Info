import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import Session from '../src/models/Session.js';
import User from '../src/models/User.js';
import { createProfileMediaRouter } from '../src/routes/profileMediaRoutes.js';
import { MAX_UPLOAD_BYTES } from '../src/middleware/uploadMiddleware.js';
import { processProfileImage } from '../src/services/imageProcessor.js';
import { profileImageUrl } from '../src/services/profileImageRef.js';
import { writePrivateImage } from '../src/services/privateImageStorage.js';
import { serializeOwnUser } from '../src/services/userSerializer.js';

process.env.NODE_ENV = 'test';
process.env.SESSION_ORIGIN = 'http://localhost:3000';
process.env.JWT_SECRET = randomBytes(32).toString('hex');
delete process.env.PROFILE_IMAGE_UPLOAD_ENABLED;
mongoose.set('bufferCommands', false);

// Synthetic 1 by 1 blue image. Tests exercise Express, multipart and the real file
// store, while MongoDB and the Sharp decoder are test doubles.
const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAABAAEDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD896KKK/1TPhz/2Q==', 'base64');

function codec(data, { invalidPixels = false, dimensions = [1, 1], pages = 1 } = {}) {
  return (input, config) => {
    assert.ok(input.equals(data));
    assert.equal(config.failOn, 'warning');
    assert.equal(config.limitInputPixels, 16_000_000);
    assert.equal(config.autoOrient, true);
    return {
      metadata: async () => ({ format: 'jpeg', width: dimensions[0], height: dimensions[1], pages }),
      resize(width, height, options) {
        assert.deepEqual([width, height, options.withoutEnlargement], [1024, 1024, true]);
        return this;
      },
      flatten() { return this; },
      jpeg() { return this; },
      timeout() { return this; },
      toBuffer: async (options) => {
        assert.deepEqual(options, { resolveWithObject: true });
        if (invalidPixels) throw new Error('Synthetic codec rejection');
        return { data: jpeg, info: { format: 'jpeg', width: 1, height: 1 } };
      },
    };
  };
}

async function setup(t, {
  convert = (file) => processProfileImage(file, async () => codec(jpeg)),
  enabled = true, update = 'normal', badDirectory = false, loadCodec = () => codec(jpeg),
} = {}) {
  const tmp = await realpath(os.tmpdir());
  const directory = await mkdtemp(path.join(tmp, 'dental-media-test-'));
  t.after(async () => {
    const resolved = await realpath(directory);
    assert.equal(path.dirname(resolved), tmp);
    assert.ok(path.basename(resolved).startsWith('dental-media-test-'));
    await rm(resolved, { recursive: true });
  });
  const storage = badDirectory ? path.join(directory, 'file-instead-of-directory') : directory;
  if (badDirectory) await writeFile(storage, 'synthetic filesystem error');

  const ids = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
  const users = ids.map((_id) => ({ _id, role: 'patient', fullName: 'Synthetic User', profileImageUrl: null }));
  const sids = ids.map(() => String(new mongoose.Types.ObjectId()));
  const revoked = new Set();
  t.mock.method(Session, 'findOne', async (filter) => {
    const i = sids.indexOf(filter._id);
    return i >= 0 && !revoked.has(filter._id) && String(ids[i]) === filter.user && filter.revokedAt === null
      ? { version: '0' } : null;
  });
  t.mock.method(User, 'findById', (id) => ({
    select: async () => users.find((user) => String(user._id) === id),
  }));
  const replace = t.mock.method(User, 'findOneAndUpdate', async (filter, patch, options) => {
    assert.deepEqual(Object.keys(filter).sort(), ['_id', 'profileImageUrl']);
    assert.deepEqual(options.writeConcern, { w: 'majority' });
    const user = users.find((candidate) => String(candidate._id) === String(filter._id));
    if (update === 'uncertain') throw new Error('Synthetic database write failure');
    if (update === 'conflict' || !user || user.profileImageUrl !== filter.profileImageUrl) return null;
    user.profileImageUrl = patch.$set.profileImageUrl;
    return { ...user };
  });
  const token = (index = 0) => jwt.sign({ id: String(ids[index]), sid: sids[index] }, process.env.JWT_SECRET, {
    algorithm: 'HS256', issuer: 'dental-practices-api', audience: 'dental-practices-web', expiresIn: 600,
  });

  const app = express();
  app.use(express.json());
  const options = { directory: storage, convert, loadCodec };
  if (enabled !== null) options.uploadEnabled = () => enabled;
  app.use('/api/auth', createProfileMediaRouter(options));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const request = (url, opts = {}) => fetch(`http://127.0.0.1:${server.address().port}${url}`, {
    signal: AbortSignal.timeout(5000), ...opts,
  });
  const upload = ({
    bytes = jpeg, type = 'image/jpeg', name = 'profile.jpg', bearer = token(), fields = {},
  } = {}) => {
    const form = new FormData();
    form.append('image', new Blob([bytes], { type }), name);
    for (const [field, value] of Object.entries(fields)) form.append(field, value);
    return request('/api/auth/upload-image', {
      method: 'POST', headers: bearer ? { Authorization: `Bearer ${bearer}` } : {}, body: form,
    });
  };
  const get = (url, bearer = token()) =>
    request(url, { headers: bearer ? { Authorization: `Bearer ${bearer}` } : {} });
  const put = (body) => request('/api/auth/update-image', {
    method: 'PUT', headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const seed = async (index = 0) => {
    const id = randomUUID();
    await writePrivateImage(directory, ids[index], id, jpeg);
    users[index].profileImageUrl = profileImageUrl(id);
    return { id, url: users[index].profileImageUrl };
  };
  return { directory, ids, users, revoked, sids, token, request, upload, get, put, seed, replace };
}

test('uploads require a valid and active session before multipart processing', async (t) => {
  const env = await setup(t);
  assert.equal((await env.upload({ bearer: null })).status, 401);
  assert.equal((await env.upload({ bearer: 'invalid' })).status, 401);
  env.revoked.add(env.sids[0]);
  assert.equal((await env.upload()).status, 401);
  assert.equal(env.replace.mock.callCount(), 0);
  assert.deepEqual(await readdir(env.directory), []);
});

test('cross-account edits, arbitrary image URLs and multipart ownership fields are rejected', async (t) => {
  const env = await setup(t);
  const other = await env.seed(1);
  assert.equal((await env.put({ userId: String(env.ids[1]), profileImageUrl: other.url })).status, 403);
  assert.equal((await env.put({ profileImageUrl: other.url })).status, 400);
  assert.equal((await env.put({ profileImageUrl: 'https://other.example.test/image.jpg' })).status, 400);
  assert.equal((await env.upload({ fields: { userId: String(env.ids[1]) } })).status, 400);
  assert.equal(env.replace.mock.callCount(), 0);
});

test('rejects unsupported MIME types, executable extensions and SVG', async (t) => {
  const env = await setup(t);
  assert.equal((await env.upload({ type: 'application/octet-stream' })).status, 415);
  assert.equal((await env.upload({ name: 'profile.exe' })).status, 415);
  assert.equal((await env.upload({ name: 'profile.svg', type: 'image/svg+xml', bytes: '<svg/>' })).status, 415);
  assert.deepEqual(await readdir(env.directory), []);
});

test('rejects disagreement between extension, MIME and content signature', async (t) => {
  const env = await setup(t);
  assert.equal((await env.upload({ name: 'profile.png' })).status, 415);
  assert.equal((await env.upload({ name: 'profile.png', type: 'image/png' })).status, 415);
  assert.equal(env.replace.mock.callCount(), 0);
});

test('rejects malformed JPEG pixels after the preliminary file checks', async (t) => {
  const env = await setup(t, {
    convert: (file) => processProfileImage(file, async () => codec(jpeg, { invalidPixels: true })),
  });
  assert.equal((await env.upload()).status, 422);
  assert.deepEqual(await readdir(env.directory), []);
});

test('rejects oversized uploads before the decoder is called', async (t) => {
  let conversions = 0;
  const env = await setup(t, { convert: () => { conversions += 1; } });
  assert.equal((await env.upload({ bytes: Buffer.alloc(MAX_UPLOAD_BYTES + 1) })).status, 413);
  assert.equal(conversions, 0);
  assert.deepEqual(await readdir(env.directory), []);
});

test('rejects excessive dimensions, pixel counts and animated or multipage inputs', async (t) => {
  let options;
  const env = await setup(t, {
    convert: (file) => processProfileImage(file, async () => codec(jpeg, options)),
  });
  for (const info of [{ dimensions: [4097, 1] }, { dimensions: [4096, 4096] }, { pages: 2 }]) {
    options = info;
    assert.equal((await env.upload()).status, 422);
  }
  assert.equal(env.replace.mock.callCount(), 0);
});

test('rejects unsafe names without stripping attacker-supplied path components', async (t) => {
  const env = await setup(t);
  for (const name of ['../profile.jpg', 'folder\\profile.jpg', 'CON.jpg']) {
    assert.equal((await env.upload({ name })).status, 400);
  }
  assert.deepEqual(await readdir(env.directory), []);
});

test('a completed synthetic upload writes the JPEG and changes only the authenticated profile', async (t) => {
  const env = await setup(t);
  const old = await env.seed();
  const response = await env.upload();
  assert.equal(response.status, 200);
  const { imageUrl, user } = await response.json();
  assert.match(imageUrl, /^\/api\/auth\/profile-image\/[a-f0-9-]{36}$/);
  assert.notEqual(imageUrl, old.url);
  assert.equal(user._id, String(env.ids[0]));
  assert.equal(user.profileImageUrl, imageUrl);
  assert.equal(env.users[1].profileImageUrl, null);
  const download = await env.get(imageUrl);
  assert.equal(download.status, 200);
  assert.equal(download.headers.get('content-type'), 'image/jpeg');
  assert.equal(download.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(download.headers.get('cache-control'), 'no-store');
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), jpeg);
  assert.equal((await env.get(old.url)).status, 404);
  assert.deepEqual(await readFile(path.join(env.directory, String(env.ids[0]), `${old.id}.jpg`)), jpeg);
});

test('an image cannot be read with another user session, no session or a traversal path', async (t) => {
  const env = await setup(t);
  const { url } = await env.seed();
  assert.equal((await env.get(url, null)).status, 401);
  assert.equal((await env.get(url, env.token(1))).status, 404);
  assert.equal((await env.get('/api/auth/profile-image/%2e%2e%2fother.jpg')).status, 404);
  env.revoked.add(env.sids[0]);
  assert.equal((await env.get(url)).status, 401);
});

test('decode failure preserves the previous image and creates no filesystem candidate', async (t) => {
  const env = await setup(t, {
    convert: (file) => processProfileImage(file, async () => codec(jpeg, { invalidPixels: true })),
  });
  const old = await env.seed();
  assert.equal((await env.upload()).status, 422);
  assert.equal(env.users[0].profileImageUrl, old.url);
  assert.deepEqual(await readdir(path.join(env.directory, String(env.ids[0]))), [`${old.id}.jpg`]);
  assert.equal((await env.get(old.url)).status, 200);
});

test('a definite reference conflict removes only the candidate and preserves the existing file', async (t) => {
  const env = await setup(t, { update: 'conflict' });
  const old = await env.seed();
  assert.equal((await env.upload()).status, 409);
  assert.equal(env.users[0].profileImageUrl, old.url);
  assert.deepEqual(await readdir(path.join(env.directory, String(env.ids[0]))), [`${old.id}.jpg`]);
});

test('an ambiguous database failure retains the candidate without changing the prior reference in the fixture', async (t) => {
  const env = await setup(t, { update: 'uncertain' });
  const old = await env.seed();
  assert.equal((await env.upload()).status, 503);
  assert.equal(env.users[0].profileImageUrl, old.url);
  const files = await readdir(path.join(env.directory, String(env.ids[0])));
  assert.equal(files.length, 2);
  assert.ok(files.includes(`${old.id}.jpg`));
  assert.equal((await env.get(old.url)).status, 200);
});

test('a filesystem write failure preserves the stored reference', async (t) => {
  const env = await setup(t, { badDirectory: true });
  env.users[0].profileImageUrl = profileImageUrl(randomUUID());
  const old = env.users[0].profileImageUrl;
  assert.equal((await env.upload()).status, 503);
  assert.equal(env.users[0].profileImageUrl, old);
  assert.equal(env.replace.mock.callCount(), 0);
});

test('incomplete multipart uploads leave no files or database updates', async (t) => {
  const env = await setup(t);
  const response = await env.request('/api/auth/upload-image', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.token()}`,
      'Content-Type': 'multipart/form-data; boundary=synthetic-boundary',
    },
    body: '--synthetic-boundary\r\nContent-Disposition: form-data; name="image"; filename="photo.jpg"\r\nContent-Type: image/jpeg\r\n\r\npartial',
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await readdir(env.directory), []);
  assert.equal(env.replace.mock.callCount(), 0);
});

test('upload is disabled by default and a missing decoder never publishes raw originals', async (t) => {
  const disabled = await setup(t, { enabled: null });
  assert.equal((await disabled.upload()).status, 503);
  assert.deepEqual(await readdir(disabled.directory), []);
  const bytes = await processProfileImage({ buffer: jpeg, mimetype: 'image/jpeg' }, async () => null)
    .catch((error) => error);
  assert.equal(bytes.status, 503);
});

test('enabled uploads fail closed before multipart intake if the codec is unavailable', async (t) => {
  let loadCodec = () => null;
  const env = await setup(t, { loadCodec: () => loadCodec() });
  assert.equal((await env.upload({ bytes: Buffer.alloc(MAX_UPLOAD_BYTES + 1) })).status, 503);
  loadCodec = () => { throw new Error('Synthetic native initialization failure'); };
  assert.equal((await env.upload()).status, 503);
  assert.deepEqual(await readdir(env.directory), []);
  assert.equal(env.replace.mock.callCount(), 0);
});

test('legacy and external references are omitted from the user response without rewriting them', () => {
  for (const url of ['/uploads/old.jpg', 'https://other.example.test/img.jpg']) {
    const user = { profileImageUrl: url };
    assert.equal(serializeOwnUser(user).profileImageUrl, null);
    assert.equal(user.profileImageUrl, url);
  }
});
