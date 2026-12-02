import { describe, expect, it } from 'vitest';
import { validateConfig } from '../shared/src/config';
import { loadCandles, loadMarket, loadStats, seriesChange } from '../shared/src/market';
import { testConfig } from './helpers';
import {
  checkThresholds, createAlphaVantageProvider, createFinnhubProvider, createProvider, createTwelveDataProvider, trimCandles,
  friendlyError, guessCurrency, guessTvSymbol, ProviderError, topNews, type Candle, type HttpGet, type Quote, type StockProvider,
} from '../shared/src/stocks';

const now = new Date('2026-11-19T15:00:00Z');

function fakeHttp(routes: Record<string, { status?: number; json: unknown } | (() => never)>): HttpGet & { calls: string[] } {
  const calls: string[] = [];
  const f = (async (url: string) => {
    calls.push(url);
    for (const [k, v] of Object.entries(routes)) {
      if (url.includes(k)) {
        if (typeof v === 'function') v();
        const r = v as { status?: number; json: unknown };
        return { status: r.status ?? 200, json: r.json };
      }
    }
    return { status: 404, json: {} };
  }) as HttpGet & { calls: string[] };
  f.calls = calls;
  return f;
}

/** Test-Doppel einer Datenquelle (nur in Tests) */
function stubProvider(opts: { fail?: ProviderError; name?: 'finnhub' | 'twelvedata' } = {}): StockProvider & { calls: number } {
  const p = {
    name: opts.name ?? 'finnhub',
    label: 'Stub',
    calls: 0,
    async quote(symbol: string): Promise<Quote> {
      p.calls++;
      if (opts.fail) throw opts.fail;
      const base = symbol.charCodeAt(0) + 100;
      return { symbol, price: base * 1.01, change: base * 0.01, changePercent: 1, prevClose: base, time: now.getTime(), currency: 'USD' };
    },
    async news(symbol: string) {
      p.calls++;
      if (opts.fail) throw opts.fail;
      return [0, 1, 2, 3, 4].map((i) => ({ id: `${symbol}${i}`, symbol, headline: `${symbol} Meldung ${i}`, source: 'Q', url: 'https://n', datetime: now.getTime() - i * 3600000 }));
    },
    async search() {
      return [];
    },
    async candles(): Promise<Candle[]> {
      p.calls++;
      if (opts.fail) throw opts.fail;
      return [{ t: 1, c: 10 }, { t: 2, c: 11 }];
    },
    async stats() {
      p.calls++;
      return { beta: 1.1 };
    },
  };
  return p;
}

describe('Datenquelle wählen', () => {
  it('ohne Key gibt es keine Datenquelle', () => {
    expect(createProvider('finnhub', '', fakeHttp({}))).toBeNull();
    expect(createProvider('finnhub', 'k', fakeHttp({}))!.name).toBe('finnhub');
    expect(createProvider('twelvedata', 'k', fakeHttp({}))!.name).toBe('twelvedata');
    expect(createProvider('alphavantage', 'k', fakeHttp({}))!.name).toBe('alphavantage');
  });
});

