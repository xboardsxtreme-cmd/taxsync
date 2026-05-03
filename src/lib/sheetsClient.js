const API = '/api/sheets';

export async function sheetsAction(action, payload = {}) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, payload }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || data.hint || res.statusText || 'Request failed');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function getSession() {
  try {
    const raw = sessionStorage.getItem('taxsync_session');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSession(obj) {
  sessionStorage.setItem('taxsync_session', JSON.stringify(obj));
  try {
    window.dispatchEvent(new CustomEvent('taxsync-session'));
  } catch {
    /* non-browser */
  }
}

export function clearSession() {
  sessionStorage.removeItem('taxsync_session');
}

const ADMIN_KEY = 'taxsync_admin';

/** After successful /api/admin-auth; stores password for listRestaurants (server re-validates). */
export function getAdminSession() {
  try {
    const raw = sessionStorage.getItem(ADMIN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAdminSession(adminPassword) {
  sessionStorage.setItem(ADMIN_KEY, JSON.stringify({ adminPassword, at: Date.now() }));
}

export function clearAdminSession() {
  sessionStorage.removeItem(ADMIN_KEY);
}
