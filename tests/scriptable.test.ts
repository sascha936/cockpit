import { describe, expect, it, beforeAll, afterAll, vi } from 'vitest';
import { runScript, type MockEvent } from './scriptable-mock';
import { defaultConfig, toScriptableConfig, configToText } from '../shared/src/config';

const NOW = new Date('2026-11-19T12:00:00+01:00');
beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});
afterAll(() => vi.useRealTimers());

const ev = (id: string, title: string, start: string, hours = 1, extra: Partial<MockEvent> = {}): MockEvent => ({
  identifier: id,
  title,
  startDate: new Date(start),
  endDate: new Date(new Date(start).getTime() + hours * 3600000),
  calendar: 'Privat',
  ...extra,
});
const EVENTS = [
  ev('e1', 'Fußball Training', '2026-11-22T19:00:00+01:00'),
  ev('e2', 'Zahnarzt', '2026-11-19T16:00:00+01:00'),
  ev('e3', 'Elternabend', '2026-11-26T19:00:00+01:00', 2, { notes: 'Rückmeldung bis spätestens 24.11.' }),
  ev('e4', 'Vereinsfeier', '2026-11-28T19:00:00+01:00', 2, { calendar: 'Verein' }),
];
const configFile = (c = defaultConfig()) => new Map([['/docs/Cockpit/config.json', JSON.stringify(c)]]);

describe('setup.js', () => {
  it('Erstbenutzung speichert Beispielwerte', async () => {
    const r = await runScript('setup', { alertAnswers: [0, -1] }); // Willkommen OK, Menü → Fertig
    expect(r.alerts[0].title).toMatch(/Willkommen/);
    expect(JSON.parse(r.files.get('/docs/Cockpit/config.json')!).version).toBe(1);
  });
  it('übernimmt Konfiguration aus der Zwischenablage', async () => {
    const c = defaultConfig();
    c.watchlist = [{ symbol: 'TSLA', name: 'Tesla', important: true }];
    c.stocks.provider = 'finnhub';
    const text = configToText(toScriptableConfig(c));
    // Menü: 0 = importieren → OK → "API-Key fehlt": 0 = eintragen → Key-Dialog: 0 speichern → OK → Menü: Fertig
    const r = await runScript('setup', { files: configFile(), pasteboard: text, alertAnswers: [0, 0, 0, 0, 0, -1], alertText: ['MEIN-KEY'] });
    const saved = JSON.parse(r.files.get('/docs/Cockpit/config.json')!);
    expect(saved.watchlist[0].symbol).toBe('TSLA');
    expect(r.keychain.get('cockpit.aktien.apikey')).toBe('MEIN-KEY');
    // Key nie in Dateien
    for (const v of r.files.values()) expect(v).not.toContain('MEIN-KEY');
  });
  it('ungültige Zwischenablage → verständlicher Fehler', async () => {
    const r = await runScript('setup', { files: configFile(), pasteboard: 'Hallo', alertAnswers: [0, 0, -1] });
    expect(r.alerts[1].title).toBe('Nicht übernommen');
    expect(r.alerts[1].message).toMatch(/kein gültiges JSON/);
  });
});

describe('termine-widget.js', () => {
  it('mittleres Widget mit Warnung und Terminen', async () => {
    const r = await runScript('termine-widget', { files: configFile(), events: EVENTS, config: { runsInWidget: true, runsInApp: false, widgetFamily: 'medium' } });
    const t = r.widget!.allTexts();
    expect(t[0]).toBe('Nächste Termine');
    expect(t.some((x) => x.startsWith('⚠️') && x.includes('offen'))).toBe(true);
    expect(t.some((x) => x.includes('Zahnarzt'))).toBe(true);
    expect(t).not.toContain('Demo');
  });
  it('Kalenderauswahl filtert', async () => {
    const c = defaultConfig();
    c.calendars.include = ['Verein'];
    const r = await runScript('termine-widget', { files: configFile(c), events: EVENTS, config: { runsInWidget: true, widgetFamily: 'large' } });
    const t = r.widget!.allTexts().join('|');
    expect(t).toContain('Vereinsfeier');
    expect(t).not.toContain('Zahnarzt');
  });
  it.each(['small', 'large', 'accessoryRectangular', 'accessoryInline', 'accessoryCircular'])('Größe %s', async (fam) => {
    const r = await runScript('termine-widget', { files: configFile(), events: EVENTS, config: { runsInWidget: true, widgetFamily: fam } });
    expect(r.widget!.allTexts().length).toBeGreaterThan(0);
  });
  it('ohne Kalenderzugriff: Demo-Daten', async () => {
    const r = await runScript('termine-widget', { calendarDenied: true, config: { runsInWidget: true, widgetFamily: 'large' } });
    expect(r.widget!.allTexts()).toContain('Demo');
  });
  it('App: Tabelle', async () => {
    const r = await runScript('termine-widget', { files: configFile(), events: EVENTS });
    expect(r.tables[0].rows.length).toBeGreaterThan(4);
  });
});

