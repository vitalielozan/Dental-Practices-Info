import { createHash, randomBytes } from 'node:crypto';

export const resetTokenPattern = /^[a-f0-9]{64}$/;
export const defaultResetMinutes = 15;

export function hashResetToken(token) {
  return createHash('sha256').update('password-reset:v1:').update(token).digest('hex');
}

export function createResetToken(minutes = defaultResetMinutes) {
  const token = randomBytes(32).toString('hex');
  return { token, hash: hashResetToken(token), expiresAt: new Date(Date.now() + minutes * 60_000) };
}
