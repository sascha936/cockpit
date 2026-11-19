import { describe, expect, it } from 'vitest';
import { defaultConfig, validateConfig } from '../shared/src/config';
import { loadMarket } from '../shared/src/market';
import {
  checkThresholds, createAlphaVantageProvider, createFinnhubProvider, createMockProvider, createProvider,
  friendlyError, guessCurrency, guessTvSymbol, ProviderError, topNews, type HttpGet, type Quote,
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

describe('Mock-Provider', () => {
  const p = createMockProvider({ now: () => now });
  it('liefert stabile, plausible Kurse', async () => {
    const a = await p.quote('AAPL');
    const b = await p.quote('AAPL');
    expect(a).toEqual(b);
    expect(a.price).toBeGreaterThan(0);
    expect(Math.abs(a.changePercent)).toBeLessThan(5);
    expect(a.price).toBeCloseTo(a.prevClose * (1 + a.changePercent / 100), 1);
  });
  it('liefert Demo-News und Suche (auch per ISIN)', async () => {
    const n = await p.news('NVDA', now, now);
    expect(n).toHaveLength(5);
    expect(n[0].headline).toMatch(/^\[Demo\]/);
    expect((await p.search('micro'))[0].symbol).toBe('MSFT');
    expect((await p.search('US0378331005'))[0].symbol).toBe('AAPL');
  });
  it('createProvider fällt ohne Key auf Demo zurück', () => {
    expect(createProvider('finnhub', '', fakeHttp({})).name).toBe('mock');
    expect(createProvider('finnhub', 'k', fakeHttp({})).name).toBe('finnhub');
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
  const cfg = defaultConfig(); // AAPL wichtig (2 %), NVDA wichtig (4 %), MSFT nicht wichtig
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
    expect(friendlyError(new ProviderError('ratelimit', ''))).toMatch(/Limit/);
    expect(friendlyError(new Error('x'))).toMatch(/gespeicherte/);
  });
});

describe('Laden mit Zwischenspeicher', () => {
  const cfg = defaultConfig();
  it('nutzt frischen Cache ohne Abruf', async () => {
    const first = await loadMarket(createMockProvider({ now: () => now }), cfg, null, { now, withNews: true });
    expect(Object.keys(first.quotes)).toEqual(['AAPL', 'MSFT', 'NVDA', 'SAP']);
    expect(Object.keys(first.news)).toEqual(['AAPL', 'NVDA']);
    expect(first.news.AAPL).toHaveLength(3);
    const http = fakeHttp({});
    const fh = createFinnhubProvider('K', http);
    // anderer Provider → Cache wird verworfen; gleicher Provider-Name simulieren
    const res = await loadMarket(fh, cfg, { ...first.cache, provider: 'finnhub' }, { now: new Date(now.getTime() + 60000), withNews: true });
    expect(http.calls).toHaveLength(0);
    expect(res.quotes.AAPL).toEqual(first.quotes.AAPL);
  });
  it('bei Rate-Limit: alte Werte + Hinweis, keine weiteren Abrufe', async () => {
    const old = await loadMarket(createMockProvider({ now: () => now }), cfg, null, { now });
    const http = fakeHttp({ '/quote': { status: 429, json: {} } });
    const later = new Date(now.getTime() + 3 * 3600000);
    const res = await loadMarket(createFinnhubProvider('K', http), cfg, { ...old.cache, provider: 'finnhub' }, { now: later });
    expect(http.calls).toHaveLength(1);
    expect(res.stale.sort()).toEqual(['AAPL', 'MSFT', 'NVDA', 'SAP']);
    expect(res.messages[0]).toMatch(/Limit/);
    expect(res.quotes.MSFT).toEqual(old.quotes.MSFT);
  });
  it('unbekanntes Kürzel: Hinweis, Rest lädt weiter', async () => {
    const http = fakeHttp({ 'symbol=MSFT': { json: { c: 0, pc: 0 } }, '/quote': { json: { c: 10, d: 1, dp: 10, pc: 9 } } });
    const res = await loadMarket(createFinnhubProvider('K', http), cfg, null, { now });
    expect(Object.keys(res.quotes).sort()).toEqual(['AAPL', 'NVDA', 'SAP']);
    expect(res.messages[0]).toMatch(/^MSFT:/);
    expect(res.quotes.AAPL.currency).toBe('USD');
  });
  it('anderer Provider verwirft Cache; entfernte Kürzel verschwinden', async () => {
    const r1 = await loadMarket(createMockProvider({ now: () => now }), cfg, null, { now });
    const cfg2 = validateConfig({ ...cfg, watchlist: [{ symbol: 'AAPL', name: 'Apple', important: false }] }).config;
    const r2 = await loadMarket(createMockProvider({ now: () => now }), cfg2, r1.cache, { now });
    expect(Object.keys(r2.cache.quotes)).toEqual(['AAPL']);
  });
});
