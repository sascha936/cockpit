/**
 * Schlüsselwort-Erkennung, Fristberechnung, Regeln, Aufgaben und Erinnerungszeiten.
 */
import type { CockpitConfig, Rule } from './config';
import { type CalEvent, eventKey } from './events';

// ---------- Text-Normalisierung & Schlüsselwörter ----------

/** Klein, ß→ss, Umlaute ausgeschrieben, Akzente weg – damit "Fussball" = "Fußball". */
export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ');
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** true, wenn `term` in `text` am Wortanfang vorkommt ("anmelden" passt nicht in "abmelden"). */
export function containsTerm(text: string, term: string): boolean {
  const t = normalizeText(term).trim();
  if (!t) return false;
  const re = new RegExp(`(^|[^a-z0-9])${escapeRe(t)}`);
  return re.test(normalizeText(text));
}

/** Alle gefundenen Schlüsselwörter (Original-Schreibweise aus der Liste). */
export function findKeywords(text: string, keywords: string[]): string[] {
  const found: string[] = [];
  for (const k of keywords) if (k.trim() && containsTerm(text, k) && !found.includes(k)) found.push(k);
  return found;
}

export function eventText(e: CalEvent, field: 'titel' | 'titel+notizen' = 'titel+notizen'): string {
  return field === 'titel' ? e.title : [e.title, e.location ?? '', e.notes ?? ''].join('\n');
}

// ---------- Datum aus Text ----------

const DATE_TRIGGER =
  '(?:bis\\s+spaetestens|spaetestens|bis\\s+zum|bis|frist(?:\\s+endet)?|anmeldeschluss|meldeschluss|deadline|rueckmeldung\\s+bis)';

/**
 * Sucht ein Fristdatum im Text, z. B. "bis spätestens 12.05.", "Frist: 12.05.2026 18:00",
 * "Anmeldeschluss 3.6. um 20 Uhr", "deadline 2026-05-12". Ohne Uhrzeit gilt 23:59.
 * `ref` (meist Terminbeginn) bestimmt das Jahr, wenn es fehlt.
 */
export function extractDeadline(text: string, ref: Date): Date | null {
  const t = normalizeText(text);
  const time = '(?:\\s*,?\\s*(?:um\\s*)?(\\d{1,2})(?:[:.](\\d{2}))?\\s*(?:uhr|h)?)?';
  const de = new RegExp(`${DATE_TRIGGER}\\s*:?\\s*(?:zum|am|den)?\\s*(\\d{1,2})\\.\\s*(\\d{1,2})\\.(\\d{2,4})?${time}`);
  const iso = new RegExp(`${DATE_TRIGGER}\\s*:?\\s*(?:zum|am|den)?\\s*(\\d{4})-(\\d{2})-(\\d{2})(?:[t ](\\d{2}):(\\d{2}))?`);
  let y: number, mo: number, d: number, h: number | undefined, mi: number | undefined;
  let m = t.match(de);
  if (m) {
    d = +m[1];
    mo = +m[2];
    y = m[3] ? +m[3] : NaN;
    if (!Number.isNaN(y) && y < 100) y += 2000;
    if (m[4] !== undefined) {
      h = +m[4];
      mi = m[5] !== undefined ? +m[5] : 0;
    }
  } else if ((m = t.match(iso))) {
    y = +m[1];
    mo = +m[2];
    d = +m[3];
    if (m[4] !== undefined) {
      h = +m[4];
      mi = +m[5];
    }
  } else return null;
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || (h !== undefined && (h > 23 || (mi ?? 0) > 59))) return null;
  const make = (year: number) =>
    new Date(year, mo - 1, d, h ?? 23, h !== undefined ? mi ?? 0 : 59, 0, 0);
  if (Number.isNaN(y)) {
    y = ref.getFullYear();
    let c = make(y);
    // Frist liegt normalerweise vor dem Termin: weit danach → Vorjahr; weit davor → nächstes Jahr
    if (c.getTime() > ref.getTime() + 30 * 86400000) c = make(y - 1);
    else if (c.getTime() < ref.getTime() - 300 * 86400000) c = make(y + 1);
    return c.getMonth() === mo - 1 ? c : null;
  }
  const c = make(y);
  return c.getMonth() === mo - 1 ? c : null;
}

