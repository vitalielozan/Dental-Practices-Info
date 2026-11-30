export function createRateLimiter({ limit, windowMs, now = Date.now }) {
  const attempts = new Map();

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const currentTime = now();
    const entry = attempts.get(key);
    const active = entry && entry.expiresAt > currentTime
      ? entry
      : { count: 0, expiresAt: currentTime + windowMs };

    active.count += 1;
    attempts.delete(key);
    attempts.set(key, active);

    if (attempts.size > 10000) {
      attempts.delete(attempts.keys().next().value);
    }

    if (active.count > limit) {
      res.set('Retry-After', String(Math.ceil((active.expiresAt - currentTime) / 1000)));
      return res.status(429).json({ message: 'Too many requests. Please try again later.' });
    }

    next();
  };
}
