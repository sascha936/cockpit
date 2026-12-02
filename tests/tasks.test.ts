import { describe, expect, it } from 'vitest';
import { defaultConfig, validateConfig } from '../shared/src/config';
import { testConfig } from './helpers';
import type { CalEvent } from '../shared/src/events';
import {
  buildActionItems,
  containsTerm,
  extractDeadline,
  findKeywords,
  planReminders,
  reminderTimes,
  ruleDeadline,
  urgencyOf,
  urgentItems,
  formatOffset,
} from '../shared/src/tasks';

const ev = (title: string, start: string, extra: Partial<CalEvent> = {}): CalEvent => ({
  id: title.replace(/\s/g, '-'),
  title,
  start: new Date(start).toISOString(),
  allDay: false,
  source: 'scriptable',
  ...extra,
});

describe('Schlüsselwort-Erkennung', () => {
  const kws = defaultConfig().keywords;
  it('findet Begriffe unabhängig von Groß-/Kleinschreibung', () => {
    expect(findKeywords('Bitte ANMELDUNG bis Freitag', kws)).toEqual(['Anmeldung']);
    expect(findKeywords('rsvp please', kws)).toEqual(['RSVP']);
    expect(findKeywords('Rückmeldung bis spätestens 3.5.', kws)).toEqual(['Rückmeldung', 'bis spätestens']);
  });
  it('ß/ss und Umlaute werden gleich behandelt', () => {
    expect(containsTerm('FUSSBALL Training', 'Fußball')).toBe(true);
    expect(containsTerm('Fussball', 'Fußball')).toBe(true);
    expect(containsTerm('Rueckmeldung', 'Rückmeldung')).toBe(true);
  });
  it('greift nur am Wortanfang', () => {
    expect(containsTerm('abmelden', 'anmelden')).toBe(false);
    expect(containsTerm('Bitte anmelden', 'anmelden')).toBe(true);
    expect(containsTerm('Absage', 'Zusage')).toBe(false);
    expect(containsTerm('Fristverlängerung', 'Frist')).toBe(true);
    expect(containsTerm('(Frist)', 'Frist')).toBe(true);
  });
  it('leere Begriffe werden ignoriert', () => {
    expect(findKeywords('irgendwas', ['', '  '])).toEqual([]);
  });
});

describe('Fristen aus Text', () => {
  const ref = new Date('2026-05-20T18:00:00+02:00');
  it('liest deutsches Datum ohne Jahr (23:59)', () => {
    const d = extractDeadline('Rückmeldung bis spätestens 12.05.', ref)!;
    expect([d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()]).toEqual([2026, 5, 12, 23, 59]);
  });
  it('liest Datum mit Jahr und Uhrzeit', () => {
    const d = extractDeadline('Frist: 12.05.2026 18:30', ref)!;
    expect([d.getDate(), d.getHours(), d.getMinutes()]).toEqual([12, 18, 30]);
    const d2 = extractDeadline('Anmeldeschluss 3.5.26 um 20 Uhr', ref)!;
    expect([d2.getFullYear(), d2.getMonth() + 1, d2.getDate(), d2.getHours()]).toEqual([2026, 5, 3, 20]);
  });
  it('liest ISO-Datum', () => {
    const d = extractDeadline('deadline 2026-05-10T09:15', ref)!;
    expect([d.getDate(), d.getHours(), d.getMinutes()]).toEqual([10, 9, 15]);
  });
  it('Jahreswechsel: Frist im Dezember für Termin im Januar', () => {
    const d = extractDeadline('bis 28.12.', new Date('2027-01-05T10:00:00+01:00'))!;
    expect(d.getFullYear()).toBe(2026);
  });
  it('ungültige oder fehlende Daten → null', () => {
    expect(extractDeadline('bis 32.13.', ref)).toBeNull();
    expect(extractDeadline('bis 31.02.', ref)).toBeNull();
    expect(extractDeadline('kein Datum hier', ref)).toBeNull();
    expect(extractDeadline('am 12.05. ist Party', ref)).toBeNull();
  });
});

