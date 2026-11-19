import { normalizeIcsUrl } from '../../../shared/src/index';

/**
 * ICS-Link direkt laden. Klappt nur, wenn der Server CORS erlaubt.
 * Google- und iCloud-Kalenderlinks erlauben das NICHT → klare Fehlermeldung, Datei-Import empfehlen.
 */
export async function fetchIcs(url: string): Promise<string> {
  const u = normalizeIcsUrl(url);
  if (!/^https:\/\//i.test(u)) throw new Error('Bitte einen https:// oder webcal:// Link eingeben.');
  let r: Response;
  try {
    r = await fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer' });
  } catch {
    throw new Error(
      'Der Link kann im Browser nicht geladen werden (der Kalender-Server erlaubt keinen Zugriff von Webseiten – „CORS“). ' +
        'Das ist bei Google- und iCloud-Links normal. Lade die .ics-Datei stattdessen herunter und importiere sie, ' +
        'oder nutze den Scriptable-Export.',
    );
  }
  if (!r.ok) throw new Error(`Server antwortet mit Fehler ${r.status}.`);
  const text = await r.text();
  if (!text.includes('BEGIN:VCALENDAR')) throw new Error('Das ist keine Kalenderdatei (BEGIN:VCALENDAR fehlt).');
  return text;
}
