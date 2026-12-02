/**
 * Baut Übungen für Lektionen, Wiederholungen, Einheitentests und das Kyrillisch-Modul.
 * Prinzip: erst erkennen, dann selbst bilden, dann sprechen. Zufall wird injiziert (testbar).
 */
import { bausteine } from './check';
import type { Buchstabe, Dialog, Einheit, Eintrag, ItemStand, Lektion } from './types';

export type Rng = () => number;

export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function mischen<T>(arr: T[], rng: Rng): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** erste (angezeigte) deutsche Übersetzung */
export function deText(e: Pick<Eintrag, 'de'>): string {
  return e.de.split('|')[0].trim();
}

export type Aufgabe =
  | { art: 'karte'; key: string; items: string[]; eintrag: Eintrag }
  | { art: 'auswahl'; key: string; items: string[]; eintrag: Eintrag; richtung: 'sr-de' | 'de-sr'; optionen: { text: string; bild?: string; id: string }[]; loesung: string }
  | { art: 'paare'; key: string; items: string[]; paare: { id: string; sr: string; de: string }[] }
  | { art: 'hoeren'; key: string; items: string[]; eintrag: Eintrag; sr: string; optionen: string[]; loesung: string }
  | { art: 'diktat'; key: string; items: string[]; eintrag: Eintrag; sr: string; loesung: string }
  | { art: 'bausteine'; key: string; items: string[]; eintrag: Eintrag; richtung: 'sr-de' | 'de-sr'; quelle: string; quelleSr: string; loesung: string; bausteine: string[] }
  | { art: 'luecke'; key: string; items: string[]; eintrag: Eintrag; vor: string; nach: string; loesung: string; optionen: string[]; de: string; satzSr: string }
  | { art: 'sprechen'; key: string; items: string[]; eintrag: Eintrag; de: string; sr: string; modus: 'uebersetzen' | 'nachsprechen' }
  | { art: 'dialog'; key: string; items: string[]; dialog: Dialog };

export type AufgabeArt = Aufgabe['art'];

export interface Optionen {
  /** Sprechübungen einbauen */
  sprechen: boolean;
  /** Hörübungen einbauen (Sprachausgabe vorhanden) */
  hoeren: boolean;
}

const STANDARD: Optionen = { sprechen: true, hoeren: true };

function andere(pool: Eintrag[], e: Eintrag, n: number, rng: Rng, gleicherTyp = true): Eintrag[] {
  const kand = pool.filter((x) => x.id !== e.id && deText(x) !== deText(e) && x.sr !== e.sr);
  const bevorzugt = gleicherTyp ? kand.filter((x) => x.typ === e.typ) : kand;
  const rest = kand.filter((x) => !bevorzugt.includes(x));
  return [...mischen(bevorzugt, rng), ...mischen(rest, rng)].slice(0, n);
}

let zaehler = 0;
const key = (p: string) => `${p}-${++zaehler}`;

export function auswahl(e: Eintrag, pool: Eintrag[], richtung: 'sr-de' | 'de-sr', rng: Rng): Aufgabe {
  const falsch = andere(pool, e, 3, rng);
  const opt = mischen([e, ...falsch], rng).map((x) => ({ id: x.id, text: richtung === 'sr-de' ? deText(x) : x.sr, ...(x.bild ? { bild: x.bild } : {}) }));
  return { art: 'auswahl', key: key('a'), items: [e.id], eintrag: e, richtung, optionen: opt, loesung: richtung === 'sr-de' ? deText(e) : e.sr };
}

export function paare(es: Eintrag[], rng: Rng): Aufgabe {
  // nur eindeutige Paare: keine doppelten Übersetzungen oder serbischen Texte
  const sel: Eintrag[] = [];
  for (const e of mischen(es, rng)) {
    if (sel.some((x) => deText(x).toLowerCase() === deText(e).toLowerCase() || x.sr.toLowerCase() === e.sr.toLowerCase())) continue;
    sel.push(e);
    if (sel.length === 5) break;
  }
  return { art: 'paare', key: key('p'), items: sel.map((x) => x.id), paare: sel.map((x) => ({ id: x.id, sr: x.sr, de: deText(x) })) };
}

export function hoeren(e: Eintrag, pool: Eintrag[], rng: Rng): Aufgabe {
  const satz = e.typ === 'wort' ? e.sr : e.bsp.sr;
  const falsch = andere(pool, e, 3, rng).map((x) => (e.typ === 'wort' ? x.sr : x.bsp.sr));
  return { art: 'hoeren', key: key('h'), items: [e.id], eintrag: e, sr: satz, optionen: mischen([satz, ...falsch], rng), loesung: satz };
}

export function diktat(e: Eintrag): Aufgabe {
  return { art: 'diktat', key: key('d'), items: [e.id], eintrag: e, sr: e.sr, loesung: e.sr };
}

