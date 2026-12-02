/** Einheitliches Terminformat für alle Quellen. */
export type EventSource = 'scriptable' | 'google' | 'ics';

export interface CalEvent {
  /** Eindeutige ID der Quelle (bei Serien für alle Vorkommen gleich) */
  id: string;
  title: string;
  /** ISO-8601 mit Zeitzone/UTC */
  start: string;
  end?: string;
  allDay: boolean;
  location?: string;
  notes?: string;
  calendar?: string;
  source: EventSource;
  url?: string;
}

export interface EventExport {
  format: 'cockpit-termine';
  version: 1;
  exportedAt: string;
  events: CalEvent[];
}

/** Eindeutiger Schlüssel pro Vorkommen (Serien-Termine haben dieselbe ID). */
export function eventKey(e: CalEvent): string {
  return `${e.id}@${e.start}`;
}

export function makeEventExport(events: CalEvent[], now = new Date()): EventExport {
  return { format: 'cockpit-termine', version: 1, exportedAt: now.toISOString(), events };
}

function toIso(v: unknown): string | null {
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  const t = typeof v === 'number' ? v : Date.parse(v);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}

/** Termin-JSON (Scriptable-Export oder einfache Liste) lesen. */
export function parseEventJson(text: string, source: EventSource = 'scriptable'): CalEvent[] {
  let obj: unknown;
  try {
    obj = JSON.parse(text.trim().replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('Kein gültiges JSON. Bitte den kompletten Export aus Scriptable einfügen.');
  }
  let list: unknown[];
  if (Array.isArray(obj)) list = obj;
  else if (obj && typeof obj === 'object' && Array.isArray((obj as { events?: unknown }).events))
    list = (obj as { events: unknown[] }).events;
  else throw new Error('Keine Termine gefunden (erwartet: {"events": [...]}).');

  const out: CalEvent[] = [];
  list.forEach((raw, i) => {
    if (!raw || typeof raw !== 'object') return;
    const r = raw as Record<string, unknown>;
    const start = toIso(r.start ?? r.startDate);
    const title = typeof r.title === 'string' ? r.title : '';
    if (!start || !title) return;
    const end = toIso(r.end ?? r.endDate) ?? undefined;
    out.push({
      id: typeof r.id === 'string' && r.id ? r.id : `import-${i}-${start}`,
      title,
      start,
      ...(end ? { end } : {}),
      allDay: r.allDay === true || r.isAllDay === true,
      ...(typeof r.location === 'string' && r.location ? { location: r.location } : {}),
      ...(typeof r.notes === 'string' && r.notes ? { notes: r.notes } : {}),
      ...(typeof r.calendar === 'string' && r.calendar ? { calendar: r.calendar } : {}),
      ...(typeof r.url === 'string' && r.url ? { url: r.url } : {}),
      source,
    });
  });
  return sortEvents(out);
}

export function sortEvents(events: CalEvent[]): CalEvent[] {
  return [...events].sort((a, b) => Date.parse(a.start) - Date.parse(b.start) || a.title.localeCompare(b.title));
}

/** Termine im Fenster [now - laufend, now + days]. Laufende Termine bleiben sichtbar. */
export function upcomingEvents(events: CalEvent[], now: Date, days: number): CalEvent[] {
  const from = now.getTime();
  const to = from + days * 86400000;
  return sortEvents(
    events.filter((e) => {
      const s = Date.parse(e.start);
      const en = e.end ? Date.parse(e.end) : s + (e.allDay ? 86400000 : 3600000);
      return en > from && s < to;
    }),
  );
}

/** Doppelte Termine (gleicher Titel + Start) aus mehreren Quellen zusammenführen. */
export function mergeEvents(...lists: CalEvent[][]): CalEvent[] {
  const map = new Map<string, CalEvent>();
  for (const list of lists)
    for (const e of list) {
      const k = `${e.title.trim().toLowerCase()}|${Date.parse(e.start)}`;
      if (!map.has(k)) map.set(k, e);
    }
  return sortEvents([...map.values()]);
}
