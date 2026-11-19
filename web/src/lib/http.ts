import type { HttpGet } from '../../../shared/src/index';

/** fetch-basierter HTTP-Zugriff für die Aktien-Provider. Es werden keine Cookies gesendet. */
export const fetchHttp: HttpGet = async (url) => {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 15000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    let json: unknown = null;
    try {
      json = await r.json();
    } catch {
      json = null;
    }
    return { status: r.status, json };
  } finally {
    clearTimeout(t);
  }
};