// ---------- Regeln ----------

export function ruleMatches(rule: Rule, e: CalEvent): boolean {
  if (!rule.enabled) return false;
  const text = eventText(e, rule.matchIn);
  return rule.contains.some((c) => containsTerm(text, c));
}

/** Frist einer Regel für einen Termin: Beginn − Tage − Stunden, optional zur festen Uhrzeit. */
export function ruleDeadline(rule: Rule, eventStart: Date): Date {
  const d = new Date(eventStart.getTime());
  d.setDate(d.getDate() - rule.daysBefore);
  d.setTime(d.getTime() - rule.hoursBefore * 3600000);
  if (rule.atTime) {
    const [h, m] = rule.atTime.split(':').map(Number);
    d.setHours(h, m, 0, 0);
  }
  return d;
}

// ---------- Aufgaben ----------

export type ItemKind = 'regel' | 'schluesselwort' | 'manuell';
export type Urgency = 'ueberfaellig' | 'heute' | 'bald' | 'spaeter' | 'ohne';

export interface ManualTask {
  id: string;
  title: string;
  deadline?: string;
  notes?: string;
  done: boolean;
  createdAt: string;
}

export interface ActionItem {
  id: string;
  kind: ItemKind;
  /** Was zu tun ist */
  title: string;
  /** Warum (Regelname / gefundene Schlüsselwörter) */
  reason: string;
  deadline?: string;
  eventKey?: string;
  eventTitle?: string;
  eventStart?: string;
  done: boolean;
}

export interface BuildOptions {
  now: Date;
  /** IDs der abgehakten Aufgaben */
  doneIds?: Iterable<string>;
  manualTasks?: ManualTask[];
}

/**
 * Baut die Liste "Noch zu erledigen" aus Terminen, Regeln, Schlüsselwörtern und manuellen Aufgaben.
 * Termine, die schon begonnen haben, erzeugen keine Aufgaben mehr.
 */
export function buildActionItems(events: CalEvent[], config: CockpitConfig, opts: BuildOptions): ActionItem[] {
  const done = new Set(opts.doneIds ?? []);
  const now = opts.now.getTime();
  const items: ActionItem[] = [];

  for (const e of events) {
    const start = new Date(e.start);
    if (start.getTime() <= now) continue;
    const key = eventKey(e);
    const text = eventText(e, 'titel+notizen');
    const explicit = extractDeadline(text, start);
    const capped = explicit && explicit.getTime() > start.getTime() ? start : explicit;
    const kws = findKeywords(text, config.keywords);
    let ruleHit = false;

    for (const r of config.rules) {
      if (!ruleMatches(r, e)) continue;
      ruleHit = true;
      const dl = capped ?? ruleDeadline(r, start);
      const id = `${key}|${r.id}`;
      items.push({
        id,
        kind: 'regel',
        title: r.action || r.name,
        reason: `Regel „${r.name}“` + (kws.length ? ` · ${kws.join(', ')}` : ''),
        deadline: dl.toISOString(),
        eventKey: key,
        eventTitle: e.title,
        eventStart: e.start,
        done: done.has(id),
      });
    }
    if (!ruleHit && kws.length) {
      const dl = capped ?? new Date(start.getTime() - config.general.keywordLeadHours * 3600000);
      const id = `${key}|kw`;
      items.push({
        id,
        kind: 'schluesselwort',
        title: `Handeln: ${e.title}`,
        reason: `Schlüsselwort: ${kws.join(', ')}`,
        deadline: dl.toISOString(),
        eventKey: key,
        eventTitle: e.title,
        eventStart: e.start,
        done: done.has(id),
      });
    }
  }

  for (const t of opts.manualTasks ?? []) {
    items.push({
      id: `manuell|${t.id}`,
      kind: 'manuell',
      title: t.title,
      reason: t.notes ? t.notes : 'Eigene Aufgabe',
      ...(t.deadline ? { deadline: t.deadline } : {}),
      done: t.done || done.has(`manuell|${t.id}`),
    });
  }
  return sortItems(items);
}

