import { describe, expect, it } from 'vitest';
import { mapGoogleEvent } from '../web/src/lib/google';

describe('Google-Kalender-Zuordnung', () => {
  it('Termin mit Uhrzeit', () => {
    const e = mapGoogleEvent({ id: 'a', summary: 'Fußball', start: { dateTime: '2026-11-20T19:00:00+01:00' }, end: { dateTime: '2026-11-20T20:30:00+01:00' }, description: '<b>Bitte</b> anmelden', htmlLink: 'https://calendar.google.com/x' }, 'Privat')!;
    expect(e).toMatchObject({ id: 'g:a', title: 'Fußball', allDay: false, calendar: 'Privat', source: 'google' });
    expect(e.start).toBe('2026-11-20T18:00:00.000Z');
    expect(e.notes).toBe(' Bitte  anmelden');
  });
  it('ganztägig und abgesagt', () => {
    const e = mapGoogleEvent({ id: 'b', start: { date: '2026-12-24' }, end: { date: '2026-12-25' } }, 'P')!;
    expect(e.allDay).toBe(true);
    expect(e.title).toBe('(ohne Titel)');
    expect(new Date(e.start).getDate()).toBe(24);
    expect(mapGoogleEvent({ id: 'c', status: 'cancelled', start: { date: '2026-12-24' } }, 'P')).toBeNull();
  });
});
