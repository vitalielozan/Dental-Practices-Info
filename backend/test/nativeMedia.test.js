import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { access, mkdtemp, readFile, readdir, realpath, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { crc32 } from 'node:zlib';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import sharp from 'sharp';
import { MAX_UPLOAD_BYTES } from '../src/middleware/uploadMiddleware.js';
import Session from '../src/models/Session.js';
import User from '../src/models/User.js';
import { createProfileMediaRouter } from '../src/routes/profileMediaRoutes.js';
import { loadImageCodec, MAX_ENCODED_BYTES, processProfileImage } from '../src/services/imageProcessor.js';

function solid(width, height, background = '#2040b0', channels = 3) {
  return sharp({ create: { width, height, channels, background } });
}

function normalize(buffer, format) {
  return processProfileImage({ buffer, mimetype: `image/${format}` });
}

async function assertJpeg(output, width, height) {
  const { info } = await sharp(output, { failOn: 'warning' }).raw().toBuffer({ resolveWithObject: true });
  const metadata = await sharp(output).metadata();
  assert.equal(metadata.format, 'jpeg');
  assert.deepEqual([info.width, info.height, info.channels], [width, height, 3]);
  assert.ok(output.length <= MAX_ENCODED_BYTES);
}

function pngChunk(type, payload) {
  const header = Buffer.alloc(8);
  header.writeUInt32BE(payload.length);
  header.write(type, 4, 'ascii');
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(payload, crc32(header.subarray(4))));
  return Buffer.concat([header, payload, checksum]);
}

function animatedPng(png) {
  const animation = Buffer.alloc(8);
  animation.writeUInt32BE(2);
  const frame = Buffer.alloc(26);
  frame.writeUInt32BE(png.readUInt32BE(16), 4);
  frame.writeUInt32BE(png.readUInt32BE(20), 8);
  frame.writeUInt16BE(1, 20);
  frame.writeUInt16BE(10, 22);
  const secondFrame = Buffer.from(frame);
  secondFrame.writeUInt32BE(1);
  let idat = 33;
  while (idat + 8 < png.length && png.toString('ascii', idat + 4, idat + 8) !== 'IDAT') {
    idat += 12 + png.readUInt32BE(idat);
  }
  assert.ok(idat + 8 < png.length);
  const idatLength = png.readUInt32BE(idat);
  const end = idat + 12 + idatLength;
  assert.equal(png.toString('ascii', end + 4, end + 8), 'IEND');
  const frameData = Buffer.concat([Buffer.from([0, 0, 0, 2]), png.subarray(idat + 8, end - 4)]);
  return Buffer.concat([
    png.subarray(0, idat), pngChunk('acTL', animation), pngChunk('fcTL', frame),
    png.subarray(idat, end), pngChunk('fcTL', secondFrame), pngChunk('fdAT', frameData), png.subarray(end),
  ]);
}

test('native codec initializes and passes its JPEG, PNG and WebP probe', async () => {
  const codec = await loadImageCodec();
  assert.equal(codec, sharp);
  assert.ok(codec.versions.sharp);
  assert.ok(codec.versions.vips);
  assert.equal(codec.cache().items.max, 0);
  assert.equal(codec.concurrency(), 1);
});

for (const format of ['jpeg', 'png', 'webp']) {
  test(`native ${format} pixels are decoded and re-encoded as JPEG`, async () => {
    const source = solid(37, 23);
    const input = format === 'jpeg'
      ? await source.jpeg({ progressive: true }).toBuffer()
      : await source.toFormat(format).toBuffer();
    await assertJpeg(await normalize(input, format), 37, 23);
  });
}

