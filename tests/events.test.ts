import { describe, expect, it } from 'vitest';
import { makeEventExport, mergeEvents, parseEventJson, upcomingEvents, type CalEvent } from '../shared/src/events';
import { buildActionItems } from '../shared/src/tasks';
import { testConfig } from './helpers';

describe('Termin-JSON (Scriptable-Export)', () => {
  it('Rundreise Export → Import', () => {
    const ev: CalEvent[] = [
      { id: 'a', title: 'Fußball Training', start: '2026-11-20T18:00:00.000Z', end: '2026-11-20T19:30:00.000Z', allDay: false, source: 'ics', location: 'Platz' },
      { id: 'b', title: 'Elternabend', start: '2026-11-24T18:00:00.000Z', allDay: false, source: 'ics', notes: 'Rückmeldung bis 21.11.' },
    ];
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
      { id: '1', title: 'vorbei', start: '2026-11-19T08:00:00+01:00', end: '2026-11-19T09:00:00+01:00', allDay: false, source: 'ics' as const },
      { id: '2', title: 'läuft', start: '2026-11-19T11:30:00+01:00', end: '2026-11-19T13:00:00+01:00', allDay: false, source: 'ics' as const },
      { id: '3', title: 'zu weit', start: '2026-12-30T11:30:00+01:00', allDay: false, source: 'ics' as const },
      { id: '4', title: 'morgen', start: '2026-11-20T11:30:00+01:00', allDay: false, source: 'ics' as const },
    ];
    expect(upcomingEvents(ev, now, 14).map((e) => e.title)).toEqual(['läuft', 'morgen']);
  });
  it('Duplikate aus mehreren Quellen zusammenführen', () => {
    const a = { id: 'g1', title: 'Treffen', start: '2026-11-20T10:00:00Z', allDay: false, source: 'google' as const };
    const b = { ...a, id: 'i1', source: 'ics' as const, title: ' treffen ' };
    expect(mergeEvents([a], [b])).toHaveLength(1);
  });
  it('Termine erzeugen Aufgaben aus Regel und Schlüsselwort', () => {
    const ev: CalEvent[] = [
      { id: 'a', title: 'Fußball Training', start: '2026-11-22T18:00:00.000Z', allDay: false, source: 'ics' },
      { id: 'b', title: 'Elternabend', start: '2026-11-24T18:00:00.000Z', allDay: false, source: 'ics', notes: 'Rückmeldung bis 21.11.' },
    ];
    const items = buildActionItems(ev, testConfig(), { now });
    expect(items.map((i) => i.kind)).toEqual(['regel', 'schluesselwort']);
    expect(items[1].title).toBe('Elternabend');
  });
});
