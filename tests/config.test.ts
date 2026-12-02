import { describe, expect, it } from 'vitest';
import Ajv2020 from 'ajv/dist/2020';
import schema from '../shared/config.schema.json';
import example from '../shared/examples/config.example.json';
import {
  defaultConfig,
  parseConfigText,
  toScriptableConfig,
  validateConfig,
  configToText,
} from '../shared/src/config';

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validate = ajv.compile(schema);

describe('Konfiguration', () => {
  it('Standardkonfiguration entspricht dem JSON-Schema', () => {
    const ok = validate(defaultConfig());
    expect(validate.errors).toBeNull();
    expect(ok).toBe(true);
  });

  it('Beispieldatei entspricht dem Schema und bleibt bei Validierung gleich', () => {
    expect(validate(example)).toBe(true);
    const { config, warnings } = validateConfig(example);
    expect(warnings).toEqual([]);
    expect(config).toEqual(example);
  });

  it('ergänzt fehlende Felder mit Standardwerten', () => {
    const { config } = validateConfig({ version: 1, keywords: ['Test'] });
    expect(config.keywords).toEqual(['Test']);
    expect(config.general.daysAhead).toBe(14);
    expect(validate(config)).toBe(true);
  });

  it('korrigiert ungültige Werte mit Warnung', () => {
    const { config, warnings } = validateConfig({
      version: 1,
      general: { refreshMinutes: 1, daysAhead: 'abc', theme: 'lila' },
      stocks: { newsPerStock: 9 },
      reminders: { offsetsMinutes: [180, '1440', -5, 2880, 180], dailyTime: '25:00' },
      watchlist: ['aapl', { symbol: 'AAPL' }, { name: 'ohne' }, { symbol: 'x', thresholdPercent: '2,5' }],
      rules: [{ name: 'Leer', contains: [] }, { name: 'Tennis', contains: ['Tennis'], atTime: '9 Uhr' }],
    });
    expect(config.general.refreshMinutes).toBe(5);
    expect(config.general.daysAhead).toBe(14);
    expect(config.general.theme).toBe('auto');
    expect(config.stocks.newsPerStock).toBe(5);
    expect(config.reminders.offsetsMinutes).toEqual([2880, 1440, 180]);
    expect(config.reminders.dailyTime).toBe('08:00');
    expect(config.watchlist.map((w) => w.symbol)).toEqual(['AAPL', 'X']);
    expect(config.watchlist[1].thresholdPercent).toBe(2.5);
    expect(config.rules).toHaveLength(1);
    expect(config.rules[0].id).toBe('tennis');
    expect(config.rules[0].atTime).toBeUndefined();
    expect(warnings.length).toBeGreaterThan(4);
    expect(validate(config)).toBe(true);
  });

  it('migriert Version 0', () => {
    const { config, warnings } = validateConfig({ theme: 'dunkel', symbols: ['TSLA'] });
    expect(config.version).toBe(2);
    expect(config.general.theme).toBe('dunkel');
    expect(config.watchlist[0].symbol).toBe('TSLA');
    expect(warnings[0]).toMatch(/Version 0/);
  });

  it('migriert Version 1 (Demo-Datenquelle entfällt)', () => {
    const { config, warnings } = validateConfig({ version: 1, stocks: { provider: 'mock', newsPerStock: 3 } });
    expect(config.stocks.provider).toBe('finnhub');
    expect(config.stocks.chartProvider).toBe('twelvedata');
    expect(warnings).toContain('Konfiguration von Version 1 auf 2 aktualisiert');
  });

  it('Ausgangskonfiguration enthält keine Beispieldaten', () => {
    const d = defaultConfig();
    expect(d.watchlist).toEqual([]);
    expect(d.rules).toEqual([]);
  });

  it('macht doppelte Regel-IDs eindeutig', () => {
    const { config } = validateConfig({ version: 1, rules: [{ id: 'a', contains: ['x'] }, { id: 'a', contains: ['y'] }] });
    expect(config.rules.map((r) => r.id)).toEqual(['a', 'a-2']);
  });

  it('Scriptable-Export enthält keine fremden Felder und ist schema-gültig', () => {
    const c = defaultConfig() as unknown as Record<string, unknown>;
    c.apiKey = 'GEHEIM';
    c.holdings = [{ isin: 'US0378331005' }];
    const out = toScriptableConfig(validateConfig(c).config);
    const text = configToText(out);
    expect(text).not.toContain('GEHEIM');
    expect(text).not.toContain('holdings');
    expect(validate(out)).toBe(true);
    const withTasks = toScriptableConfig(defaultConfig(), { includeTasks: [{ id: '1', title: 'Steuer', deadline: '2026-12-01T10:00:00.000Z' }] });
    expect(validate(withTasks)).toBe(true);
    expect(parseConfigText(configToText(withTasks)).config.tasks).toHaveLength(1);
  });

  it('parseConfigText meldet verständliche Fehler', () => {
    expect(() => parseConfigText('kein json')).toThrow(/kein gültiges JSON/);
    expect(() => parseConfigText('{"format":"cockpit-termine","events":[]}')).toThrow(/Termin-Export/);
    expect(parseConfigText('﻿{"format":"cockpit-config","config":{"version":1,"keywords":["A"]}}').config.keywords).toEqual(['A']);
  });
});

describe('Aktienliste aus Text', async () => {
  const { parseSymbolList } = await import('../shared/src/config');
  it('nummerierte Liste mit Name (Kürzel)', () => {
    const r = parseSymbolList('1. Nvidia (NVDA)\n2. Tesla (TSLA)\n10. Super Micro Computer (SMCI)\n15. UiPath (PATH) pushe diese aktien in die app');
    expect(r).toEqual([
      { symbol: 'NVDA', name: 'Nvidia' },
      { symbol: 'TSLA', name: 'Tesla' },
      { symbol: 'SMCI', name: 'Super Micro Computer' },
      { symbol: 'PATH', name: 'UiPath' },
    ]);
  });
  it('Kürzel allein, mit Komma, mit Doppelpunkt, doppelt', () => {
    expect(parseSymbolList('AAPL, msft; GOOG: Alphabet\nIntel - INTC\nAAPL\nSAP.DE')).toEqual([
      { symbol: 'AAPL', name: 'AAPL' },
      { symbol: 'MSFT', name: 'MSFT' },
      { symbol: 'GOOG', name: 'Alphabet' },
      { symbol: 'INTC', name: 'Intel' },
      { symbol: 'SAP.DE', name: 'SAP.DE' },
    ]);
  });
  it('ignoriert Fließtext', () => {
    expect(parseSymbolList('Hallo, bitte hinzufügen')).toEqual([]);
  });
});