export function bausteinAufgabe(e: Eintrag, pool: Eintrag[], richtung: 'sr-de' | 'de-sr', rng: Rng, nutzeBeispiel = true): Aufgabe {
  const srSatz = nutzeBeispiel ? e.bsp.sr : e.sr;
  const deSatz = nutzeBeispiel ? e.bsp.de : deText(e);
  const ziel = richtung === 'sr-de' ? deSatz : srSatz;
  const quelle = richtung === 'sr-de' ? srSatz : deSatz;
  const zielTeile = bausteine(ziel);
  const fremd = andere(pool, e, 6, rng, false)
    .flatMap((x) => bausteine(richtung === 'sr-de' ? x.bsp.de : x.bsp.sr))
    .filter((w) => !zielTeile.some((z) => z.toLowerCase() === w.toLowerCase()));
  const ablenker = mischen([...new Set(fremd)], rng).slice(0, Math.min(4, Math.max(2, Math.ceil(zielTeile.length / 2))));
  return {
    art: 'bausteine',
    key: key('b'),
    items: [e.id],
    eintrag: e,
    richtung,
    quelle,
    quelleSr: srSatz,
    loesung: ziel,
    bausteine: mischen([...zielTeile, ...ablenker], rng),
  };
}

/** Lückentext aus dem Beispielsatz – nur wenn der Eintrag wörtlich im Satz vorkommt. */
export function luecke(e: Eintrag, pool: Eintrag[], rng: Rng): Aufgabe | null {
  const satz = e.bsp.sr;
  const wort = e.sr.replace(/[?!.,]/g, '').trim();
  const idx = satz.toLowerCase().indexOf(wort.toLowerCase());
  if (idx < 0 || !wort) return null;
  const original = satz.slice(idx, idx + wort.length);
  // Groß-/Kleinschreibung der Ablenker an die Lösung anpassen, damit sie nichts verrät
  const gross = original[0] !== original[0].toLowerCase();
  const form = (x: string) => (gross ? x.charAt(0).toUpperCase() + x.slice(1) : x.charAt(0).toLowerCase() + x.slice(1));
  const falsch = andere(pool, e, 3, rng)
    .map((x) => form(x.sr.replace(/[?!.,]/g, '').trim()))
    .filter((x) => x.toLowerCase() !== wort.toLowerCase());
  return {
    art: 'luecke',
    key: key('l'),
    items: [e.id],
    eintrag: e,
    vor: satz.slice(0, idx),
    nach: satz.slice(idx + wort.length),
    loesung: original,
    optionen: mischen([original, ...falsch.slice(0, 3)], rng),
    de: e.bsp.de,
    satzSr: satz,
  };
}

export function sprechen(e: Eintrag, modus: 'uebersetzen' | 'nachsprechen'): Aufgabe {
  const sr = modus === 'uebersetzen' ? e.sr : e.bsp.sr;
  const de = modus === 'uebersetzen' ? deText(e) : e.bsp.de;
  return { art: 'sprechen', key: key('s'), items: [e.id], eintrag: e, de, sr, modus };
}

export function dialogAufgabe(d: Dialog): Aufgabe {
  return { art: 'dialog', key: key('g'), items: [], dialog: d };
}

/** Pool für Ablenker: alle Einträge der Einheit (und früherer Einheiten). */
export function poolBis(einheiten: Einheit[], nr: number): Eintrag[] {
  return einheiten.filter((u) => u.nr <= nr).flatMap((u) => u.eintraege);
}

/**
 * Lektion: neue Einträge kennenlernen, erkennen, bilden, sprechen.
 * Dazu bis zu 3 fällige Einträge aus früheren Lektionen.
 */
export function lektionAufgaben(
  einheit: Einheit,
  lektion: Lektion,
  pool: Eintrag[],
  faelligeEintraege: Eintrag[],
  rng: Rng,
  opt: Optionen = STANDARD,
): Aufgabe[] {
  const neu = lektion.eintraege.map((id) => einheit.eintraege.find((e) => e.id === id)!).filter(Boolean);
  const start: Aufgabe[] = [];
  // 1. Kennenlernen: Karte, direkt danach erkennen
  for (const e of neu) {
    start.push({ art: 'karte', key: key('k'), items: [e.id], eintrag: e });
    start.push(auswahl(e, pool, 'sr-de', rng));
  }
  // 2. Erkennen und Bilden gemischt
  const mitte: Aufgabe[] = [];
  const paarKandidaten = new Set(neu.map((e) => deText(e).toLowerCase()));
  if (paarKandidaten.size >= 3) mitte.push(paare(neu, rng));
  for (const e of neu) {
    const varianten: (Aufgabe | null)[] = [auswahl(e, pool, 'de-sr', rng)];
    if (opt.hoeren) varianten.push(hoeren(e, pool, rng));
    varianten.push(luecke(e, pool, rng));
    varianten.push(bausteinAufgabe(e, pool, rng() < 0.5 ? 'sr-de' : 'de-sr', rng));
    const moeglich = varianten.filter((x): x is Aufgabe => !!x);
    mitte.push(...mischen(moeglich, rng).slice(0, 2));
  }
  // 3. Sprechen: jeder Eintrag einmal (übersetzen), Sätze zusätzlich nachsprechen
  const sprech: Aufgabe[] = [];
  if (opt.sprechen) {
    for (const e of neu) sprech.push(sprechen(e, 'uebersetzen'));
    for (const e of mischen(neu, rng).slice(0, 2)) sprech.push(sprechen(e, 'nachsprechen'));
  } else {
    for (const e of mischen(neu, rng).slice(0, 2)) sprech.push(bausteinAufgabe(e, pool, 'de-sr', rng));
  }
  // 4. Wiederholung älterer Einträge
  const wdh = faelligeEintraege.slice(0, 3).map((e) => (opt.sprechen && rng() < 0.5 ? sprechen(e, 'uebersetzen') : auswahl(e, pool, 'de-sr', rng)));
  // 5. Dialog: in den letzten Lektionen der Einheit
  const idx = einheit.lektionen.findIndex((l) => l.id === lektion.id);
  const abEnde = einheit.lektionen.length - 1 - idx;
  const dlg = einheit.dialoge[abEnde] && abEnde < 2 ? [dialogAufgabe(einheit.dialoge[abEnde])] : [];
  return [...start, ...mischen([...mitte, ...wdh], rng), ...sprech, ...dlg];
}