describe('aufgaben.js', () => {
  it('plant Erinnerungen 2 Tage/1 Tag/3 Std. vor Frist und ersetzt alte', async () => {
    const r = await runScript('aufgaben', {
      files: configFile(),
      events: EVENTS,
      config: { runsInApp: false, runsFromShortcut: true },
      pending: [{ identifier: 'alt', threadIdentifier: 'cockpit-aufgaben' }, { identifier: 'fremd', threadIdentifier: 'andere' }],
    });
    expect(r.removed).toEqual(['alt']);
    const ours = r.notifications.filter((n) => n.threadIdentifier === 'cockpit-aufgaben');
    // Fußball 22.11. 19:00 → Frist 20.11. 19:00 → Erinnerungen 19.11. 19:00 (1 Tag) und 20.11. 16:00 (3 Std.); 2 Tage vorher ist vorbei
    const fb = ours.filter((n) => n.title!.includes('Fußball'));
    expect(fb.map((n) => n.triggerDate!.toISOString())).toEqual([
      new Date('2026-11-19T19:00:00+01:00').toISOString(),
      new Date('2026-11-20T16:00:00+01:00').toISOString(),
    ]);
    // Elternabend: Frist 24.11. 23:59 → drei Erinnerungen
    expect(ours.filter((n) => n.title!.includes('Elternabend')).length).toBe(3);
    expect(ours.every((n) => n.triggerDate! > NOW)).toBe(true);
    expect(r.notifications.some((n) => n.identifier === 'fremd')).toBe(true);
    expect(String(r.shortcutOutput)).toMatch(/Erinnerungen geplant/);
    // Zusammenfassung (Fußball ist "bald")
    expect(r.notifications.some((n) => n.identifier === 'cockpit-zusammenfassung')).toBe(true);
  });
  it('Abhaken in der App speichert Status und entfernt Erinnerungen', async () => {
    const files = configFile();
    const r = await runScript('aufgaben', { files, events: EVENTS });
    const table = r.tables[0];
    const row = table.rows.find((x) => x.cells.some((c) => c.title === 'Beim Fußball anmelden'))!;
    row.onSelect!();
    const status = JSON.parse(files.get('/docs/Cockpit/status.json')!);
    expect(status.doneIds[0]).toMatch(/e1@.*\|fussball/);
    const r2 = await runScript('aufgaben', { files, events: EVENTS, config: { runsInApp: false, runsFromShortcut: true } });
    expect(r2.notifications.some((n) => n.title!.includes('Fußball'))).toBe(false);
  });
  it('manuelle Aufgaben aus dem Export werden erinnert', async () => {
    const c = defaultConfig();
    c.tasks = [{ id: 't1', title: 'Kündigung abschicken', deadline: '2026-11-25T12:00:00+01:00' }];
    const r = await runScript('aufgaben', { files: configFile(c), events: [], config: { runsInApp: false, runsFromShortcut: true } });
    expect(r.notifications.filter((n) => n.title!.includes('Kündigung'))).toHaveLength(3);
  });
  it('Demo-Daten planen keine Erinnerungen', async () => {
    const r = await runScript('aufgaben', { calendarDenied: true, config: { runsInApp: false, runsFromShortcut: true } });
    expect(r.notifications.filter((n) => n.threadIdentifier === 'cockpit-aufgaben')).toHaveLength(0);
  });
  it.each(['small', 'medium', 'large', 'accessoryRectangular', 'accessoryInline', 'accessoryCircular'])('Widget %s', async (fam) => {
    const r = await runScript('aufgaben', { files: configFile(), events: EVENTS, config: { runsInWidget: true, runsInApp: false, widgetFamily: fam } });
    expect(r.widget!.allTexts().join(' ')).toMatch(/dringend|offen|Fußball/);
  });
});

