import { activeSessionUser, verifyAccessToken } from '../services/sessionService.js';

export async function protect(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const match = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') || '');
  if (!match) return res.status(401).json({ message: 'Authentication required' });
  let claims;
  try {
    claims = verifyAccessToken(match[1]);
  } catch {
    return res.status(401).json({ message: 'Invalid or expired access token' });
  }
  try {
    req.user = await activeSessionUser(claims);
  } catch {
    return res.status(503).json({ message: 'Session service unavailable' });
  }
  if (!req.user) return res.status(401).json({ message: 'Session unavailable' });
  req.authSessionId = claims.sid;
  next();
}
