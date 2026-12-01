import { defaultResetMinutes } from '../services/resetTokens.js';

export const emailAddressPattern = /^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]+$/u;

function validSender(value) {
  if (typeof value !== 'string' || value.length > 254 || /[\p{Cc}\p{Cf}]/u.test(value)) return false;
  const named = /^[\p{L}\p{N}][\p{L}\p{N} .&'-]{0,78} <([^<>]+)>$/u.exec(value);
  return emailAddressPattern.test(named?.[1] ?? value);
}

export function passwordResetConfig(env = process.env) {
  if (env.PASSWORD_RESET_ENABLED !== 'true') return null;
  const minutes = env.PASSWORD_RESET_MINUTES ?? String(defaultResetMinutes);
  if (!/^\d+$/.test(minutes) || Number(minutes) < 5 || Number(minutes) > 30) return null;
  let url;
  try {
    url = new URL(env.APP_PUBLIC_URL);
  } catch {
    return null;
  }
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  const secure = url.protocol === 'https:' || (env.NODE_ENV !== 'production' && loopback && url.protocol === 'http:');
  if (!secure || url.origin !== env.APP_PUBLIC_URL.replace(/\/$/, '')) return null;

  const config = { origin: url.origin, minutes: Number(minutes) };
  if (env.NODE_ENV === 'test') return env.EMAIL_PROVIDER === 'test' ? { ...config, provider: 'test' } : null;
  const key = env.RESEND_API_KEY;
  const from = env.EMAIL_FROM;
  if (env.EMAIL_PROVIDER !== 'resend' || !/^re_[a-zA-Z0-9_-]+$/.test(key ?? '') ||
    !validSender(from)) return null;
  return { ...config, provider: 'resend', key, from };
}
