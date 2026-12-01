import axios from 'axios';
import { BASE_URL, API_PATHS } from './apiPaths.js';

const clientOptions = {
  baseURL: BASE_URL,
  allowAbsoluteUrls: false,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
};
const axiosInstance = axios.create(clientOptions);
const sessionClient = axios.create(clientOptions);
const sessionHeaders = { 'X-Session-Request': '1' };
const publicCodes = new Set(['INVALID_RESET_LINK', 'INVALID_APPOINTMENT_TIME', 'DUPLICATE_APPOINTMENT',
  'APPOINTMENT_CONFLICT', 'ACTIVE_PRACTICES']);
function openSessionChannel() {
  try {
    return typeof BroadcastChannel === 'function' ? new BroadcastChannel('dental-session') : null;
  } catch {
    return null;
  }
}

const channel = openSessionChannel();

let accessToken = null;
let userId = null;
let generation = 0;
let onSession = () => {};
let refreshInFlight;
let localQueue = Promise.resolve();

export function setSessionListener(listener) {
  onSession = listener;
}

function installSession({ token, user }) {
  if (typeof token !== 'string' || !user?._id) throw new Error('Invalid session response');
  accessToken = token;
  userId = user._id;
  onSession('authenticated', user);
}

function clearSession() {
  generation += 1;
  accessToken = null;
  userId = null;
  onSession('guest');
}

channel?.addEventListener('message', ({ data }) => {
  if (data === 'session-changed') clearSession();
});

function announceSessionChange() {
  try {
    channel?.postMessage('session-changed');
  } catch {
    // The local change has already completed. Other tabs validate on their next refresh.
  }
}

function withSessionLock(operation) {
  const task = localQueue.then(async () => {
    let started = false;
    try {
      const locks = globalThis.navigator?.locks;
      if (locks) {
        return await locks.request('dental-session', () => {
          started = true;
          return operation();
        });
      }
    } catch (error) {
      if (started) throw error;
    }
    return operation();
  });
  localQueue = task.catch(() => {});
  return task;
}

// Axios errors can contain Authorization headers or a serialized password body.
function publicError(error) {
  const safe = new Error('Request failed');
  if (error?.response) {
    safe.response = {
      status: error.response.status,
    data: {
      message: typeof error.response.data?.message === 'string' ? error.response.data.message : undefined,
      code: publicCodes.has(error.response.data?.code) ? error.response.data.code : undefined,
    },
    };
  }
  return safe;
}

function sessionPost(path, body, token) {
  const headers = token ? { ...sessionHeaders, Authorization: `Bearer ${token}` } : sessionHeaders;
  return sessionClient.post(path, body, { headers });
}

function refreshOnce() {
  if (refreshInFlight?.generation === generation) return refreshInFlight.promise;
  const started = generation;
  const entry = { generation: started };
  entry.promise = withSessionLock(async () => {
    if (started !== generation) return false;
    for (const delay of [0, 150, 450]) {
      if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
      if (started !== generation) return false;
      try {
        const { data } = await sessionPost(API_PATHS.AUTH.REFRESH);
        if (started !== generation) return false;
        if (userId && userId !== data.user?._id) {
          clearSession();
          return false;
        }
        installSession(data);
        return true;
      } catch (error) {
        if (started !== generation) return false;
        const status = error.response?.status;
        if (status === 409 && delay !== 450) continue;
        if (status === 401) {
          clearSession();
          return false;
        }
        throw publicError(error);
      }
    }
    return false;
  }).finally(() => {
    if (refreshInFlight === entry) refreshInFlight = undefined;
  });
  refreshInFlight = entry;
  return entry.promise;
}

export async function restoreSession() {
  const started = generation;
  onSession('restoring');
  try {
    await refreshOnce();
  } catch {
    if (started === generation) onSession('unavailable');
  }
}

export function startSession(path, credentials) {
  return withSessionLock(async () => {
    try {
      const { data } = await sessionPost(path, credentials);
      generation += 1;
      installSession(data);
      announceSessionChange();
      return data.user;
    } catch (error) {
      throw publicError(error);
    }
  });
}

export function logoutSession() {
  return withSessionLock(async () => {
    try {
      await sessionPost(API_PATHS.AUTH.LOGOUT, undefined, accessToken);
      clearSession();
      announceSessionChange();
    } catch (error) {
      throw publicError(error);
    }
  });
}

export async function endAccountSession(config) {
  const started = generation;
  const send = () => withSessionLock(async () => {
    if (started !== generation) throw new Error('Session changed');
    const result = await axiosInstance.request({
      ...config, headers: sessionHeaders, skipSessionRefresh: true, sessionGeneration: started,
    });
    clearSession();
    announceSessionChange();
    return result.data;
  });
  try {
    return await send();
  } catch (error) {
    if (error.response?.status !== 401 || started !== generation || !accessToken) throw error;
    if (!await refreshOnce() || started !== generation) throw error;
    return send();
  }
}

axiosInstance.interceptors.request.use((config) => {
  config.sessionGeneration ??= generation;
  if (config.sessionGeneration !== generation) throw new Error('Session changed');
  if (accessToken) config.headers.set('Authorization', `Bearer ${accessToken}`);
  else config.headers.delete('Authorization');
  return config;
});

axiosInstance.interceptors.response.use((response) => {
  if (response.config.sessionGeneration !== generation) throw new Error('Session changed');
  return response;
}, async (error) => {
  const { config } = error;
  if (error.response?.status !== 401 || !config || config.skipSessionRefresh ||
    config.sessionGeneration !== generation || !config.headers.get('Authorization')) {
    throw publicError(error);
  }
  if (config.sessionRetried) {
    if (config.headers.get('Authorization') === `Bearer ${accessToken}`) clearSession();
    throw publicError(error);
  }
  const alreadyRefreshed = accessToken && config.headers.get('Authorization') !== `Bearer ${accessToken}`;
  if ((alreadyRefreshed || await refreshOnce()) && config.sessionGeneration === generation) {
    return axiosInstance.request({ ...config, sessionRetried: true });
  }
  throw publicError(error);
});

export default axiosInstance;
