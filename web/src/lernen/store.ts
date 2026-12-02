/** Lernfortschritt – nur lokal im Gerät (localStorage), offline verfügbar. */
import { useSyncExternalStore } from 'react';
import { bewerten, latinToCyrillic, ausspracheHilfe, tagKey, type Eintrag, type ItemStand, type Schrift } from '../../../shared/src/lernen';

export interface Notiz {
  id: string;
  sr: string;
  de: string;
  hinweis?: string;
  erstellt: number;
}

export interface CheckErgebnis {
  datum: number;
  /** automatischer Vergleich 0..1 (falls Spracherkennung verfügbar) */
  auto: number | null;
  /** Selbsteinschätzung: Anteil „konnte ich“ 0..1 */
  selbst: number;
}

export interface LernEinstellungen {
  schrift: Schrift;
  /** Tagesziel in Punkten */
  tagesziel: number;
  audioAuto: boolean;
  sprechen: boolean;
  hoeren: boolean;
  erkennung: 'sr-RS' | 'hr-HR' | 'bs-BA';
  stimme: string | null;
  tempo: number;
}

export interface LernState {
  staende: Record<string, ItemStand>;
  lektionen: Record<string, number>;
  tests: Record<string, { bestanden: boolean; quote: number; datum: number }>;
  kyrillisch: Record<string, number>;
  punkte: Record<string, number>;
  aktiv: Record<string, number>;
  notizen: Notiz[];
  checks: Partial<Record<'m1' | 'm3' | 'm6', CheckErgebnis>>;
  start: number | null;
  einstellungen: LernEinstellungen;
}

const KEY = 'cockpit.lernen.v1';

export function leererStand(): LernState {
  return {
    staende: {},
    lektionen: {},
    tests: {},
    kyrillisch: {},
    punkte: {},
    aktiv: {},
    notizen: [],
    checks: {},
    start: null,
    einstellungen: { schrift: 'latein', tagesziel: 20, audioAuto: true, sprechen: true, hoeren: true, erkennung: 'sr-RS', stimme: null, tempo: 0.9 },
  };
}

function laden(): LernState {
  try {
    const s = localStorage.getItem(KEY);
    if (!s) return leererStand();
    const d = JSON.parse(s);
    const l = leererStand();
    return { ...l, ...d, einstellungen: { ...l.einstellungen, ...(d.einstellungen ?? {}) } };
  } catch {
    return leererStand();
  }
}

let state: LernState = typeof localStorage !== 'undefined' ? laden() : leererStand();
const listeners = new Set<() => void>();

function speichern() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* Speicher voll oder gesperrt */
  }
}

export function lernState(): LernState {
  return state;
}

export function setLern(fn: (s: LernState) => LernState) {
  state = fn(state);
  speichern();
  listeners.forEach((l) => l());
}

export function useLern(): LernState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}

export function ersetzeLernState(s: LernState) {
  state = { ...leererStand(), ...s };
  speichern();
  listeners.forEach((l) => l());
}

/** Antworten verbuchen (Wiederholungsstand pro Eintrag). */
export function verbuchen(ergebnisse: { id: string; richtig: boolean }[], now = Date.now()) {
  if (!ergebnisse.length) return;
  setLern((s) => {
    const staende = { ...s.staende };
    for (const r of ergebnisse) staende[r.id] = bewerten(staende[r.id], r.richtig, now);
    return { ...s, staende, start: s.start ?? now };
  });
}

/** Punkte und aktiven Tag gutschreiben. */
export function punkteGutschreiben(p: number, now = Date.now()) {
  const k = tagKey(now);
  setLern((s) => ({ ...s, punkte: { ...s.punkte, [k]: (s.punkte[k] ?? 0) + p }, aktiv: { ...s.aktiv, [k]: (s.aktiv[k] ?? 0) + 1 }, start: s.start ?? now }));
}

/** Eigene Notiz als Lerneintrag (gleiche Übungen wie die Inhalte). */
export function notizAlsEintrag(n: Notiz): Eintrag {
  return {
    id: `notiz-${n.id}`,
    sr: n.sr,
    cyr: latinToCyrillic(n.sr),
    de: n.de,
    aussprache: ausspracheHilfe(n.sr),
    bsp: { sr: n.sr, cyr: latinToCyrillic(n.sr), de: n.de },
    audio: 'tts',
    typ: n.sr.trim().includes(' ') ? 'satz' : 'wort',
    ...(n.hinweis ? { hinweis: n.hinweis } : {}),
  };
}

/** Serbischen Text in der gewählten Schrift */
export function useSchrift(): (latein: string, kyr?: string) => string {
  const s = useLern();
  return (lat, cyr) => (s.einstellungen.schrift === 'kyrillisch' ? cyr ?? latinToCyrillic(lat) : lat);
}
