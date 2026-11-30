function lifetime(name, fallback, min, max) {
  const raw = process.env[name];
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error(`Invalid ${name}`);
  }
  return value;
}

export function sessionConfig() {
  const production = process.env.NODE_ENV === 'production';
  const configuredOrigin = process.env.SESSION_ORIGIN || process.env.CLIENT_URL;
  let origin;
  if (configuredOrigin) {
    let url;
    try {
      url = new URL(configuredOrigin);
    } catch {
      throw new Error('Invalid session origin');
    }
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    const protocolAllowed = url.protocol === 'https:' || (!production && url.protocol === 'http:');
    if (url.origin !== configuredOrigin.replace(/\/$/, '') || !protocolAllowed ||
      (!production && !loopback)) {
      throw new Error('Invalid session origin');
    }
    origin = url.origin;
  } else if (production) {
    throw new Error('SESSION_ORIGIN or CLIENT_URL is required in production');
  }
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error('JWT_SECRET must be at least 32 bytes');
  const secure = origin?.startsWith('https://') ?? false;

  return {
    secret,
    origins: origin ? [origin] : ['http://localhost:3000', 'http://127.0.0.1:3000'],
    accessSeconds: lifetime('SESSION_ACCESS_SECONDS', 600, 60, 900),
    refreshSeconds: lifetime('SESSION_REFRESH_SECONDS', 604800, 900, 2592000),
    cookieName: secure ? '__Secure-dental_refresh' : 'dental_refresh',
    cookieOptions: { httpOnly: true, secure, sameSite: 'strict', path: '/api/auth' },
  };
}