/** Offene zuerst, dann nach Frist (früheste zuerst), ohne Frist am Ende. */
export function sortItems(items: ActionItem[]): ActionItem[] {
  const dl = (i: ActionItem) => (i.deadline ? Date.parse(i.deadline) : Number.POSITIVE_INFINITY);
  return [...items].sort((a, b) => Number(a.done) - Number(b.done) || dl(a) - dl(b) || a.title.localeCompare(b.title));
}

export function urgencyOf(deadline: string | undefined, now: Date): Urgency {
  if (!deadline) return 'ohne';
  const t = Date.parse(deadline);
  const n = now.getTime();
  if (t < n) return 'ueberfaellig';
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  if (t <= endOfToday.getTime()) return 'heute';
  if (t - n <= 3 * 86400000) return 'bald';
  return 'spaeter';
}

export const URGENCY_LABEL: Record<Urgency, string> = {
  ueberfaellig: 'Überfällig',
  heute: 'Heute',
  bald: 'Bald',
  spaeter: 'Später',
  ohne: 'Ohne Frist',
};

/** Nur offene Aufgaben, die "rot" sind (überfällig, heute oder bald). */
export function urgentItems(items: ActionItem[], now: Date): ActionItem[] {
  return items.filter((i) => !i.done && ['ueberfaellig', 'heute', 'bald'].includes(urgencyOf(i.deadline, now)));
}

// ---------- Erinnerungen ----------

export interface PlannedReminder {
  /** stabile ID, damit erneutes Planen ersetzt statt verdoppelt */
  id: string;
  itemId: string;
  at: Date;
  title: string;
  body: string;
}

export function formatOffset(min: number): string {
  if (min === 0) return 'zur Frist';
  if (min % 1440 === 0) return min === 1440 ? '1 Tag vorher' : `${min / 1440} Tage vorher`;
  if (min % 60 === 0) return min === 60 ? '1 Stunde vorher' : `${min / 60} Stunden vorher`;
  return `${min} Minuten vorher`;
}

/**
 * Erinnerungszeitpunkte für eine Frist. Liegen alle schon in der Vergangenheit,
 * die Frist aber noch in der Zukunft (< 24 h), gibt es eine Erinnerung "gleich" (in 1 Minute).
 */
export function reminderTimes(deadline: Date, offsetsMinutes: number[], now: Date): { offset: number; at: Date }[] {
  const out = offsetsMinutes
    .map((o) => ({ offset: o, at: new Date(deadline.getTime() - o * 60000) }))
    .filter((x) => x.at.getTime() > now.getTime())
    .sort((a, b) => a.at.getTime() - b.at.getTime());
  const left = deadline.getTime() - now.getTime();
  if (out.length === 0 && left > 0 && left <= 86400000) out.push({ offset: -1, at: new Date(now.getTime() + 60000) });
  return out;
}

export function planReminders(items: ActionItem[], offsetsMinutes: number[], now: Date, fmtDeadline: (d: Date) => string): PlannedReminder[] {
  const out: PlannedReminder[] = [];
  for (const it of items) {
    if (it.done || !it.deadline) continue;
    const dl = new Date(it.deadline);
    for (const r of reminderTimes(dl, offsetsMinutes, now)) {
      out.push({
        id: `${it.id}#${r.offset}`,
        itemId: it.id,
        at: r.at,
        title: `⚠️ ${it.title}`,
        body: `Frist: ${fmtDeadline(dl)}` + (it.eventTitle && it.kind !== 'schluesselwort' ? ` · ${it.eventTitle}` : '') + ` (${it.reason})`,
      });
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}
