/**
 * Google Calendar API direkt im Browser (kostenlos).
 * Anmeldung mit Google Identity Services (Token-Modell). Kein Server, kein Refresh-Token:
 * Der Zugang gilt ca. 1 Stunde, danach erneut „Mit Google verbinden“ tippen.
 * Geprüft: www.googleapis.com sendet CORS-Freigaben → funktioniert ohne Proxy.
 */
import type { CalEvent } from '../../../shared/src/index';

const SCOPE = 'https://www.googleapis.com/auth/calendar.readonly';
const API = 'https://www.googleapis.com/calendar/v3';

interface TokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}
interface GoogleOAuth {
  accounts: {
    oauth2: {
      initTokenClient(cfg: {
        client_id: string;
        scope: string;
        callback: (r: TokenResponse) => void;
        error_callback?: (e: { type: string; message?: string }) => void;
      }): { requestAccessToken(o?: { prompt?: string }): void };
      revoke(token: string, done?: () => void): void;
    };
  };
}
declare global {
  interface Window {
    google?: GoogleOAuth;
  }
}

let token: { value: string; expires: number } | null = null;
try {
  const s = sessionStorage.getItem('cockpit.gtoken');
  if (s) token = JSON.parse(s);
} catch {
  /* egal */
}

function loadGis(): Promise<GoogleOAuth> {
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => (window.google ? resolve(window.google) : reject(new Error('Google-Anmeldung nicht verfügbar')));
    s.onerror = () => reject(new Error('Google-Anmeldung konnte nicht geladen werden (offline?)'));
    document.head.appendChild(s);
  });
}

export function hasValidToken(): boolean {
  return !!token && token.expires > Date.now() + 60000;
}

export async function connectGoogle(clientId: string): Promise<void> {
  if (!clientId.trim()) throw new Error('Bitte zuerst die Google-Client-ID in den Einstellungen eintragen.');
  const g = await loadGis();
  await new Promise<void>((resolve, reject) => {
    const client = g.accounts.oauth2.initTokenClient({
      client_id: clientId.trim(),
      scope: SCOPE,
      callback: (r) => {
        if (r.error || !r.access_token) return reject(new Error(r.error_description || r.error || 'Anmeldung abgebrochen'));
        token = { value: r.access_token, expires: Date.now() + (r.expires_in ?? 3600) * 1000 };
        try {
          sessionStorage.setItem('cockpit.gtoken', JSON.stringify(token));
        } catch {
          /* egal */
        }
        resolve();
      },
      error_callback: (e) =>
        reject(new Error(e.type === 'popup_closed' ? 'Anmeldefenster geschlossen' : e.type === 'popup_failed_to_open' ? 'Popup blockiert – bitte in Safari öffnen und Popups erlauben' : e.message || e.type)),
    });
    client.requestAccessToken({ prompt: '' });
  });
}

export function disconnectGoogle() {
  if (token && window.google) window.google.accounts.oauth2.revoke(token.value);
  token = null;
  try {
    sessionStorage.removeItem('cockpit.gtoken');
  } catch {
    /* egal */
  }
}

async function api<T>(path: string): Promise<T> {
  if (!hasValidToken()) throw new Error('Google-Anmeldung abgelaufen – bitte neu verbinden.');
  const r = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token!.value}` } });
  if (r.status === 401) {
    token = null;
    throw new Error('Google-Anmeldung abgelaufen – bitte neu verbinden.');
  }
  if (!r.ok) throw new Error(`Google-Kalender: Fehler ${r.status}`);
  return r.json() as Promise<T>;
}

export interface GoogleCalendarInfo {
  id: string;
  summary: string;
  primary?: boolean;
}

export async function listCalendars(): Promise<GoogleCalendarInfo[]> {
  const j = await api<{ items: GoogleCalendarInfo[] }>('/users/me/calendarList?minAccessRole=reader');
  return j.items ?? [];
}

interface GEvent {
  id: string;
  status?: string;
  summary?: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  start: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
}

function parseGDate(d: { dateTime?: string; date?: string } | undefined): { iso: string; allDay: boolean } | null {
  if (!d) return null;
  if (d.dateTime) return { iso: new Date(d.dateTime).toISOString(), allDay: false };
  if (d.date) {
    const [y, m, day] = d.date.split('-').map(Number);
    return { iso: new Date(y, m - 1, day).toISOString(), allDay: true };
  }
  return null;
}

export function mapGoogleEvent(e: GEvent, calendar: string): CalEvent | null {
  if (e.status === 'cancelled') return null;
  const s = parseGDate(e.start);
  if (!s) return null;
  const en = parseGDate(e.end);
  return {
    id: `g:${e.id}`,
    title: e.summary || '(ohne Titel)',
    start: s.iso,
    ...(en ? { end: en.iso } : {}),
    allDay: s.allDay,
    ...(e.location ? { location: e.location } : {}),
    ...(e.description ? { notes: e.description.replace(/<[^>]+>/g, ' ') } : {}),
    calendar,
    source: 'google',
    ...(e.htmlLink ? { url: e.htmlLink } : {}),
  };
}

export async function fetchGoogleEvents(calendarIds: string[], days: number, now = new Date()): Promise<CalEvent[]> {
  const timeMin = new Date(now.getTime() - 86400000).toISOString();
  const timeMax = new Date(now.getTime() + days * 86400000).toISOString();
  const out: CalEvent[] = [];
  const names = new Map((await listCalendars().catch(() => [])).map((c) => [c.id, c.summary]));
  for (const id of calendarIds.length ? calendarIds : ['primary']) {
    const q = new URLSearchParams({ timeMin, timeMax, singleEvents: 'true', orderBy: 'startTime', maxResults: '250' });
    const j = await api<{ items?: GEvent[]; summary?: string }>(`/calendars/${encodeURIComponent(id)}/events?${q}`);
    for (const e of j.items ?? []) {
      const m = mapGoogleEvent(e, names.get(id) ?? j.summary ?? id);
      if (m) out.push(m);
    }
  }
  return out;
}
