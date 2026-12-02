/**
 * Wiederholung mit wachsenden Abständen (Leitner-System, 8 Stufen).
 * Richtig: eine Stufe höher. Falsch: zwei Stufen tiefer, am selben Tag erneut.
 */
import type { ItemStand } from './types';

export const ABSTAND_TAGE = [0, 1, 2, 4, 8, 16, 32, 64];
const MAX = ABSTAND_TAGE.length - 1;
const TAG = 86400000;
/** Nach einem Fehler: nach 10 Minuten wieder fällig */
const NACH_FEHLER = 10 * 60000;

export function neuerStand(now: number): ItemStand {
  return { stufe: 0, faellig: now, richtig: 0, falsch: 0, zuletzt: 0 };
}

/** Fälligkeit auf 4 Uhr morgens runden, damit „morgen“ nicht von der Uhrzeit abhängt. */
function tagesbeginn(ms: number): number {
  const d = new Date(ms);
  d.setHours(4, 0, 0, 0);
  return d.getTime();
}

export function bewerten(stand: ItemStand | undefined, richtig: boolean, now: number): ItemStand {
  const s = stand ?? neuerStand(now);
  if (richtig) {
    const stufe = Math.min(MAX, s.stufe + 1);
    return { stufe, faellig: tagesbeginn(now + ABSTAND_TAGE[stufe] * TAG), richtig: s.richtig + 1, falsch: s.falsch, zuletzt: now };
  }
  const stufe = Math.max(0, s.stufe - 2);
  return { stufe, faellig: now + NACH_FEHLER, richtig: s.richtig, falsch: s.falsch + 1, zuletzt: now };
}

/** Eintrag gilt als „gelernt“, sobald er einmal richtig war. */
export function istGelernt(s: ItemStand | undefined): boolean {
  return !!s && s.richtig > 0;
}

export function istFaellig(s: ItemStand | undefined, now: number): boolean {
  return !!s && s.richtig + s.falsch > 0 && s.faellig <= now;
}

/** Schwach: niedrige Stufe oder mehr als ein Drittel Fehler. */
export function istSchwach(s: ItemStand | undefined): boolean {
  if (!s || s.richtig + s.falsch === 0) return false;
  return s.stufe <= 1 || s.falsch / (s.richtig + s.falsch) > 0.34;
}

export type Lernstatus = 'neu' | 'schwach' | 'lernend' | 'sicher';

export function lernstatus(s: ItemStand | undefined): Lernstatus {
  if (!s || s.richtig + s.falsch === 0) return 'neu';
  if (istSchwach(s)) return 'schwach';
  if (s.stufe >= 4) return 'sicher';
  return 'lernend';
}

export const LERNSTATUS_TEXT: Record<Lernstatus, string> = { neu: 'Neu', schwach: 'Schwach', lernend: 'Im Aufbau', sicher: 'Sicher' };

/** Reihenfolge für Wiederholungen: überfällig zuerst, dann schwächste Stufe. */
export function wiederholungsListe(staende: Record<string, ItemStand>, now: number, nurSchwach = false): string[] {
  return Object.entries(staende)
    .filter(([, s]) => (nurSchwach ? istSchwach(s) : istFaellig(s, now) || istSchwach(s)))
    .sort(([, a], [, b]) => a.faellig - b.faellig || a.stufe - b.stufe)
    .map(([id]) => id);
}
