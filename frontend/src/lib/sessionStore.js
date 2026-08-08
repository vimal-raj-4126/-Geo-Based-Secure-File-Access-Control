const ADMIN_TOKEN = 'glf_admin_token';
const ADMIN_USER = 'glf_admin_user';
const USER_TOKEN = 'glf_user_token';
const USER_USER = 'glf_user_user';
const ACTIVE_SCOPE = 'glf_active_scope';

const LEGACY_KEYS = ['glf_token', 'glf_user'];

export function clearLegacyAuth() {
  LEGACY_KEYS.forEach((key) => {
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  });
}

function readJSON(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
}

export function getActiveScope() {
  const scope = localStorage.getItem(ACTIVE_SCOPE);
  return scope === 'admin' || scope === 'user' ? scope : null;
}

export function setActiveScope(scope) {
  if (scope === 'admin' || scope === 'user') {
    localStorage.setItem(ACTIVE_SCOPE, scope);
  } else {
    localStorage.removeItem(ACTIVE_SCOPE);
  }
}

export function readSession(scope) {
  if (scope === 'admin') {
    return {
      token: localStorage.getItem(ADMIN_TOKEN),
      user: readJSON(ADMIN_USER),
    };
  }
  return {
    token: localStorage.getItem(USER_TOKEN),
    user: readJSON(USER_USER),
  };
}

export function writeSession(scope, token, user) {
  if (scope === 'admin') {
    if (token) localStorage.setItem(ADMIN_TOKEN, token);
    else localStorage.removeItem(ADMIN_TOKEN);
    if (user) localStorage.setItem(ADMIN_USER, JSON.stringify(user));
    else localStorage.removeItem(ADMIN_USER);
    return;
  }
  if (token) localStorage.setItem(USER_TOKEN, token);
  else localStorage.removeItem(USER_TOKEN);
  if (user) localStorage.setItem(USER_USER, JSON.stringify(user));
  else localStorage.removeItem(USER_USER);
}

export function clearSession(scope) {
  writeSession(scope, null, null);
}

export function getTokenForRequest() {
  const scope = getActiveScope();
  if (scope === 'admin') return localStorage.getItem(ADMIN_TOKEN);
  if (scope === 'user') return localStorage.getItem(USER_TOKEN);

  // Fallback: prefer path-implied scope later; for bare requests use whichever exists
  return localStorage.getItem(ADMIN_TOKEN) || localStorage.getItem(USER_TOKEN);
}

export function clearActiveSessionOnly() {
  const scope = getActiveScope();
  if (scope) clearSession(scope);
}

export function scopeFromPath(pathname = '') {
  if (pathname.startsWith('/admin')) return 'admin';
  if (pathname.startsWith('/app')) return 'user';
  return null;
}