test('native decode rejects damaged JPEG scan data with an intact container', async () => {
  const jpeg = await solid(128, 128).jpeg().toBuffer();
  const scan = jpeg.indexOf(Buffer.from([0xff, 0xda]));
  assert.ok(scan > 2);
  const data = scan + 2 + jpeg.readUInt16BE(scan + 2);
  const corrupted = Buffer.concat([jpeg.subarray(0, data), jpeg.subarray(-2)]);
  assert.equal((await sharp(corrupted).metadata()).format, 'jpeg');
  await assert.rejects(normalize(corrupted, 'jpeg'), { status: 422, message: 'Image could not be decoded' });
});

test('normalization rejects truncated JPEG, PNG and WebP containers', async () => {
  for (const format of ['jpeg', 'png', 'webp']) {
    const input = await solid(48, 32).toFormat(format).toBuffer();
    await assert.rejects(normalize(input.subarray(0, -2), format), { status: 422 }, format);
  }
});

test('normalization rejects mismatched MIME and an unsupported multipage TIFF', async () => {
  const png = await solid(37, 23).png().toBuffer();
  const pages = sharp({ create: { width: 12, height: 24, channels: 3, background: '#ff0000', pageHeight: 12 } });
  const tiff = await pages.tiff().toBuffer();
  assert.equal((await sharp(tiff).metadata()).pages, 2);
  await assert.rejects(normalize(png, 'jpeg'), { status: 415 });
  await assert.rejects(normalize(tiff, 'tiff'), { status: 415 });
  await assert.rejects(normalize(tiff, 'jpeg'), { status: 415 });
});

test('normalization enforces the inclusive 5 MiB limit', async () => {
  const jpeg = await solid(40, 24).jpeg().toBuffer();
  const segments = [];
  let padding = MAX_UPLOAD_BYTES - jpeg.length;
  while (padding > 0) {
    const size = Math.min(padding, 32_000);
    const segment = Buffer.alloc(size);
    segment.writeUInt16BE(0xffef);
    segment.writeUInt16BE(size - 2, 2);
    segments.push(segment);
    padding -= size;
  }
  const atLimit = Buffer.concat([jpeg.subarray(0, 2), ...segments, jpeg.subarray(2)]);
  assert.equal(atLimit.length, MAX_UPLOAD_BYTES);
  await assertJpeg(await normalize(atLimit, 'jpeg'), 40, 24);
  await assert.rejects(normalize(Buffer.concat([atLimit, Buffer.alloc(1)]), 'jpeg'), { status: 413 });
});

test('native metadata rejects a side above 4096 and accepts exactly 4096', async () => {
  const withinLimit = await solid(4096, 32).png().toBuffer();
  const beyondLimit = await solid(4097, 32).png().toBuffer();
  await assertJpeg(await normalize(withinLimit, 'png'), 1024, 8);
  await assert.rejects(normalize(beyondLimit, 'png'), { status: 422 });
});

test('native metadata enforces 16 million decoded pixels independently of edge limits', async () => {
  const withinLimit = await solid(4000, 4000).png().toBuffer();
  const beyondLimit = await solid(4000, 4001).png().toBuffer();
  assert.ok(beyondLimit.length < MAX_UPLOAD_BYTES);
  await assertJpeg(await normalize(withinLimit, 'png'), 1024, 1024);
  await assert.rejects(normalize(beyondLimit, 'png'), { status: 422 });
});

test('native normalization rotates the pixels according to EXIF orientation', async () => {
  const input = await solid(48, 32, 'red')
    .composite([{ input: await solid(24, 32, 'blue').png().toBuffer(), top: 0, left: 24 }])
    .withMetadata({ orientation: 6 }).jpeg().toBuffer();
  assert.equal((await sharp(input).metadata()).orientation, 6);
  const output = await normalize(input, 'jpeg');
  await assertJpeg(output, 32, 48);
  const pixels = await sharp(output).raw().toBuffer();
  const top = pixels.subarray((8 * 32 + 16) * 3);
  const bottom = pixels.subarray((40 * 32 + 16) * 3);
  assert.ok(top[0] > 230 && top[2] < 30);
  assert.ok(bottom[2] > 230 && bottom[0] < 30);
});

