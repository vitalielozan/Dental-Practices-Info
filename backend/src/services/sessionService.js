import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import Session from '../models/Session.js';
import User from '../models/User.js';
import { sessionConfig } from '../config/sessionConfig.js';
import { OWN_USER_FIELDS } from './userSerializer.js';
import { isObjectId } from '../middleware/authorization.js';

const issuer = 'dental-practices-api';
const audience = 'dental-practices-web';
const replayGraceMs = 30_000;
const maxRotations = 4096;
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const primary = { readPreference: 'primary' };
const newToken = () => randomBytes(32).toString('base64url');
const hashToken = (token) => createHash('sha256').update(token).digest('hex');
const active = (now) => ({ revokedAt: null, expiresAt: { $gt: now } });
export const accountVersion = (user) => user.sessionVersion ?? '0';
export const sessionUserFields = `${OWN_USER_FIELDS} +sessionVersion`;

function accessToken(user, session, now) {
  const { secret, accessSeconds } = sessionConfig();
  const issuedAt = Math.floor(now.getTime() / 1000);
  const expiresAt = Math.min(issuedAt + accessSeconds, Math.floor(session.expiresAt.getTime() / 1000));
  return jwt.sign({ id: String(user._id), sid: String(session._id), iat: issuedAt, exp: expiresAt },
    secret, { algorithm: 'HS256', issuer, audience });
}

export function verifyAccessToken(token) {
  const { secret } = sessionConfig();
  const claims = jwt.verify(token, secret, { algorithms: ['HS256'], issuer, audience });
  if (!isObjectId(claims.id) || !isObjectId(claims.sid) ||
    !Number.isSafeInteger(claims.iat) || !Number.isSafeInteger(claims.exp) ||
    claims.exp <= claims.iat || claims.iat > Math.floor(Date.now() / 1000)) {
    throw new Error('Invalid access claims');
  }
  return claims;
}

async function findSessionUser(id, version) {
  const user = await User.findById(id, null, primary).select(sessionUserFields);
  return user && accountVersion(user) === version ? user : null;
}

export async function activeSessionUser({ id, sid }) {
  const session = await Session.findOne({ _id: sid, user: id, ...active(new Date()) }, 'version', primary);
  return session ? findSessionUser(id, session.version) : null;
}

export async function createSession(user) {
  const now = new Date();
  const { refreshSeconds } = sessionConfig();
  const refresh = newToken();
  const session = await Session.create({
    user: user._id,
    version: accountVersion(user),
    refreshHash: hashToken(refresh),
    createdAt: now,
    expiresAt: new Date(now.getTime() + refreshSeconds * 1000),
  });
  return { refresh, expiresAt: session.expiresAt, token: accessToken(user, session, now) };
}

export async function refreshSession(refresh) {
  if (!tokenPattern.test(refresh ?? '')) return { status: 401 };
  const hash = hashToken(refresh);
  const session = await Session.findOne({ refreshHash: hash, ...active(new Date()) }, 'user version', primary);
  if (session) {
    const user = await findSessionUser(session.user, session.version);
    if (!user) return { status: 401 };
    const now = new Date();
    const next = newToken();
    const rotated = await Session.findOneAndUpdate({
      _id: session._id, refreshHash: hash, ...active(now), rotationCount: { $lt: maxRotations },
    }, {
      $set: { refreshHash: hashToken(next) },
      $push: { used: { hash, rotatedAt: now } },
      $inc: { rotationCount: 1 },
    }, { returnDocument: 'after', projection: 'expiresAt' });
    if (rotated) {
      return { status: 200, user, refresh: next, expiresAt: rotated.expiresAt, token: accessToken(user, rotated, now) };
    }
  }

  const now = new Date();
  const cutoff = new Date(now.getTime() - replayGraceMs);
  const replay = await Session.updateOne({
    ...active(now), used: { $elemMatch: { hash, rotatedAt: { $lte: cutoff } } },
  }, { $set: { revokedAt: now } });
  if (replay.modifiedCount) return { status: 401 };
  const overlap = await Session.findOne({
    ...active(now), used: { $elemMatch: { hash, rotatedAt: { $gt: cutoff } } },
  }, 'user version', primary);
  const user = overlap && await findSessionUser(overlap.user, overlap.version);
  return { status: user ? 409 : 401 };
}

function refreshFilters(refresh) {
  if (!tokenPattern.test(refresh ?? '')) return [];
  const hash = hashToken(refresh);
  return [{ refreshHash: hash }, { 'used.hash': hash }];
}

export async function cookieMatchesSession(refresh, sid) {
  const filters = refreshFilters(refresh);
  if (!filters.length) return false;
  const session = await Session.findOne({ _id: sid, $or: filters }, '_id', primary);
  return session !== null;
}

function accessFilter(authorization) {
  const bearer = /^Bearer ([^\s]+)$/i.exec(authorization || '');
  if (!bearer) return null;
  try {
    const { sid, id } = verifyAccessToken(bearer[1]);
    return { _id: sid, user: id };
  } catch {
    return null;
  }
}

export async function revokePresentedSessions(refresh, authorization) {
  const filters = refreshFilters(refresh);
  const bearer = accessFilter(authorization);
  if (bearer) filters.push(bearer);
  if (!filters.length) return;
  const now = new Date();
  await Session.updateMany({ ...active(now), $or: filters }, { $set: { revokedAt: now } });
}