/** Einheitentest: gemischte Aufgaben über alle Einträge, ohne Karten. */
export function testAufgaben(einheit: Einheit, pool: Eintrag[], rng: Rng, opt: Optionen = STANDARD, anzahl = 16): Aufgabe[] {
  const es = mischen(einheit.eintraege, rng).slice(0, anzahl);
  const out: Aufgabe[] = es.map((e, i) => {
    const typ = i % 5;
    if (typ === 0) return auswahl(e, pool, 'de-sr', rng);
    if (typ === 1 && opt.sprechen) return sprechen(e, 'uebersetzen');
    if (typ === 2) return luecke(e, pool, rng) ?? bausteinAufgabe(e, pool, 'sr-de', rng);
    if (typ === 3 && opt.hoeren) return hoeren(e, pool, rng);
    return bausteinAufgabe(e, pool, 'de-sr', rng);
  });
  if (einheit.dialoge[0]) out.push(dialogAufgabe(einheit.dialoge[0]));
  return out;
}

export type WiederholModus = 'gemischt' | 'sprechen';

/** Wiederholung fälliger und schwacher Einträge. */
export function wiederholAufgaben(eintraege: Eintrag[], pool: Eintrag[], rng: Rng, modus: WiederholModus, opt: Optionen = STANDARD): Aufgabe[] {
  const es = eintraege.slice(0, 15);
  if (modus === 'sprechen' && opt.sprechen) return es.map((e) => sprechen(e, rng() < 0.7 ? 'uebersetzen' : 'nachsprechen'));
  return es.map((e, i) => {
    const t = i % 4;
    if (t === 0 && opt.sprechen) return sprechen(e, 'uebersetzen');
    if (t === 1 && opt.hoeren) return diktat(e);
    if (t === 2) return auswahl(e, pool, 'de-sr', rng);
    return bausteinAufgabe(e, pool, 'de-sr', rng, e.typ !== 'wort');
  });
}

/** Einträge, die in einer Einheit bis zu einer Lektion vorkamen und fällig sind. */
export function faelligAus(eintraege: Eintrag[], staende: Record<string, ItemStand>, now: number): Eintrag[] {
  return eintraege
    .filter((e) => staende[e.id] && staende[e.id].faellig <= now && staende[e.id].richtig + staende[e.id].falsch > 0)
    .sort((a, b) => staende[a.id].faellig - staende[b.id].faellig);
}

// ---------- Kyrillisch ----------

export type KyrAufgabe =
  | { art: 'kyr-karte'; key: string; b: Buchstabe }
  | { art: 'kyr-auswahl'; key: string; frage: string; optionen: string[]; loesung: string; hinweis: string; lesen: boolean };

export function kyrillischAufgaben(gruppe: Buchstabe[], alle: Buchstabe[], rng: Rng): KyrAufgabe[] {
  const out: KyrAufgabe[] = [];
  for (const b of gruppe) out.push({ art: 'kyr-karte', key: key('ck'), b });
  for (const b of mischen(gruppe, rng)) {
    const falsch = mischen(alle.filter((x) => x.cyr !== b.cyr), rng).slice(0, 3);
    out.push({ art: 'kyr-auswahl', key: key('ca'), frage: b.cyr, optionen: mischen([b.lat, ...falsch.map((x) => x.lat)], rng), loesung: b.lat, hinweis: 'Welcher lateinische Buchstabe ist das?', lesen: false });
  }
  for (const b of mischen(gruppe, rng)) {
    const falsch = mischen(alle.filter((x) => x.cyr !== b.cyr), rng).slice(0, 3);
    out.push({ art: 'kyr-auswahl', key: key('cw'), frage: b.wort.cyr, optionen: mischen([b.wort.sr, ...falsch.map((x) => x.wort.sr)], rng), loesung: b.wort.sr, hinweis: 'Lies das Wort.', lesen: true });
  }
  return out;
}