test('native JPEG output strips source EXIF, GPS, XMP and ICC data', async () => {
  const xmp = '<x:xmpmeta xmlns:x="adobe:ns:meta/"><synthetic>profile</synthetic></x:xmpmeta>';
  const input = await solid(37, 23)
    .withExif({
      IFD0: { ImageDescription: 'synthetic-only', Orientation: '1' },
      IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '0/1 0/1 0/1', GPSLongitudeRef: 'E', GPSLongitude: '0/1 0/1 0/1' },
    })
    .withXmp(xmp).withIccProfile('srgb').jpeg().toBuffer();
  const source = await sharp(input).metadata();
  assert.ok(source.exif.includes(Buffer.from('synthetic-only')));
  assert.ok(source.exif.includes(Buffer.from([0x25, 0x88])) || source.exif.includes(Buffer.from([0x88, 0x25])));
  assert.ok(source.xmp.includes(Buffer.from('profile')));
  assert.ok(source.icc.length > 0);
  const output = await normalize(input, 'jpeg');
  const metadata = await sharp(output).metadata();
  for (const key of ['exif', 'orientation', 'xmp', 'icc', 'iptc']) assert.equal(metadata[key], undefined, key);
  assert.ok(output.length < input.length);
});

test('native flattening replaces transparent pixels with white', async () => {
  const transparent = await solid(31, 19, { r: 255, g: 0, b: 0, alpha: 0 }, 4).png().toBuffer();
  assert.equal((await sharp(transparent).metadata()).hasAlpha, true);
  const output = await normalize(transparent, 'png');
  await assertJpeg(output, 31, 19);
  assert.equal((await sharp(output).metadata()).hasAlpha, false);
  const pixels = await sharp(output).raw().toBuffer();
  assert.ok(pixels.every((channel) => channel >= 250));
});

test('normalization rejects animated WebP and APNG without selecting their first frame', async () => {
  const firstFrame = await solid(16, 16, 'red').png().toBuffer();
  const nextFrame = await solid(16, 16, 'blue').png().toBuffer();
  const webp = await sharp([firstFrame, nextFrame], { join: { animated: true } }).webp().toBuffer();
  const png = animatedPng(firstFrame);
  assert.equal((await sharp(webp).metadata()).pages, 2);
  assert.equal((await sharp(png).metadata()).format, 'png');
  const rejected = { status: 422, message: 'Animated or multi-image files are unsupported' };
  await assert.rejects(normalize(webp, 'webp'), rejected);
  await assert.rejects(normalize(png, 'png'), rejected);
});

test('normalization rejects multiple concatenated JPEG images', async () => {
  const first = await solid(32, 16, 'red').jpeg().toBuffer();
  const second = await solid(32, 16, 'blue').jpeg().toBuffer();
  await assert.rejects(normalize(Buffer.concat([first, second]), 'jpeg'), { status: 422 });
});

// Route tests use the production codec and filesystem with mocked MongoDB methods.
process.env.NODE_ENV = 'test';
process.env.SESSION_ORIGIN = 'http://localhost:3000';
process.env.JWT_SECRET = randomBytes(32).toString('hex');
mongoose.set('bufferCommands', false);