describe('Finnhub', () => {
  it('Kurs, News, Suche', async () => {
    const http = fakeHttp({
      '/quote': { json: { c: 190.5, d: 2.5, dp: 1.33, h: 191, l: 187, o: 188, pc: 188, t: 1763560800 } },
      '/company-news': {
        json: [
          { id: 1, headline: 'Alt', source: 'X', url: 'https://a', datetime: 1763400000 },
          { id: 2, headline: 'Neu', source: 'Y', url: 'https://b', datetime: 1763500000 },
          { id: 3, headline: '', url: 'https://c', datetime: 1 },
        ],
      },
      '/search': { json: { count: 1, result: [{ symbol: 'AAPL', description: 'APPLE INC', type: 'Common Stock' }] } },
    });
    const p = createFinnhubProvider('KEY', http);
    const q = await p.quote('AAPL');
    expect(q).toMatchObject({ price: 190.5, changePercent: 1.33, prevClose: 188, time: 1763560800000 });
    const n = await p.news('AAPL', new Date('2026-11-16'), new Date('2026-11-19'));
    expect(n.map((x) => x.headline)).toEqual(['Neu', 'Alt']);
    expect(http.calls[1]).toContain('from=2026-11-16&to=2026-11-19');
    expect(http.calls[0]).toContain('token=KEY');
    expect((await p.search('US0378331005'))[0].symbol).toBe('AAPL');
  });
  it('Fehlerarten', async () => {
    await expect(createFinnhubProvider('K', fakeHttp({ '/quote': { status: 429, json: {} } })).quote('A')).rejects.toMatchObject({ kind: 'ratelimit' });
    await expect(createFinnhubProvider('K', fakeHttp({ '/quote': { status: 401, json: { error: 'Invalid API key' } } })).quote('A')).rejects.toMatchObject({ kind: 'auth' });
    await expect(createFinnhubProvider('K', fakeHttp({ '/quote': { json: { c: 0, pc: 0 } } })).quote('A')).rejects.toMatchObject({ kind: 'nodata' });
    await expect(createFinnhubProvider('K', fakeHttp({ '/quote': () => { throw new Error('offline'); } })).quote('A')).rejects.toMatchObject({ kind: 'network' });
    await expect(createFinnhubProvider('K', fakeHttp({ '/quote': { json: { error: "You don't have access to this resource." } } })).quote('SAP.DE')).rejects.toMatchObject({ kind: 'auth' });
  });
});

describe('Alpha Vantage', () => {
  it('Kurs und Limit-Hinweis', async () => {
    const p = createAlphaVantageProvider('K', fakeHttp({
      GLOBAL_QUOTE: { json: { 'Global Quote': { '05. price': '100.5', '08. previous close': '100', '09. change': '0.5', '10. change percent': '0.5%', '07. latest trading day': '2026-11-18' } } },
      NEWS_SENTIMENT: { json: { Information: 'We have detected your API key ... rate limit is 25 requests per day.' } },
    }));
    expect((await p.quote('IBM')).changePercent).toBe(0.5);
    await expect(p.news('IBM', now, now)).rejects.toMatchObject({ kind: 'ratelimit' });
  });
});

describe('Schwellen & News-Auswahl', () => {
  const cfg = testConfig(); // AAPL wichtig (2 %), NVDA wichtig (4 %), MSFT nicht wichtig
  const q = (cp: number): Quote => ({ symbol: '', price: 1, change: 0, changePercent: cp, prevClose: 1, time: 0 });
  it('meldet nur wichtige Aktien über ihrer Schwelle', () => {
    const a = checkThresholds(cfg.watchlist, { AAPL: q(-2.5), NVDA: q(3.9), MSFT: q(10) }, cfg);
    expect(a.map((x) => x.symbol)).toEqual(['AAPL']);
    expect(a[0].direction).toBe('runter');
    expect(checkThresholds(cfg.watchlist, { AAPL: q(-2.5), NVDA: q(4), MSFT: q(10) }, cfg, true).map((x) => x.symbol)).toEqual(['MSFT', 'NVDA', 'AAPL']);
  });
  it('Standardschwelle greift ohne eigene', () => {
    const c2 = validateConfig({ ...cfg, watchlist: [{ symbol: 'X', important: true }], stocks: { ...cfg.stocks, defaultThresholdPercent: 1 } }).config;
    expect(checkThresholds(c2.watchlist, { X: q(1) }, c2)).toHaveLength(1);
  });
  it('topNews entfernt Duplikate und begrenzt', () => {
    const n = (h: string, t: number) => ({ id: h + t, symbol: 'A', headline: h, source: '', url: '', datetime: t });
    expect(topNews([n('A', 1), n('B', 3), n('a ', 2), n('C', 4)], 2).map((x) => x.headline)).toEqual(['C', 'B']);
  });
  it('TradingView-Symbol und Währung raten', () => {
    expect(guessTvSymbol({ symbol: 'SAP.DE' })).toBe('XETR:SAP');
    expect(guessTvSymbol({ symbol: 'AAPL', tvSymbol: 'NASDAQ:AAPL' })).toBe('NASDAQ:AAPL');
    expect(guessTvSymbol({ symbol: 'TSLA' })).toBe('TSLA');
    expect(guessCurrency({ symbol: 'SAP.DE' })).toBe('EUR');
    expect(guessCurrency({ symbol: 'AAPL' })).toBe('USD');
  });
  it('freundliche Fehlertexte', () => {
    expect(friendlyError(new ProviderError('ratelimit', ''))).toBe('Abruflimit erreicht. Gespeicherte Werte werden angezeigt.');
    expect(friendlyError(new Error('x'))).toMatch(/Erneut versuchen/);
  });
});