describe('aktien-widget.js und aktien.js', () => {
  it('Widget mit Demo-Daten, Hinweis und Disclaimer', async () => {
    const r = await runScript('aktien-widget', { files: configFile(), config: { runsInWidget: true, widgetFamily: 'large' } });
    const t = r.widget!.allTexts();
    expect(t.some((x) => x.startsWith('Demo'))).toBe(true);
    expect(t.some((x) => x.startsWith('AAPL'))).toBe(true);
    expect(t.some((x) => x.includes('[Demo]'))).toBe(true);
    expect(t[t.length - 1]).toMatch(/Keine Anlageberatung/);
    expect(r.widget!.url).toBe('scriptable:///run/aktien');
    expect(r.httpCalls).toHaveLength(0);
  });
  it('mit Key: echte API, nur Ticker in den Anfragen', async () => {
    const c = defaultConfig();
    c.stocks.provider = 'finnhub';
    const keychain = new Map([['cockpit.aktien.apikey', 'K123']]);
    const r = await runScript('aktien-widget', {
      files: configFile(c),
      keychain,
      config: { runsInWidget: true, widgetFamily: 'medium' },
      http: (url) =>
        url.includes('/quote')
          ? { status: 200, json: { c: 100, d: -5, dp: -4.76, pc: 105, t: 1 } }
          : { status: 200, json: [{ id: 1, headline: 'Echte News', source: 'Q', url: 'https://n', datetime: 1763500000 }] },
    });
    expect(r.httpCalls.every((u) => u.startsWith('https://finnhub.io/api/v1/'))).toBe(true);
    expect(r.httpCalls.some((u) => u.includes('symbol=AAPL'))).toBe(true);
    const t = r.widget!.allTexts();
    expect(t).toContain('-4,76 %');
    expect(t).toContain('Echte News');
    expect(r.files.get('/docs/Cockpit/aktien-cache.json')).toContain('"provider": "finnhub"');
  });
  it('offline: gespeicherte Werte + Hinweis', async () => {
    const c = defaultConfig();
    c.stocks.provider = 'finnhub';
    c.general.refreshMinutes = 5;
    const files = configFile(c);
    const keychain = new Map([['cockpit.aktien.apikey', 'K']]);
    await runScript('aktien-widget', { files, keychain, config: { runsInWidget: true, widgetFamily: 'medium' }, http: () => ({ status: 200, json: { c: 50, d: 1, dp: 2, pc: 49 } }) });
    vi.setSystemTime(new Date(NOW.getTime() + 3600000));
    const r = await runScript('aktien-widget', { files, keychain, config: { runsInWidget: true, widgetFamily: 'medium' } });
    vi.setSystemTime(NOW);
    const t = r.widget!.allTexts();
    expect(t.some((x) => x.includes('gespeichert'))).toBe(true);
    expect(t.some((x) => x.includes('Keine Verbindung'))).toBe(true);
    expect(t).toContain('+2,00 %');
  });
  it.each(['small', 'accessoryRectangular', 'accessoryInline', 'accessoryCircular'])('Widget %s', async (fam) => {
    const r = await runScript('aktien-widget', { files: configFile(), config: { runsInWidget: true, widgetFamily: fam } });
    expect(r.widget!.allTexts().length).toBeGreaterThan(0);
  });
  it('Liste: Tippen auf Schlagzeile öffnet Artikel', async () => {
    const r = await runScript('aktien', { files: configFile() });
    const rows = r.tables[0].rows;
    const news = rows.find((x) => x.cells[0]?.title?.startsWith('[Demo]'))!;
    news.onSelect!();
    expect(r.opened).toEqual(['https://example.com/']);
    expect(rows[0].cells[0].subtitle).toMatch(/Keine Anlageberatung/);
  });
});

describe('export-termine.js', () => {
  it('kopiert Termine als JSON in die Zwischenablage', async () => {
    const r = await runScript('export-termine', { files: configFile(), events: EVENTS, alertAnswers: [1, 0], alertText: ['8'] });
    const data = JSON.parse(r.pasteboard!);
    expect(data.format).toBe('cockpit-termine');
    expect(data.events.map((e: { title: string }) => e.title)).toEqual(['Zahnarzt', 'Fußball Training', 'Elternabend']);
    expect(data.events.every((e: { notes?: string }) => e.notes === undefined)).toBe(true);
    expect(r.alerts[1].title).toMatch(/Kopiert/);
  });
  it('Abbrechen kopiert nichts', async () => {
    const r = await runScript('export-termine', { files: configFile(), events: EVENTS, alertAnswers: [-1] });
    expect(r.pasteboard).toBeUndefined();
  });
});
