import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';

export const origin = 'http://localhost:3000';
export const initialPassword = 'Synthetic-password10!';
export const replacementPassword = 'Different-synthetic20!';

export async function startApi(t, app) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return async (route, { method = 'GET', body, account, cookie = account?.cookie, token = account?.token, raw = false, ...rest } = {}) => {
    const headers = { Origin: origin, 'X-Session-Request': '1', ...rest.headers };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (cookie) headers.Cookie = cookie;
    let payload = body;
    if (body && !(body instanceof FormData) && !(body instanceof URLSearchParams) && typeof body !== 'string') {
      headers['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    const response = await fetch(`http://127.0.0.1:${server.address().port}${route}`, {
      method, headers, body: payload, signal: AbortSignal.timeout(10_000),
    });
    const data = raw ? Buffer.from(await response.arrayBuffer())
      : response.headers.get('content-type')?.includes('application/json') ? await response.json() : await response.text();
    return { status: response.status, headers: response.headers, cookie: response.headers.getSetCookie()[0]?.split(';')[0], data };
  };
}

export async function register(request, role = 'patient') {
  const email = `synthetic-${randomUUID()}@example.test`;
  const result = await request('/api/auth/register', {
    method: 'POST', body: { fullName: 'Synthetic account', email, password: initialPassword, role },
  });
  assert.equal(result.status, 201);
  return { email, id: result.data.id, user: result.data.user, token: result.data.token, cookie: result.cookie };
}

export function login(request, email, password = initialPassword) {
  return request('/api/auth/login', { method: 'POST', body: { email, password } });
}

export function refresh(request, cookie) {
  return request('/api/auth/refresh', { method: 'POST', cookie });
}