describe('Laden mit Zwischenspeicher', () => {
  const cfg = testConfig();
  it('nutzt frischen Cache ohne Abruf', async () => {
    const p = stubProvider();
    const first = await loadMarket(p, cfg, null, { now, withNews: true });
    expect(Object.keys(first.quotes)).toEqual(['AAPL', 'MSFT', 'NVDA', 'SAP']);
    expect(Object.keys(first.news)).toEqual(['AAPL', 'NVDA']);
    expect(first.news.AAPL).toHaveLength(3);
    const calls = p.calls;
    const res = await loadMarket(p, cfg, first.cache, { now: new Date(now.getTime() + 60000), withNews: true });
    expect(p.calls).toBe(calls);
    expect(res.quotes.AAPL).toEqual(first.quotes.AAPL);
  });
  it('bei Rate-Limit: alte Werte + Hinweis, keine weiteren Abrufe', async () => {
    const old = await loadMarket(stubProvider(), cfg, null, { now });
    const http = fakeHttp({ '/quote': { status: 429, json: {} } });
    const later = new Date(now.getTime() + 3 * 3600000);
    const res = await loadMarket(createFinnhubProvider('K', http), cfg, old.cache, { now: later });
    expect(http.calls).toHaveLength(1);
    expect(res.stale.sort()).toEqual(['AAPL', 'MSFT', 'NVDA', 'SAP']);
    expect(res.messages[0]).toMatch(/Abruflimit/);
    expect(res.quotes.MSFT).toEqual(old.quotes.MSFT);
  });
  it('unbekanntes Kürzel: Hinweis, Rest lädt weiter', async () => {
    const http = fakeHttp({ 'symbol=MSFT': { json: { c: 0, pc: 0 } }, '/quote': { json: { c: 10, d: 1, dp: 10, pc: 9 } } });
    const res = await loadMarket(createFinnhubProvider('K', http), cfg, null, { now });
    expect(Object.keys(res.quotes).sort()).toEqual(['AAPL', 'NVDA', 'SAP']);
    expect(res.messages[0]).toMatch(/^MSFT:/);
  });
  it('anderer Provider verwirft Cache; entfernte Kürzel verschwinden', async () => {
    const r1 = await loadMarket(stubProvider(), cfg, null, { now });
    const cfg2 = validateConfig({ ...cfg, watchlist: [{ symbol: 'AAPL', name: 'Apple', important: false }] }).config;
    const r2 = await loadMarket(stubProvider(), cfg2, r1.cache, { now });
    expect(Object.keys(r2.cache.quotes)).toEqual(['AAPL']);
    const r3 = await loadMarket(stubProvider({ name: 'twelvedata' }), cfg2, r2.cache, { now });
    expect(r3.cache.provider).toBe('twelvedata');
  });
});

