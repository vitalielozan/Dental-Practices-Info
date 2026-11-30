import { sessionConfig } from '../config/sessionConfig.js';

export function requireSessionOrigin(req, res, next) {
  const { origins } = sessionConfig();
  if (!origins.includes(req.get('Origin')) || req.get('X-Session-Request') !== '1') {
    return res.status(403).json({ message: 'Session request origin rejected' });
  }
  next();
}

export function noSessionCache(_req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
}

export function readRefreshCookie(req) {
  const { cookieName } = sessionConfig();
  const values = (req.get('Cookie') || '').split(';')
    .map((part) => part.trim())
    .filter((part) => part.startsWith(`${cookieName}=`));
  return values.length === 1 ? values[0].slice(cookieName.length + 1) : undefined;
}

export function writeRefreshCookie(res, session) {
  const { cookieName, cookieOptions } = sessionConfig();
  res.cookie(cookieName, session.refresh, { ...cookieOptions, expires: session.expiresAt });
}

export function clearRefreshCookie(res) {
  const { cookieName, cookieOptions } = sessionConfig();
  res.clearCookie(cookieName, cookieOptions);
}
