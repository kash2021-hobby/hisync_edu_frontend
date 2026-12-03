const ACCESS = 'hycin.access';
const REFRESH = 'hycin.refresh';

function store() {
  return localStorage;
}

function migrateFromSession() {
  try {
    const access = sessionStorage.getItem(ACCESS) || '';
    const refresh = sessionStorage.getItem(REFRESH) || '';
    if (!access && !refresh) return;
    if (access) localStorage.setItem(ACCESS, access);
    if (refresh) localStorage.setItem(REFRESH, refresh);
    sessionStorage.removeItem(ACCESS);
    sessionStorage.removeItem(REFRESH);
  } catch {
    /* ignore */
  }
}

export function apiOrigin() {
  return String(import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');
}

export function apiUrl(path) {
  return `${apiOrigin()}${path}`;
}

export function tokens() {
  migrateFromSession();
  return {
    access: store().getItem(ACCESS) || '',
    refresh: store().getItem(REFRESH) || '',
  };
}

export function saveTokens(access, refresh) {
  if (access) store().setItem(ACCESS, access);
  if (refresh) store().setItem(REFRESH, refresh);
}

export function clearTokens() {
  store().removeItem(ACCESS);
  store().removeItem(REFRESH);
  try {
    sessionStorage.removeItem(ACCESS);
    sessionStorage.removeItem(REFRESH);
  } catch {
    /* ignore */
  }
}

async function raw(path, options = {}) {
  const headers = { ...(options.body ? { 'content-type': 'application/json' } : {}) };
  if (options.access) headers.authorization = `Bearer ${options.access}`;
  const response = await fetch(apiUrl(path), {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error?.message || 'Request failed.');
    error.status = response.status;
    error.code = data.error?.code;
    error.memberships = data.error?.memberships;
    error.leadId = data.error?.leadId;
    throw error;
  }
  return data;
}

export async function login(email, password, tenantId) {
  return raw('/api/auth/login', { method: 'POST', body: { email, password, tenantId } });
}

export async function refreshSession() {
  const current = tokens();
  if (!current.refresh) return null;
  const data = await raw('/api/auth/refresh', { method: 'POST', body: { refreshToken: current.refresh } });
  saveTokens(data.accessToken, data.refreshToken);
  return data;
}

export async function logout() {
  const current = tokens();
  try {
    if (current.refresh) await raw('/api/auth/logout', { method: 'POST', body: { refreshToken: current.refresh } });
  } finally {
    clearTokens();
  }
}

export async function api(path, options = {}) {
  const current = tokens();
  try {
    return await raw(path, { ...options, access: current.access });
  } catch (error) {
    if (error.status !== 401 || options.retried) throw error;
    const next = await refreshSession();
    if (!next) throw error;
    return raw(path, { ...options, access: next.accessToken, retried: true });
  }
}
