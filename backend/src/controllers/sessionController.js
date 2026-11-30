import { refreshSession, revokePresentedSessions } from '../services/sessionService.js';
import { clearRefreshCookie, readRefreshCookie, writeRefreshCookie } from '../middleware/sessionCookies.js';
import { serializeOwnUser } from '../services/userSerializer.js';

export async function refresh(req, res) {
  try {
    const session = await refreshSession(readRefreshCookie(req));
    if (session.status === 409) {
      return res.status(409).json({ message: 'Session refresh already in progress' });
    }
    if (session.status === 401) {
      return res.status(401).json({ message: 'Session unavailable' });
    }
    writeRefreshCookie(res, session);
    return res.json({ token: session.token, user: serializeOwnUser(session.user) });
  } catch {
    return res.status(503).json({ message: 'Session service unavailable' });
  }
}

export async function logout(req, res) {
  try {
    await revokePresentedSessions(readRefreshCookie(req), req.get('Authorization'));
    clearRefreshCookie(res);
    return res.sendStatus(204);
  } catch {
    return res.status(503).json({ message: 'Session service unavailable' });
  }
}
