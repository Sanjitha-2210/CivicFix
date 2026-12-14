const TOKEN_KEYS = {
  citizen: 'civicfix_citizen_token',
  admin: 'civicfix_admin_token',
};

const LEGACY_TOKEN_KEY = 'civicfix_auth_token';

export function getPortalScope(pathname) {
  const path =
    pathname ??
    (typeof window !== 'undefined' ? window.location.pathname : '/');
  if (path.startsWith('/admin')) return 'admin';
  return 'citizen';
}

function getKeyForScope(scope) {
  return TOKEN_KEYS[scope] || TOKEN_KEYS.citizen;
}

export function getStoredToken(scope = getPortalScope()) {
  try {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    return localStorage.getItem(getKeyForScope(scope));
  } catch {
    return null;
  }
}

export function setStoredToken(token, scope = getPortalScope()) {
  try {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    localStorage.setItem(getKeyForScope(scope), token);
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredToken(scope = getPortalScope()) {
  try {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    localStorage.removeItem(getKeyForScope(scope));
  } catch {
    // Ignore storage errors
  }
}
