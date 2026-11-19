/**
 * Kleiner ICS-Parser (RFC 5545) mit einfacher Auflösung wiederkehrender Termine.
 * Unterstützt: VEVENT, Zeilenfaltung, DTSTART/DTEND (UTC, TZID, lokal, ganztägig), DURATION,
 * SUMMARY/LOCATION/DESCRIPTION/URL, RRULE (DAILY/WEEKLY/MONTHLY/YEARLY, INTERVAL, COUNT, UNTIL, BYDAY),
 * EXDATE, RECURRENCE-ID (geänderte Einzeltermine), STATUS:CANCELLED.
 */
import type { CalEvent } from './events';

interface Prop {
  name: string;
  params: Record<string, string>;
  value: string;
}

function unfold(text: string): string[] {
  return text.replace(/\r\n|\r/g, '\n').replace(/\n[ \t]/g, '').split('\n');
}

function parseLine(line: string): Prop | null {
  // Name;PARAM=..;PARAM="..":Wert  (Doppelpunkte in Anführungszeichen beachten)
  let inQ = false;
  let colon = -1;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') inQ = !inQ;
    else if (line[i] === ':' && !inQ) {
      colon = i;
      break;
    }
  }
  if (colon < 0) return null;
  const head = line.slice(0, colon);
  const value = line.slice(colon + 1);
  const parts = head.split(';');
  const params: Record<string, string> = {};
  for (const p of parts.slice(1)) {
    const eq = p.indexOf('=');
    if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, '');
  }
  return { name: parts[0].toUpperCase(), params, value };
}

function unescapeText(v: string): string {
  return v.replace(/\\n/gi, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\');
}

/** Offset (ms) einer Zeitzone zu einem UTC-Zeitpunkt, über Intl. */
function tzOffset(utcMs: number, tz: string): number {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const p: Record<string, number> = {};
  for (const x of dtf.formatToParts(new Date(utcMs))) if (x.type !== 'literal') p[x.type] = +x.value;
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second);
  return asUtc - utcMs;
}

/** Wanduhrzeit in Zeitzone → UTC-ms. Fällt auf lokale Zeit zurück, wenn die Zone unbekannt ist. */
export function zonedToUtc(y: number, mo: number, d: number, h: number, mi: number, s: number, tz?: string): number {
  if (!tz) return new Date(y, mo - 1, d, h, mi, s).getTime();
  try {
    const guess = Date.UTC(y, mo - 1, d, h, mi, s);
    let off = tzOffset(guess, tz);
    let t = guess - off;
    const off2 = tzOffset(t, tz);
    if (off2 !== off) t = guess - off2;
    return t;
  } catch {
    return new Date(y, mo - 1, d, h, mi, s).getTime();
  }
}

// Windows-Zonennamen (Outlook) auf IANA
const WIN_TZ: Record<string, string> = {
  'W. Europe Standard Time': 'Europe/Berlin',
  'Central Europe Standard Time': 'Europe/Budapest',
  'Romance Standard Time': 'Europe/Paris',
  'GMT Standard Time': 'Europe/London',
  'Eastern Standard Time': 'America/New_York',
  'Pacific Standard Time': 'America/Los_Angeles',
  'Central Standard Time': 'America/Chicago',
};

interface IcsDate {
  ms: number;
  allDay: boolean;
}

function parseIcsDate(p: Prop): IcsDate | null {
  const v = p.value.trim();
  let m = /^(\d{4})(\d{2})(\d{2})$/.exec(v);
  if (m || p.params.VALUE === 'DATE') {
    m = m ?? /^(\d{4})(\d{2})(\d{2})/.exec(v);
    if (!m) return null;
    return { ms: new Date(+m[1], +m[2] - 1, +m[3]).getTime(), allDay: true };
  }
  m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/.exec(v);
  if (!m) return null;
  const [y, mo, d, h, mi, s] = [+m[1], +m[2], +m[3], +m[4], +m[5], m[6] ? +m[6] : 0];
  if (m[7]) return { ms: Date.UTC(y, mo - 1, d, h, mi, s), allDay: false };
  const tzRaw = p.params.TZID;
  const tz = tzRaw ? WIN_TZ[tzRaw] ?? tzRaw.replace(/^\/+/, '') : undefined;
  return { ms: zonedToUtc(y, mo, d, h, mi, s, tz), allDay: false };
}