describe('Kursverlauf', () => {
  it('Twelve Data: Zeitreihe mit Börsen-Zeitzone, 1T nur letzter Handelstag', async () => {
    const http = fakeHttp({
      time_series: {
        json: {
          meta: { exchange_timezone: 'America/New_York' },
          status: 'ok',
          values: [
            { datetime: '2026-11-18 15:55:00', close: '191.0' },
            { datetime: '2026-11-18 09:30:00', close: '188.0' },
            { datetime: '2026-11-17 15:55:00', close: '187.0' },
          ],
        },
      },
    });
    const c = await createTwelveDataProvider('K', http).candles('AAPL', '1T', now);
    expect(c.map((x) => x.c)).toEqual([188, 191]);
    expect(new Date(c[0].t).toISOString()).toBe('2026-11-18T14:30:00.000Z');
    expect(http.calls[0]).toContain('interval=5min');
  });
  it('Twelve Data: Fehlercodes', async () => {
    const p = (code: number) => createTwelveDataProvider('K', fakeHttp({ time_series: { json: { status: 'error', code, message: 'x' } } }));
    await expect(p(429).candles('A', '1M', now)).rejects.toMatchObject({ kind: 'ratelimit' });
    await expect(p(401).candles('A', '1M', now)).rejects.toMatchObject({ kind: 'auth' });
    await expect(p(404).candles('A', '1M', now)).rejects.toMatchObject({ kind: 'nodata' });
  });
  it('Twelve Data: Kurs und Kennzahlen', async () => {
    const http = fakeHttp({
      '/quote': { json: { close: '100.5', previous_close: '100', change: '0.5', percent_change: '0.5', open: '99', high: '101', low: '98', volume: '1200', exchange: 'NASDAQ', currency: 'USD', fifty_two_week: { low: '80', high: '120' } } },
    });
    const p = createTwelveDataProvider('K', http);
    expect(await p.quote('AAPL')).toMatchObject({ price: 100.5, changePercent: 0.5, currency: 'USD' });
    expect(await p.stats('AAPL')).toMatchObject({ week52High: 120, week52Low: 80, volume: 1200, exchange: 'NASDAQ' });
  });
  it('Finnhub: Kursverlauf im Gratis-Tarif → verständlicher Hinweis', async () => {
    const p = createFinnhubProvider('K', fakeHttp({ '/stock/candle': { status: 403, json: { error: "You don't have access to this resource." } } }));
    await expect(p.candles('AAPL', '1M', now)).rejects.toMatchObject({ kind: 'plan' });
    expect(friendlyError(new ProviderError('plan', ''))).toMatch(/kostenlosen Tarif/);
  });
  it('Finnhub: Kennzahlen', async () => {
    const p = createFinnhubProvider('K', fakeHttp({ '/stock/metric': { json: { metric: { '52WeekHigh': 200, '52WeekLow': 150, marketCapitalization: 2850000, peTTM: 31.2, beta: 1.2 } } } }));
    expect(await p.stats('AAPL')).toMatchObject({ week52High: 200, marketCapMio: 2850000, pe: 31.2, beta: 1.2 });
  });
  it('trimCandles filtert Zeitraum und sortiert', () => {
    const day = 86400000;
    const c = [{ t: now.getTime() - 40 * day, c: 1 }, { t: now.getTime() - 2 * day, c: 3 }, { t: now.getTime() - 10 * day, c: 2 }];
    expect(trimCandles(c, '1M', now).map((x) => x.c)).toEqual([2, 3]);
    expect(trimCandles(c, 'Max', now).map((x) => x.c)).toEqual([1, 2, 3]);
  });
  it('loadCandles nutzt Cache und fällt bei Fehler auf gespeicherte Werte zurück', async () => {
    const ok = stubProvider();
    const r1 = await loadCandles(ok, 'AAPL', '1M', null, { now });
    expect(r1.value).toHaveLength(2);
    const calls = ok.calls;
    await loadCandles(ok, 'AAPL', '1M', r1.cache, { now });
    expect(ok.calls).toBe(calls);
    const bad = stubProvider({ fail: new ProviderError('network', '') });
    const r2 = await loadCandles(bad, 'AAPL', '1M', r1.cache, { now: new Date(now.getTime() + 2 * 86400000) });
    expect(r2.value).toHaveLength(2);
    expect(r2.stale).toBe(true);
    expect(r2.message).toMatch(/Keine Verbindung/);
    const r3 = await loadCandles(bad, 'MSFT', '1J', null, { now });
    expect(r3.value).toBeNull();
    expect((await loadStats(ok, 'AAPL', null, { now })).value).toEqual({ beta: 1.1 });
  });
  it('seriesChange', () => {
    expect(seriesChange([{ t: 1, c: 100 }, { t: 2, c: 110 }])).toEqual({ abs: 10, pct: 10 });
    expect(seriesChange([{ t: 1, c: 100 }], 80)!.pct).toBeCloseTo(25);
    expect(seriesChange([])).toBeNull();
  });
});
