import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeIcsUrl, parseIcs, zonedToUtc } from '../shared/src/ics';

const text = readFileSync(join(__dirname, 'fixtures/ics/beispiel.ics'), 'utf8');
const local = (iso: string) => new Date(iso).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' });

describe('ICS-Parser', () => {
  const { events, calendarName } = parseIcs(text, new Date('2026-11-19T00:00:00+01:00'), new Date('2026-12-10T00:00:00+01:00'));

  it('liest Kalendername', () => {
    expect(calendarName).toBe('Verein');
    expect(events.every((e) => e.calendar === 'Verein')).toBe(true);
  });

  it('löst wöchentliche Serie mit BYDAY, EXDATE und RECURRENCE-ID auf', () => {
    const tr = events.filter((e) => e.title.startsWith('Fußball Training'));
    const starts = tr.map((e) => local(e.start));
    expect(starts).toEqual([
      '19.11.2026, 19:00:00',
      '24.11.2026, 18:00:00', // verlegt
      // 26.11. per EXDATE entfallen
      '1.12.2026, 19:00:00',
      '3.12.2026, 19:00:00',
      '8.12.2026, 19:00:00',
    ]);
    expect(tr[1].title).toBe('Fußball Training (verlegt)');
    expect(tr[0].location).toBe('Sportplatz, Halle 2');
    expect(tr[0].end && (Date.parse(tr[0].end) - Date.parse(tr[0].start)) / 60000).toBe(90);
    // Serien teilen die ID
    expect(new Set(tr.map((e) => e.id)).size).toBe(1);
  });

  it('ganztägiger Termin mit gefalteter Beschreibung; VALARM wird ignoriert', () => {
    const f = events.find((e) => e.title.startsWith('Sommerfest'))!;
    expect(f.allDay).toBe(true);
    expect(local(f.start)).toBe('5.12.2026, 00:00:00');
    expect(f.notes).toBe('Bitte Rückmeldung, wer Kuchen mitbringt.\nDanke!Fortsetzung der Zeile');
  });

  it('UTC-Zeit mit DURATION', () => {
    const c = events.find((e) => e.title === 'Call USA')!;
    expect(local(c.start)).toBe('21.11.2026, 17:00:00');
    expect((Date.parse(c.end!) - Date.parse(c.start)) / 60000).toBe(45);
  });

  it('abgesagte Termine fehlen', () => {
    expect(events.find((e) => e.title === 'Abgesagt')).toBeUndefined();
  });

  it('monatlich am 31. nur in Monaten mit 31 Tagen, COUNT beachtet', () => {
    const all = parseIcs(text, new Date('2026-01-01'), new Date('2028-01-01')).events.filter((e) => e.title === 'Monatsbeitrag');
    expect(all.map((e) => new Date(e.start).getMonth() + 1)).toEqual([1, 3, 5, 7, 8, 10, 12, 1, 3, 5, 7, 8]); // ungültige Tage zählen nicht (RFC 5545)
  });

  it('sortiert chronologisch', () => {
    const t = events.map((e) => Date.parse(e.start));
    expect([...t].sort((a, b) => a - b)).toEqual(t);
  });
});

describe('Zeitzonen', () => {
  it('Europe/Berlin Winter/Sommer', () => {
    expect(new Date(zonedToUtc(2026, 1, 15, 10, 0, 0, 'Europe/Berlin')).toISOString()).toBe('2026-01-15T09:00:00.000Z');
    expect(new Date(zonedToUtc(2026, 7, 15, 10, 0, 0, 'Europe/Berlin')).toISOString()).toBe('2026-07-15T08:00:00.000Z');
    expect(new Date(zonedToUtc(2026, 7, 15, 10, 0, 0, 'America/New_York')).toISOString()).toBe('2026-07-15T14:00:00.000Z');
  });
  it('unbekannte Zone → lokale Zeit', () => {
    expect(zonedToUtc(2026, 1, 15, 10, 0, 0, 'Quatsch/Zone')).toBe(new Date(2026, 0, 15, 10).getTime());
  });
  it('webcal-URL', () => {
    expect(normalizeIcsUrl(' webcal://p01.example.com/x.ics')).toBe('https://p01.example.com/x.ics');
  });
});