describe('Regeln', () => {
  const rule = testConfig().rules[0];
  it('Frist 2 Tage vorher', () => {
    const d = ruleDeadline(rule, new Date('2026-11-25T19:00:00+01:00'));
    expect(d.toISOString()).toBe(new Date('2026-11-23T19:00:00+01:00').toISOString());
  });
  it('feste Uhrzeit und Stunden', () => {
    const d = ruleDeadline({ ...rule, daysBefore: 1, atTime: '20:00' }, new Date('2026-11-25T10:00:00+01:00'));
    expect(d.toISOString()).toBe(new Date('2026-11-24T20:00:00+01:00').toISOString());
    const d2 = ruleDeadline({ ...rule, daysBefore: 0, hoursBefore: 5 }, new Date('2026-11-25T10:00:00+01:00'));
    expect(d2.toISOString()).toBe(new Date('2026-11-25T05:00:00+01:00').toISOString());
  });
  it('Sommerzeitwechsel: gleiche Uhrzeit 2 Tage vorher', () => {
    const d = ruleDeadline(rule, new Date('2026-03-30T19:00:00+02:00'));
    expect(d.getHours()).toBe(19);
    expect(d.getDate()).toBe(28);
  });
});

describe('Aufgabenliste', () => {
  const now = new Date('2026-11-19T12:00:00+01:00');
  const cfg = testConfig();
  const events = [
    ev('Fußball Training', '2026-11-20T19:00:00+01:00'),
    ev('Elternabend', '2026-11-26T19:00:00+01:00', { notes: 'Rückmeldung bis spätestens 22.11.' }),
    ev('Team-Meeting', '2026-11-21T10:00:00+01:00', { notes: 'RSVP' }),
    ev('Zahnarzt', '2026-11-22T10:00:00+01:00'),
    ev('Vergangen Anmeldung', '2026-11-18T10:00:00+01:00'),
  ];
  const items = buildActionItems(events, cfg, {
    now,
    doneIds: [],
    manualTasks: [
      { id: 'm1', title: 'Steuererklärung', deadline: '2026-11-30T23:59:00+01:00', done: false, createdAt: '' },
      { id: 'm2', title: 'Ohne Frist', done: false, createdAt: '' },
      { id: 'm3', title: 'Erledigt', done: true, createdAt: '' },
    ],
  });

  it('erzeugt Regel-, Schlüsselwort- und manuelle Aufgaben', () => {
    expect(items.map((i) => i.kind)).toEqual(['regel', 'schluesselwort', 'schluesselwort', 'manuell', 'manuell', 'manuell']);
  });
  it('Regel-Frist ist überfällig (Training morgen, Frist gestern)', () => {
    expect(items[0].title).toBe('Beim Fußball anmelden');
    expect(urgencyOf(items[0].deadline, now)).toBe('ueberfaellig');
  });
  it('Schlüsselwort ohne Datum: 24 h vorher; mit Datum: Datum', () => {
    const meet = items.find((i) => i.eventTitle === 'Team-Meeting')!;
    expect(meet.deadline).toBe(new Date('2026-11-20T10:00:00+01:00').toISOString());
    const eltern = items.find((i) => i.eventTitle === 'Elternabend')!;
    expect(new Date(eltern.deadline!).getDate()).toBe(22);
  });
  it('sortiert nach Frist, Erledigtes ans Ende, ohne Frist danach', () => {
    expect(items[items.length - 1].title).toBe('Erledigt');
    expect(items[items.length - 2].title).toBe('Ohne Frist');
  });
  it('abgehakte IDs werden übernommen', () => {
    const again = buildActionItems(events, cfg, { now, doneIds: [items[0].id] });
    expect(again.find((i) => i.id === items[0].id)!.done).toBe(true);
    expect(again[again.length - 1].id).toBe(items[0].id);
  });
  it('Serien-Termine bekommen getrennte IDs', () => {
    const s = [ev('Fußball', '2026-11-24T19:00:00+01:00', { id: 'serie' }), ev('Fußball', '2026-11-26T19:00:00+01:00', { id: 'serie' })];
    const it2 = buildActionItems(s, cfg, { now });
    expect(new Set(it2.map((i) => i.id)).size).toBe(2);
  });
  it('deaktivierte Regel greift nicht', () => {
    const c2 = validateConfig({ ...cfg, rules: [{ ...cfg.rules[0], enabled: false }] }).config;
    const it2 = buildActionItems([ev('Fußball Training', '2026-11-24T19:00:00+01:00')], c2, { now });
    expect(it2).toHaveLength(0);
  });
  it('Regel mit Notizen-Suche', () => {
    const c2 = validateConfig({ ...cfg, rules: [{ id: 'r', name: 'Verein', contains: ['Verein'], matchIn: 'titel+notizen', action: 'Zusagen', daysBefore: 1 }] }).config;
    const e = ev('Treffen', '2026-11-24T19:00:00+01:00', { notes: 'Vereinsabend' });
    expect(buildActionItems([e], c2, { now })[0].title).toBe('Zusagen');
    const c3 = validateConfig({ ...c2, rules: [{ ...c2.rules[0], matchIn: 'titel' }] }).config;
    expect(buildActionItems([e], c3, { now })).toHaveLength(0);
  });
  it('urgentItems liefert nur rote offene Aufgaben', () => {
    const u = urgentItems(items, now);
    expect(u.every((i) => !i.done)).toBe(true);
    expect(u.map((i) => i.eventTitle ?? i.title)).toContain('Fußball Training');
    expect(u.map((i) => i.title)).not.toContain('Ohne Frist');
  });
});