function parseDuration(v: string): number {
  const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(v.trim());
  if (!m) return 0;
  const sign = m[1] === '-' ? -1 : 1;
  return sign * ((+(m[2] ?? 0) * 7 + +(m[3] ?? 0)) * 86400000 + +(m[4] ?? 0) * 3600000 + +(m[5] ?? 0) * 60000 + +(m[6] ?? 0) * 1000);
}

interface RawEvent {
  uid: string;
  summary: string;
  location?: string;
  description?: string;
  url?: string;
  start: IcsDate;
  durationMs: number;
  rrule?: Record<string, string>;
  exdates: number[];
  recurrenceId?: number;
  cancelled: boolean;
  tzid?: string;
}

const DAY_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/** Vorkommen einer RRULE im Fenster [from, to]. Lokale Wanduhrzeit bleibt über Sommerzeit stabil. */
function expandRule(ev: RawEvent, from: number, to: number, maxCount = 500): number[] {
  const r = ev.rrule!;
  const freq = r.FREQ;
  const interval = Math.max(1, parseInt(r.INTERVAL ?? '1', 10) || 1);
  const count = r.COUNT ? parseInt(r.COUNT, 10) : Infinity;
  let until = Infinity;
  if (r.UNTIL) {
    const u = parseIcsDate({ name: 'UNTIL', params: {}, value: r.UNTIL });
    if (u) until = u.allDay ? u.ms + 86400000 - 1 : u.ms;
  }
  const byDay = r.BYDAY ? r.BYDAY.split(',').map((x) => x.trim().slice(-2)) : null;
  const start = new Date(ev.start.ms);
  const out: number[] = [];
  let n = 0;
  const push = (d: Date): boolean => {
    const t = d.getTime();
    if (t < ev.start.ms) return true;
    if (t > until || n >= count) return false;
    n++;
    if (t + ev.durationMs >= from && t <= to) out.push(t);
    return t <= to && out.length < maxCount;
  };
  const shift = (base: Date, days: number) => {
    const d = new Date(base);
    d.setDate(d.getDate() + days);
    return d;
  };
  if (freq === 'DAILY') {
    for (let i = 0; i < 5000; i++) if (!push(shift(start, i * interval))) break;
  } else if (freq === 'WEEKLY') {
    const days = byDay ? byDay.map((c) => DAY_CODES.indexOf(c)).filter((x) => x >= 0).sort() : [start.getDay()];
    // Wochenbeginn Montag (WKST=MO Standard in Europa); Sonntag zählt als Tag 7
    const startDow = (start.getDay() + 6) % 7;
    const weekStart = shift(start, -startDow);
    const order = days.map((d) => (d + 6) % 7).sort((a, b) => a - b);
    outer: for (let w = 0; w < 2000; w++) {
      for (const od of order) {
        const d = shift(weekStart, w * 7 * interval + od);
        if (!push(d)) break outer;
      }
    }
  } else if (freq === 'MONTHLY') {
    for (let i = 0; i < 1200; i++) {
      const d = new Date(start);
      d.setDate(1);
      d.setMonth(start.getMonth() + i * interval);
      const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      if (start.getDate() > dim) continue; // 31. gibt es nicht in jedem Monat
      d.setDate(start.getDate());
      if (!push(d)) break;
    }
  } else if (freq === 'YEARLY') {
    for (let i = 0; i < 200; i++) {
      const d = new Date(start);
      d.setFullYear(start.getFullYear() + i * interval);
      if (d.getMonth() !== start.getMonth()) continue; // 29.02.
      if (!push(d)) break;
    }
  } else {
    if (ev.start.ms + ev.durationMs >= from && ev.start.ms <= to) out.push(ev.start.ms);
  }
  return out;
}

export interface IcsParseResult {
  events: CalEvent[];
  calendarName?: string;
}

/**
 * ICS-Text in Termine umwandeln. Wiederholungen werden im Fenster [from, to] aufgelöst.
 */
