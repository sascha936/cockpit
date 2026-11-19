import { describe, expect, it } from 'vitest';
import { demoEvents, makeEventExport, mergeEvents, parseEventJson, upcomingEvents } from '../shared/src/events';
import { buildActionItems } from '../shared/src/tasks';
import { defaultConfig } from '../shared/src/config';

describe('Termin-JSON (Scriptable-Export)', () => {
  it('Rundreise Export → Import', () => {
    const ev = demoEvents(new Date('2026-11-19T12:00:00+01:00'));
    const text = JSON.stringify(makeEventExport(ev));
    const back = parseEventJson(text);
    expect(back).toHaveLength(ev.length);
    expect(back.every((e) => e.source === 'scriptable')).toBe(true);
  });
  it('akzeptiert Liste mit Scriptable-Feldnamen', () => {
    const r = parseEventJson('[{"title":"A","startDate":"2026-11-20T10:00:00Z","isAllDay":true},{"title":"","start":"x"}]');
    expect(r).toHaveLength(1);
    expect(r[0].allDay).toBe(true);
  });
  it('Fehlermeldungen', () => {
    expect(() => parseEventJson('nope')).toThrow(/Kein gültiges JSON/);
    expect(() => parseEventJson('{"a":1}')).toThrow(/Keine Termine/);
  });
});

describe('Terminliste', () => {
  const now = new Date('2026-11-19T12:00:00+01:00');
  it('kommende Termine inkl. laufender, ohne vergangene', () => {
    const ev = [
      { id: '1', title: 'vorbei', start: '2026-11-19T08:00:00+01:00', end: '2026-11-19T09:00:00+01:00', allDay: false, source: 'demo' as const },
      { id: '2', title: 'läuft', start: '2026-11-19T11:30:00+01:00', end: '2026-11-19T13:00:00+01:00', allDay: false, source: 'demo' as const },
      { id: '3', title: 'zu weit', start: '2026-12-30T11:30:00+01:00', allDay: false, source: 'demo' as const },
      { id: '4', title: 'morgen', start: '2026-11-20T11:30:00+01:00', allDay: false, source: 'demo' as const },
    ];
    expect(upcomingEvents(ev, now, 14).map((e) => e.title)).toEqual(['läuft', 'morgen']);
  });
  it('Duplikate aus mehreren Quellen zusammenführen', () => {
    const a = { id: 'g1', title: 'Treffen', start: '2026-11-20T10:00:00Z', allDay: false, source: 'google' as const };
    const b = { ...a, id: 'i1', source: 'ics' as const, title: ' treffen ' };
    expect(mergeEvents([a], [b])).toHaveLength(1);
  });
  it('Demo-Termine erzeugen Aufgaben', () => {
    const items = buildActionItems(demoEvents(now), defaultConfig(), { now });
    expect(items.filter((i) => i.kind === 'regel')).toHaveLength(2);
    expect(items.some((i) => i.eventTitle?.startsWith('Elternabend'))).toBe(true);
  });
});
