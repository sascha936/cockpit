/** Einheitliches Terminformat für alle Quellen. */
export type EventSource = 'scriptable' | 'google' | 'ics' | 'demo';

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
    obj = JSON.parse(text.trim().replace(/^﻿/, ''));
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

/** Demo-Termine relativ zu "jetzt", damit sofort etwas zu sehen ist. */
export function demoEvents(now = new Date()): CalEvent[] {
  const at = (days: number, h: number, m = 0) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };
  const day = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
  };
  const ev = (id: string, title: string, start: string, end: string, extra: Partial<CalEvent> = {}): CalEvent => ({
    id: `demo-${id}`, title, start, end, allDay: false, source: 'demo', calendar: 'Demo', ...extra,
  });
  return [
    ev('1', 'Zahnarzt', at(0, 16, 30), at(0, 17, 15), { location: 'Praxis am Markt' }),
    ev('2', 'Fußball Training', at(1, 19), at(1, 20, 30), { location: 'Sportplatz' }),
    ev('3', 'Elternabend – Rückmeldung bis spätestens ' + shortDate(new Date(Date.parse(at(2, 12)))), at(4, 19), at(4, 21)),
    ev('4', 'Fußball Spiel gegen FC Beispiel', at(5, 15), at(5, 17), { location: 'Auswärts' }),
    ev('5', 'Geburtstag Oma', day(6), day(7), { allDay: true }),
    ev('6', 'Team-Meeting', at(3, 10), at(3, 11), { notes: 'Bitte RSVP im Teamkanal' }),
    ev('7', 'Konzert', at(9, 20), at(9, 23), { notes: 'Frist für Ticketabholung 12:00' }),
  ];
}

function shortDate(d: Date): string {
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.`;
}
