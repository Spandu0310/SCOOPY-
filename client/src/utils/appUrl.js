/**
 * Canonical public website URL helper.
 * Uses VITE_APP_URL in production (normalized without trailing slash)
 * and falls back to window.location.origin for local development.
 */
export function getAppBaseUrl() {
  const configured = (import.meta.env?.VITE_APP_URL || '').trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return '';
}

export function buildAppUrl(path = '/') {
  const base = getAppBaseUrl();
  const cleanPath = String(path || '/').startsWith('/') ? path : `/${path}`;
  return base ? `${base}${cleanPath}` : cleanPath;
}
