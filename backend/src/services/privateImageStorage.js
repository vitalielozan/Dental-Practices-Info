import { constants } from 'node:fs';
import { mkdir, open, unlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { IMAGE_ID } from './profileImageRef.js';
import { MAX_ENCODED_BYTES } from './imageProcessor.js';
import { isObjectId } from '../middleware/authorization.js';

export const PRIVATE_IMAGE_DIRECTORY = fileURLToPath(new URL('../../media-private/', import.meta.url));

function imagePath(directory, owner, id) {
  const ownerId = String(owner);
  if (!isObjectId(ownerId) || !IMAGE_ID.test(id)) throw new Error('Invalid media reference');
  return path.join(directory, ownerId, `${id}.jpg`);
}

export async function writePrivateImage(directory, owner, id, bytes) {
  if (!Buffer.isBuffer(bytes) || !bytes.length || bytes.length > MAX_ENCODED_BYTES) {
    throw new Error('Invalid normalized image');
  }
  const target = imagePath(directory, owner, id);
  await mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
  const handle = await open(target, 'wx', 0o600);
  try {
    try {
      await handle.writeFile(bytes);
      await handle.sync();
    } finally {
      await handle.close();
    }
  } catch (error) {
    await unlink(target).catch(() => {});
    throw error;
  }
  // Only a file created exclusively by this request may be discarded here.
  return () => unlink(target);
}

export async function readPrivateImage(directory, owner, id) {
  const target = imagePath(directory, owner, id);
  const handle = await open(target, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size < 1 || stat.size > MAX_ENCODED_BYTES) return null;
    return await handle.readFile();
  } finally {
    await handle.close();
  }
}