export function parseIcs(text: string, from: Date, to: Date, calendarLabel?: string): IcsParseResult {
  const lines = unfold(text);
  const raws: RawEvent[] = [];
  let cur: Partial<RawEvent> & { endProp?: Prop; startProp?: Prop } | null = null;
  let calName: string | undefined;
  let depth = 0; // VALARM etc. innerhalb VEVENT ignorieren
  for (const line of lines) {
    if (!line.trim()) continue;
    const p = parseLine(line);
    if (!p) continue;
    if (p.name === 'BEGIN') {
      if (p.value.toUpperCase() === 'VEVENT') {
        cur = { exdates: [], cancelled: false };
        depth = 0;
      } else if (cur) depth++;
      continue;
    }
    if (p.name === 'END') {
      if (p.value.toUpperCase() === 'VEVENT' && cur) {
        const start = cur.startProp ? parseIcsDate(cur.startProp) : null;
        if (start) {
          let dur = 0;
          if (cur.endProp) {
            const e = parseIcsDate(cur.endProp);
            if (e) dur = e.ms - start.ms;
          } else if (cur.durationMs) dur = cur.durationMs;
          else dur = start.allDay ? 86400000 : 0;
          raws.push({
            uid: cur.uid ?? `ics-${raws.length}`,
            summary: cur.summary ?? '(ohne Titel)',
            location: cur.location,
            description: cur.description,
            url: cur.url,
            start,
            durationMs: Math.max(0, dur),
            rrule: cur.rrule,
            exdates: cur.exdates ?? [],
            recurrenceId: cur.recurrenceId,
            cancelled: !!cur.cancelled,
          });
        }
        cur = null;
      } else if (cur) depth--;
      continue;
    }
    if (!cur) {
      if (p.name === 'X-WR-CALNAME') calName = unescapeText(p.value);
      continue;
    }
    if (depth > 0) continue;
    switch (p.name) {
      case 'UID':
        cur.uid = p.value;
        break;
      case 'SUMMARY':
        cur.summary = unescapeText(p.value);
        break;
      case 'LOCATION':
        cur.location = unescapeText(p.value) || undefined;
        break;
      case 'DESCRIPTION':
        cur.description = unescapeText(p.value) || undefined;
        break;
      case 'URL':
        cur.url = p.value;
        break;
      case 'DTSTART':
        cur.startProp = p;
        break;
      case 'DTEND':
        cur.endProp = p;
        break;
      case 'DURATION':
        cur.durationMs = parseDuration(p.value);
        break;
      case 'STATUS':
        cur.cancelled = p.value.toUpperCase() === 'CANCELLED';
        break;
      case 'RRULE': {
        const r: Record<string, string> = {};
        for (const kv of p.value.split(';')) {
          const [k, v] = kv.split('=');
          if (k && v) r[k.toUpperCase()] = v.toUpperCase();
        }
        cur.rrule = r;
        break;
      }
      case 'EXDATE':
        for (const v of p.value.split(',')) {
          const d = parseIcsDate({ ...p, value: v });
          if (d) cur.exdates!.push(d.ms);
        }
        break;
      case 'RECURRENCE-ID': {
        const d = parseIcsDate(p);
        if (d) cur.recurrenceId = d.ms;
        break;
      }
    }
  }

  const f = from.getTime();
  const t = to.getTime();
  // geänderte Einzeltermine einer Serie: uid → Set(original-Startzeiten)
  const overrides = new Map<string, Set<number>>();
  for (const r of raws) if (r.recurrenceId !== undefined) {
    if (!overrides.has(r.uid)) overrides.set(r.uid, new Set());
    overrides.get(r.uid)!.add(r.recurrenceId);
  }
  const label = calendarLabel ?? calName;
  const events: CalEvent[] = [];
  for (const r of raws) {
    if (r.cancelled) continue;
    const starts = r.rrule && r.recurrenceId === undefined ? expandRule(r, f, t) : r.start.ms + r.durationMs >= f && r.start.ms <= t ? [r.start.ms] : [];
    const ex = new Set(r.exdates);
    const ov = overrides.get(r.uid);
    for (const s of starts) {
      if (ex.has(s)) continue;
      if (r.recurrenceId === undefined && ov?.has(s)) continue;
      events.push({
        id: `ics:${r.uid}`,
        title: r.summary,
        start: new Date(s).toISOString(),
        end: new Date(s + r.durationMs).toISOString(),
        allDay: r.start.allDay,
        ...(r.location ? { location: r.location } : {}),
        ...(r.description ? { notes: r.description } : {}),
        ...(label ? { calendar: label } : {}),
        ...(r.url ? { url: r.url } : {}),
        source: 'ics',
      });
    }
  }
  events.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  return { events, calendarName: calName };
}

/** webcal:// → https:// */
export function normalizeIcsUrl(url: string): string {
  return url.trim().replace(/^webcals?:\/\//i, 'https://');
}
