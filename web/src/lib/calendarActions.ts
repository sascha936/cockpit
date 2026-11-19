import { parseEventJson, parseIcs } from '../../../shared/src/index';
import { connectGoogle, fetchGoogleEvents, hasValidToken } from './google';
import { fetchIcs } from './icsFetch';
import { getState, newId, updateLocal } from './store';

/** Termin-JSON aus Scriptable übernehmen. Rückgabe: Anzahl. */
export function importScriptableText(text: string): number {
  const events = parseEventJson(text, 'scriptable');
  updateLocal((l) => ({ ...l, scriptableEvents: events, scriptableImportedAt: new Date().toISOString() }));
  return events.length;
}

function checkIcs(text: string, name: string): number {
  if (!text.includes('BEGIN:VCALENDAR')) throw new Error('Das ist keine Kalenderdatei (.ics).');
  const now = new Date();
  return parseIcs(text, now, new Date(now.getTime() + getState().config.general.daysAhead * 86400000), name).events.length;
}

export function importIcsText(text: string, name: string): number {
  const n = checkIcs(text, name);
  updateLocal((l) => ({
    ...l,
    icsSources: [...l.icsSources.filter((x) => !(x.kind === 'datei' && x.name === name)), { id: newId(), name, kind: 'datei', text, importedAt: new Date().toISOString() }],
  }));
  return n;
}

export async function addIcsLink(url: string, name: string): Promise<number> {
  const text = await fetchIcs(url);
  const n = checkIcs(text, name);
  updateLocal((l) => ({
    ...l,
    icsSources: [...l.icsSources, { id: newId(), name: name || 'Kalender-Link', kind: 'link', url, text, importedAt: new Date().toISOString() }],
  }));
  return n;
}

/** Alle ICS-Links neu laden. Fehler bleiben pro Quelle gespeichert, alte Daten bleiben erhalten. */
export async function refreshIcsLinks(): Promise<{ ok: number; failed: number }> {
  let ok = 0;
  let failed = 0;
  for (const src of getState().local.icsSources.filter((s) => s.kind === 'link' && s.url)) {
    try {
      const text = await fetchIcs(src.url!);
      updateLocal((l) => ({ ...l, icsSources: l.icsSources.map((x) => (x.id === src.id ? { ...x, text, importedAt: new Date().toISOString(), error: undefined } : x)) }));
      ok++;
    } catch (e) {
      updateLocal((l) => ({ ...l, icsSources: l.icsSources.map((x) => (x.id === src.id ? { ...x, error: (e as Error).message } : x)) }));
      failed++;
    }
  }
  return { ok, failed };
}

export async function refreshGoogle(interactive: boolean): Promise<number> {
  const s = getState();
  if (!s.secrets.googleClientId) throw new Error('Keine Google-Client-ID eingetragen (Einstellungen → Kalender).');
  if (!hasValidToken()) {
    if (!interactive) throw new Error('Google-Anmeldung abgelaufen.');
    await connectGoogle(s.secrets.googleClientId);
  }
  const events = await fetchGoogleEvents(s.local.googleCalendarIds, s.config.general.daysAhead);
  updateLocal((l) => ({ ...l, googleEvents: events, googleImportedAt: new Date().toISOString() }));
  return events.length;
}
