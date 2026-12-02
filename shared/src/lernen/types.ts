/**
 * Datenmodell der Lerninhalte (content/serbisch/*.json) und des Lernfortschritts.
 * Inhalte sind reine Daten und können ohne Code-Änderung erweitert werden.
 */

/** Ein Wort oder eine Phrase */
export interface Eintrag {
  /** eindeutige ID, z. B. "begr-dobar-dan" */
  id: string;
  /** Serbisch, lateinische Schrift, ekavisch */
  sr: string;
  /** Serbisch, kyrillische Schrift (wird von tools/lernen-anreichern.mjs ergänzt) */
  cyr: string;
  /** Deutsch; mehrere akzeptierte Übersetzungen mit „|“ trennen, die erste wird angezeigt */
  de: string;
  /** Aussprachehilfe für Deutschsprachige */
  aussprache: string;
  /** Beispielsatz */
  bsp: { sr: string; cyr: string; de: string };
  /** "tts" = Sprachausgabe des Geräts, sonst relativer Pfad oder URL zu einer Audiodatei */
  audio: string;
  /** Wortart grob: wort | phrase | satz */
  typ: 'wort' | 'phrase' | 'satz';
  /** Optionales Bild als Icon-Name (Lucide), z. B. "Coffee" */
  bild?: string;
  /** Kurzer Hinweis (Kasus, Genus, Aspekt, Umgangssprache) */
  hinweis?: string;
  /** Unsicherer Eintrag: mit Gesprächspartnern prüfen */
  needs_review?: boolean;
  /** Aussprache von Hand gesetzt – wird beim Anreichern nicht überschrieben */
  aussprache_manuell?: boolean;
}

export interface Lektion {
  id: string;
  titel: string;
  /** IDs der Einträge, die in dieser Lektion neu sind */
  eintraege: string[];
}

export interface DialogZeile {
  /** "a" = Gegenüber, "ich" = du */
  wer: 'a' | 'ich';
  sr: string;
  de: string;
  /** Bei "ich": falsche Antwortmöglichkeiten (serbisch) */
  falsch?: string[];
}

export interface Dialog {
  id: string;
  titel: string;
  zeilen: DialogZeile[];
}

export type Stufe = 'A1' | 'A2' | 'B1';

export const STUFEN: { id: Stufe; titel: string }[] = [
  { id: 'A1', titel: 'A1 · Grundlagen' },
  { id: 'A2', titel: 'A2 · Alltag' },
  { id: 'B1', titel: 'B1 · Gespräche' },
];

export interface Einheit {
  id: string;
  nr: number;
  /** Sprachniveau (GER); fehlt es, gilt A1 */
  stufe?: Stufe;
  titel: string;
  beschreibung: string;
  eintraege: Eintrag[];
  lektionen: Lektion[];
  dialoge: Dialog[];
}

export interface Buchstabe {
  cyr: string;
  lat: string;
  aussprache: string;
  /** Beispielwort lateinisch / kyrillisch / deutsch */
  wort: { sr: string; cyr: string; de: string };
}

export interface KyrillischModul {
  titel: string;
  gruppen: { titel: string; buchstaben: string[] }[];
  buchstaben: Buchstabe[];
}

export interface PhrasenPaket {
  id: string;
  titel: string;
  situation: string;
  phrasen: { sr: string; cyr: string; de: string; aussprache: string; needs_review?: boolean }[];
}

export interface PartnerFrage {
  id: string;
  thema: string;
  frage: { sr: string; cyr: string; de: string };
  antworten: { sr: string; cyr: string; de: string }[];
  needs_review?: boolean;
}

export interface FortschrittsCheck {
  id: 'm1' | 'm3' | 'm6';
  titel: string;
  nachTagen: number;
  aufgaben: { de: string; sr: string; cyr: string; hinweis?: string }[];
}

// ---------- Fortschritt ----------

/** Wiederholungsstand eines Eintrags (Leitner-Stufen 0–7) */
export interface ItemStand {
  stufe: number;
  /** nächste Wiederholung (ms) */
  faellig: number;
  richtig: number;
  falsch: number;
  zuletzt: number;
}

export type Schrift = 'latein' | 'kyrillisch';