describe('Dringlichkeit', () => {
  const now = new Date('2026-11-19T12:00:00+01:00');
  it('klassifiziert', () => {
    expect(urgencyOf(undefined, now)).toBe('ohne');
    expect(urgencyOf('2026-11-19T11:00:00+01:00', now)).toBe('ueberfaellig');
    expect(urgencyOf('2026-11-19T23:00:00+01:00', now)).toBe('heute');
    expect(urgencyOf('2026-11-21T23:00:00+01:00', now)).toBe('bald');
    expect(urgencyOf('2026-11-30T23:00:00+01:00', now)).toBe('spaeter');
  });
});

describe('Erinnerungen', () => {
  const now = new Date('2026-11-19T12:00:00+01:00');
  it('2 Tage / 1 Tag / 3 Stunden vor der Frist, nur zukünftige', () => {
    const dl = new Date('2026-11-21T10:00:00+01:00');
    const r = reminderTimes(dl, [2880, 1440, 180], now);
    expect(r.map((x) => x.offset)).toEqual([1440, 180]);
    expect(r[0].at.toISOString()).toBe(new Date('2026-11-20T10:00:00+01:00').toISOString());
  });
  it('kurz vor der Frist: sofortige Erinnerung', () => {
    const r = reminderTimes(new Date('2026-11-19T14:00:00+01:00'), [2880, 1440, 180], now);
    expect(r).toHaveLength(1);
    expect(r[0].offset).toBe(-1);
  });
  it('vergangene Frist: keine Erinnerung', () => {
    expect(reminderTimes(new Date('2026-11-19T10:00:00+01:00'), [180], now)).toEqual([]);
  });
  it('planReminders mit stabilen IDs', () => {
    const items = buildActionItems([ev('Fußball', '2026-11-25T19:00:00+01:00')], testConfig(), { now });
    const plan = planReminders(items, [2880, 1440, 180], now, (d) => d.toISOString());
    expect(plan.map((p) => p.id)).toEqual([`${items[0].id}#2880`, `${items[0].id}#1440`, `${items[0].id}#180`]);
    expect(plan[0].title).toContain('Beim Fußball anmelden');
    expect(planReminders(items.map((i) => ({ ...i, done: true })), [180], now, String)).toEqual([]);
  });
  it('formatOffset', () => {
    expect(formatOffset(2880)).toBe('2 Tage vorher');
    expect(formatOffset(1440)).toBe('1 Tag vorher');
    expect(formatOffset(180)).toBe('3 Stunden vorher');
    expect(formatOffset(45)).toBe('45 Minuten vorher');
  });
});