async function startRoute(t) {
  const tmp = await realpath(os.tmpdir());
  const directory = await mkdtemp(path.join(tmp, 'dental-native-media-'));
  t.after(async () => {
    const resolved = await realpath(directory);
    assert.equal(path.dirname(resolved), tmp);
    assert.ok(path.basename(resolved).startsWith('dental-native-media-'));
    await rm(resolved, { recursive: true });
    await assert.rejects(access(directory), { code: 'ENOENT' });
  });
  const initialFlag = process.env.PROFILE_IMAGE_UPLOAD_ENABLED;
  t.after(() => {
    if (initialFlag === undefined) delete process.env.PROFILE_IMAGE_UPLOAD_ENABLED;
    else process.env.PROFILE_IMAGE_UPLOAD_ENABLED = initialFlag;
  });
  process.env.PROFILE_IMAGE_UPLOAD_ENABLED = 'true';
  const user = { _id: new mongoose.Types.ObjectId(), role: 'patient', profileImageUrl: null };
  const sid = String(new mongoose.Types.ObjectId());
  t.mock.method(Session, 'findOne', async () => ({ version: '0' }));
  t.mock.method(User, 'findById', () => ({ select: async () => ({ ...user }) }));
  const state = { conflict: false };
  const update = t.mock.method(User, 'findOneAndUpdate', async (filter, patch) => {
    assert.deepEqual(filter, { _id: user._id, profileImageUrl: user.profileImageUrl });
    if (state.conflict) return null;
    user.profileImageUrl = patch.$set.profileImageUrl;
    return { ...user };
  });
  const token = jwt.sign({ id: String(user._id), sid }, process.env.JWT_SECRET, {
    algorithm: 'HS256', issuer: 'dental-practices-api', audience: 'dental-practices-web', expiresIn: 60,
  });
  const app = express();
  app.use('/api/auth', createProfileMediaRouter({ directory }));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const request = (url, options) => fetch(`http://127.0.0.1:${server.address().port}${url}`, {
    headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10_000), ...options,
  });
  const upload = (bytes, format = 'png') => {
    const body = new FormData();
    body.append('image', new Blob([bytes], { type: `image/${format}` }), `synthetic.${format}`);
    return request('/api/auth/upload-image', { method: 'POST', body });
  };
  return { directory, user, state, update, upload, request, ownerFiles: path.join(directory, String(user._id)) };
}

test('Express with mocked persistence activates native upload only when explicitly enabled', async (t) => {
  const route = await startRoute(t);
  const input = await solid(1600, 800).webp().toBuffer();
  process.env.PROFILE_IMAGE_UPLOAD_ENABLED = 'false';
  assert.equal((await route.upload(input, 'webp')).status, 503);
  assert.deepEqual(await readdir(route.directory), []);
  assert.equal(route.update.mock.callCount(), 0);
  process.env.PROFILE_IMAGE_UPLOAD_ENABLED = 'true';
  assert.equal((await route.upload(Buffer.alloc(MAX_UPLOAD_BYTES + 1))).status, 413);
  const response = await route.upload(input, 'webp');
  assert.equal(response.status, 200);
  const { imageUrl } = await response.json();
  assert.equal(route.user.profileImageUrl, imageUrl);
  assert.equal(route.update.mock.callCount(), 1);
  const files = await readdir(route.ownerFiles);
  assert.deepEqual(files, [`${imageUrl.split('/').at(-1)}.jpg`]);
  const stored = await readFile(path.join(route.ownerFiles, files[0]));
  await assertJpeg(stored, 1024, 512);
  const download = await route.request(imageUrl);
  assert.equal(download.status, 200);
  assert.equal(download.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), stored);
});

test('Express native replacement preserves the previous JPEG and cleans up a failed candidate', async (t) => {
  const route = await startRoute(t);
  const initial = await route.upload(await solid(37, 23).png().toBuffer());
  assert.equal(initial.status, 200);
  const { imageUrl } = await initial.json();
  const [filename] = await readdir(route.ownerFiles);
  const stored = await readFile(path.join(route.ownerFiles, filename));
  const replacement = await solid(70, 40, 'red').png().toBuffer();

  assert.equal((await route.upload(replacement.subarray(0, -2))).status, 422);
  assert.equal(route.update.mock.callCount(), 1);
  assert.deepEqual(await readdir(route.ownerFiles), [filename]);

  route.state.conflict = true;
  assert.equal((await route.upload(replacement)).status, 409);
  assert.equal(route.update.mock.callCount(), 2);
  assert.deepEqual(await readdir(route.ownerFiles), [filename]);
  assert.equal(route.user.profileImageUrl, imageUrl);
  const download = await route.request(imageUrl);
  assert.equal(download.status, 200);
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), stored);
});
