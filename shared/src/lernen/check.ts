/** Antworten prüfen: tolerant bei Groß/klein, Satzzeichen und (mit Hinweis) bei fehlenden Akzenten. */
import { cyrillicToLatin } from './translit';

export function normalisieren(s: string): string {
  return cyrillicToLatin(s)
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[.,!?;:„“"”«»()…–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function ohneAkzente(s: string): string {
  // đ wird ohne Akzent als „d“ oder „dj“ getippt → beides auf „d“
  return s.replace(/[čć]/g, 'c').replace(/đ/g, 'd').replace(/dj/g, 'd').replace(/š/g, 's').replace(/ž/g, 'z').replace(/[äöü]/g, (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue' })[c]!).replace(/ß/g, 'ss');
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

export type Ergebnis = 'richtig' | 'akzent' | 'tippfehler' | 'falsch';

/**
 * Prüft eine getippte Antwort gegen eine oder mehrere Lösungen („|“ trennt Varianten).
 * akzent: nur č/ć/š/ž/đ fehlen; tippfehler: ein Zeichen daneben bei längeren Antworten. Beides zählt als richtig.
 */
export function pruefen(antwort: string, loesungen: string): { ergebnis: Ergebnis; loesung: string } {
  const varianten = loesungen.split('|').map((x) => x.trim()).filter(Boolean);
  const a = normalisieren(antwort);
  let best: { ergebnis: Ergebnis; loesung: string } = { ergebnis: 'falsch', loesung: varianten[0] ?? '' };
  const rang: Record<Ergebnis, number> = { richtig: 3, akzent: 2, tippfehler: 1, falsch: 0 };
  for (const v of varianten) {
    const l = normalisieren(v);
    let e: Ergebnis = 'falsch';
    if (a === l) e = 'richtig';
    else if (ohneAkzente(a) === ohneAkzente(l)) e = 'akzent';
    else if (l.length >= 6 && levenshtein(ohneAkzente(a), ohneAkzente(l)) === 1) e = 'tippfehler';
    if (rang[e] > rang[best.ergebnis]) best = { ergebnis: e, loesung: v };
  }
  return best;
}

export function zaehltAlsRichtig(e: Ergebnis): boolean {
  return e !== 'falsch';
}

/**
 * Vergleich für Sprechübungen (Spracherkennung): Anteil erkannter Wörter in der richtigen Reihenfolge.
 * Rückgabe pro Zielwort, ob es erkannt wurde, plus Gesamtwert 0..1.
 */
export function sprechVergleich(erkannt: string, ziel: string): { woerter: { wort: string; ok: boolean }[]; anteil: number } {
  const z = normalisieren(ziel).split(' ').filter(Boolean);
  const e = ohneAkzente(normalisieren(erkannt)).split(' ').filter(Boolean);
  let j = 0;
  const woerter = z.map((w) => {
    const wn = ohneAkzente(w);
    for (let k = j; k < e.length; k++) {
      if (e[k] === wn || (wn.length >= 5 && levenshtein(e[k], wn) <= 1)) {
        j = k + 1;
        return { wort: w, ok: true };
      }
    }
    return { wort: w, ok: false };
  });
  const anteil = z.length ? woerter.filter((x) => x.ok).length / z.length : 0;
  return { woerter, anteil };
}

/** Satz in Wortbausteine zerlegen (Satzzeichen weg, Groß/klein bleibt) */
export function bausteine(satz: string): string[] {
  return satz
    .replace(/[.,!?;:„“"”«»…]/g, '')
    .split(/\s+/)
    .filter(Boolean);
}
