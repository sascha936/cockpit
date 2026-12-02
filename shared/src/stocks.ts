/**
 * Aktien-Datenquellen hinter einer austauschbaren Schnittstelle.
 * HTTP wird injiziert: Browser → fetch, Scriptable → Request.
 * An die API gehen ausschließlich Ticker/Suchbegriffe – keine persönlichen Daten.
 */
import type { CockpitConfig, ProviderName, WatchItem } from './config';
import { zonedToUtc } from './ics';

export interface Quote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  prevClose: number;
  open?: number;
  high?: number;
  low?: number;
  currency?: string;
  /** Zeitpunkt des Kurses (ms) */
  time: number;
}

export interface NewsItem {
  id: string;
  symbol: string;
  headline: string;
  source: string;
  url: string;
  /** ms */
  datetime: number;
  summary?: string;
}

export interface SearchResult {
  symbol: string;
  description: string;
  type?: string;
}

export type ChartRange = '1T' | '1W' | '1M' | '1J' | 'Max';
export const CHART_RANGES: ChartRange[] = ['1T', '1W', '1M', '1J', 'Max'];

/** Ein Punkt im Kursverlauf: Zeit (ms) und Schlusskurs */
export interface Candle {
  t: number;
  c: number;
}

/** Kennzahlen für die Detailansicht. Fehlende Werte bleiben leer. */
export interface KeyStats {
  open?: number;
  high?: number;
  low?: number;
  prevClose?: number;
  week52High?: number;
  week52Low?: number;
  /** in Mio. der Kurswährung */
  marketCapMio?: number;
  pe?: number;
  /** in % */
  dividendYield?: number;
  beta?: number;
  volume?: number;
  exchange?: string;
  currency?: string;
}

export interface StockProvider {
  readonly name: ProviderName;
  readonly label: string;
  quote(symbol: string): Promise<Quote>;
  news(symbol: string, from: Date, to: Date): Promise<NewsItem[]>;
  search(query: string): Promise<SearchResult[]>;
  candles(symbol: string, range: ChartRange, now?: Date): Promise<Candle[]>;
  stats(symbol: string): Promise<KeyStats>;
}

export type HttpResponse = { status: number; json: unknown };
export type HttpGet = (url: string) => Promise<HttpResponse>;

export type ProviderErrorKind = 'ratelimit' | 'auth' | 'plan' | 'network' | 'nodata' | 'nokey' | 'unknown';

export class ProviderError extends Error {
  kind: ProviderErrorKind;
  constructor(kind: ProviderErrorKind, message: string) {
    super(message);
    this.kind = kind;
    this.name = 'ProviderError';
  }
}

/** Sachliche deutsche Meldung für Fehlerarten. */
export function friendlyError(e: unknown): string {
  const kind = e instanceof ProviderError ? e.kind : (e as { kind?: string })?.kind;
  switch (kind) {
    case 'ratelimit':
      return 'Abruflimit erreicht. Gespeicherte Werte werden angezeigt.';
    case 'auth':
      return 'API-Key ungültig. In den Einstellungen prüfen.';
    case 'plan':
      return 'Im kostenlosen Tarif der Datenquelle nicht enthalten.';
    case 'network':
      return 'Keine Verbindung. Erneut versuchen.';
    case 'nodata':
      return 'Keine Daten für dieses Kürzel.';
    case 'nokey':
      return 'Kein API-Key eingetragen.';
    default:
      return 'Daten konnten nicht geladen werden. Erneut versuchen.';
  }
}

function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function safeGet(http: HttpGet, url: string): Promise<HttpResponse> {
  try {
    return await http(url);
  } catch {
    throw new ProviderError('network', 'Netzwerkfehler');
  }
}

const num = (v: unknown): number | undefined => {
  const n = typeof v === 'string' ? parseFloat(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : undefined;
};

/** Zeitfenster eines Chart-Zeitraums (ab wann) */
export function rangeStart(range: ChartRange, now: Date): Date {
  const d = new Date(now);
  switch (range) {
    case '1T':
      d.setDate(d.getDate() - 4); // über Wochenenden hinweg; gefiltert auf den letzten Handelstag
      return d;
    case '1W':
      d.setDate(d.getDate() - 7);
      return d;
    case '1M':
      d.setMonth(d.getMonth() - 1);
      return d;
    case '1J':
      d.setFullYear(d.getFullYear() - 1);
      return d;
    default:
      return new Date(0);
  }
}

/** Bei 1T nur den letzten Handelstag behalten. */
export function trimCandles(c: Candle[], range: ChartRange, now: Date): Candle[] {
  const sorted = [...c].filter((x) => Number.isFinite(x.c) && Number.isFinite(x.t)).sort((a, b) => a.t - b.t);
  if (range === '1T' && sorted.length) {
    const last = new Date(sorted[sorted.length - 1].t);
    const day = `${last.getUTCFullYear()}-${last.getUTCMonth()}-${last.getUTCDate()}`;
    return sorted.filter((x) => {
      const d = new Date(x.t);
      return `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}` === day;
    });
  }
  const from = rangeStart(range, now).getTime();
  return sorted.filter((x) => x.t >= from);
}

// ---------- Finnhub (kostenlos: 60 Abrufe/Minute, Kurse/News/Kennzahlen; Charts nur im Bezahltarif) ----------

export function createFinnhubProvider(apiKey: string, http: HttpGet): StockProvider {
  const base = 'https://finnhub.io/api/v1';
  const tok = `token=${encodeURIComponent(apiKey)}`;
  const get = async (path: string, planOn403 = false) => {
    const r = await safeGet(http, `${base}${path}${path.includes('?') ? '&' : '?'}${tok}`);
    if (r.status === 429) throw new ProviderError('ratelimit', 'Rate-Limit');
    if (r.status === 403 && planOn403) throw new ProviderError('plan', 'Nicht im Tarif');
    if (r.status === 401 || r.status === 403) throw new ProviderError('auth', 'Kein Zugriff');
    if (r.status >= 400) throw new ProviderError('unknown', `HTTP ${r.status}`);
    const j = r.json as Record<string, unknown> | null;
    if (j && typeof j === 'object' && !Array.isArray(j) && typeof j.error === 'string') {
      const msg = j.error.toLowerCase();
      if (msg.includes('limit')) throw new ProviderError('ratelimit', j.error);
      if (msg.includes('access')) throw new ProviderError(planOn403 ? 'plan' : 'auth', j.error);
      throw new ProviderError(msg.includes('key') ? 'auth' : 'unknown', j.error);
    }
    return r.json;
  };
  return {
    name: 'finnhub',
    label: 'Finnhub',
    async quote(symbol) {
      const j = (await get(`/quote?symbol=${encodeURIComponent(symbol)}`)) as Record<string, number>;
      if (!j || typeof j.c !== 'number' || (j.c === 0 && j.pc === 0)) throw new ProviderError('nodata', symbol);
      return {
        symbol,
        price: j.c,
        change: typeof j.d === 'number' ? j.d : j.c - j.pc,
        changePercent: typeof j.dp === 'number' ? j.dp : j.pc ? ((j.c - j.pc) / j.pc) * 100 : 0,
        prevClose: j.pc,
        open: j.o,
        high: j.h,
        low: j.l,
        time: j.t ? j.t * 1000 : Date.now(),
      };
    },
    async news(symbol, from, to) {
      const j = await get(`/company-news?symbol=${encodeURIComponent(symbol)}&from=${ymd(from)}&to=${ymd(to)}`);
      if (!Array.isArray(j)) return [];
      return j
        .filter((n) => n && n.headline && n.url)
        .map((n) => ({
          id: String(n.id ?? n.url),
          symbol,
          headline: String(n.headline),
          source: String(n.source ?? ''),
          url: String(n.url),
          datetime: Number(n.datetime) * 1000,
          summary: n.summary ? String(n.summary) : undefined,
        }))
        .sort((a, b) => b.datetime - a.datetime);
    },
    async search(query) {
      const j = (await get(`/search?q=${encodeURIComponent(query)}`)) as { result?: Record<string, string>[] };
      return (j?.result ?? []).map((r) => ({ symbol: r.symbol, description: r.description, type: r.type }));
    },
    async candles(symbol, range, now = new Date()) {
      const res = { '1T': '5', '1W': '30', '1M': 'D', '1J': 'D', Max: 'M' }[range];
      const from = Math.floor(rangeStart(range, now).getTime() / 1000);
      const to = Math.floor(now.getTime() / 1000);
      const j = (await get(`/stock/candle?symbol=${encodeURIComponent(symbol)}&resolution=${res}&from=${from}&to=${to}`, true)) as {
        s?: string;
        c?: number[];
        t?: number[];
      };
      if (!j || j.s !== 'ok' || !j.c || !j.t) throw new ProviderError('nodata', symbol);
      return trimCandles(j.t.map((t, i) => ({ t: t * 1000, c: j.c![i] })), range, now);
    },
    async stats(symbol) {
      const j = (await get(`/stock/metric?symbol=${encodeURIComponent(symbol)}&metric=all`)) as { metric?: Record<string, number> };
      const m = j?.metric ?? {};
      return {
        week52High: num(m['52WeekHigh']),
        week52Low: num(m['52WeekLow']),
        marketCapMio: num(m.marketCapitalization),
        pe: num(m.peTTM ?? m.peBasicExclExtraTTM),
        dividendYield: num(m.dividendYieldIndicatedAnnual ?? m.currentDividendYieldTTM),
        beta: num(m.beta),
      };
    },
  };
}

// ---------- Twelve Data (kostenlos: 800 Abrufe/Tag, 8/Minute; Kurse, Charts, Suche) ----------

export function createTwelveDataProvider(apiKey: string, http: HttpGet): StockProvider {
  const base = 'https://api.twelvedata.com';
  const get = async (path: string) => {
    const r = await safeGet(http, `${base}${path}&apikey=${encodeURIComponent(apiKey)}`);
    const j = r.json as Record<string, unknown> | null;
    const code = r.status !== 200 ? r.status : j && j.status === 'error' ? Number(j.code) : 200;
    if (code === 429) throw new ProviderError('ratelimit', String(j?.message ?? 'Limit'));
    if (code === 401) throw new ProviderError('auth', String(j?.message ?? 'Key'));
    if (code === 403) throw new ProviderError('plan', String(j?.message ?? 'Tarif'));
    if (code === 400 || code === 404) throw new ProviderError('nodata', String(j?.message ?? 'Keine Daten'));
    if (code >= 400) throw new ProviderError('unknown', `HTTP ${code}`);
    return j ?? {};
  };
  const quoteRaw = (symbol: string) => get(`/quote?symbol=${encodeURIComponent(symbol)}`) as Promise<Record<string, unknown>>;
  return {
    name: 'twelvedata',
    label: 'Twelve Data',
    async quote(symbol) {
      const q = await quoteRaw(symbol);
      const price = num(q.close);
      if (price === undefined) throw new ProviderError('nodata', symbol);
      const prev = num(q.previous_close) ?? price;
      return {
        symbol,
        price,
        change: num(q.change) ?? price - prev,
        changePercent: num(q.percent_change) ?? (prev ? ((price - prev) / prev) * 100 : 0),
        prevClose: prev,
        open: num(q.open),
        high: num(q.high),
        low: num(q.low),
        currency: typeof q.currency === 'string' ? q.currency : undefined,
        time: num(q.timestamp) ? num(q.timestamp)! * 1000 : Date.now(),
      };
    },
    async news() {
      return []; // Twelve Data bietet keine Nachrichten
    },
    async search(query) {
      const j = (await get(`/symbol_search?symbol=${encodeURIComponent(query)}&outputsize=12`)) as { data?: Record<string, string>[] };
      return (j.data ?? []).map((r) => ({ symbol: r.symbol, description: `${r.instrument_name} (${r.exchange})`, type: r.instrument_type }));
    },
    async candles(symbol, range, now = new Date()) {
      const p = { '1T': ['5min', 100], '1W': ['30min', 100], '1M': ['1day', 25], '1J': ['1day', 260], Max: ['1month', 5000] }[range];
      const j = (await get(`/time_series?symbol=${encodeURIComponent(symbol)}&interval=${p[0]}&outputsize=${p[1]}`)) as {
        meta?: { exchange_timezone?: string };
        values?: { datetime: string; close: string }[];
      };
      const tz = j.meta?.exchange_timezone;
      const list = (j.values ?? []).map((v) => {
        const m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}):(\d{2}))?$/.exec(v.datetime);
        const t = m ? zonedToUtc(+m[1], +m[2], +m[3], m[4] ? +m[4] : 16, m[5] ? +m[5] : 0, 0, tz) : NaN;
        return { t, c: parseFloat(v.close) };
      });
      if (!list.length) throw new ProviderError('nodata', symbol);
      return trimCandles(list, range, now);
    },
    async stats(symbol) {
      const q = await quoteRaw(symbol);
      const w = (q.fifty_two_week ?? {}) as Record<string, string>;
      return {
        open: num(q.open),
        high: num(q.high),
        low: num(q.low),
        prevClose: num(q.previous_close),
        week52High: num(w.high),
        week52Low: num(w.low),
        volume: num(q.volume),
        exchange: typeof q.exchange === 'string' ? q.exchange : undefined,
        currency: typeof q.currency === 'string' ? q.currency : undefined,
      };
    },
  };
}

// ---------- Alpha Vantage (kostenlos: ca. 25 Abrufe/Tag) ----------

export function createAlphaVantageProvider(apiKey: string, http: HttpGet): StockProvider {
  const base = 'https://www.alphavantage.co/query';
  const get = async (params: string) => {
    const r = await safeGet(http, `${base}?${params}&apikey=${encodeURIComponent(apiKey)}`);
    if (r.status === 429) throw new ProviderError('ratelimit', 'Rate-Limit');
    if (r.status >= 400) throw new ProviderError('unknown', `HTTP ${r.status}`);
    const j = r.json as Record<string, unknown>;
    if (j && (typeof j.Note === 'string' || typeof j.Information === 'string')) {
      const info = String(j.Note ?? j.Information);
      if (/premium/i.test(info)) throw new ProviderError('plan', info);
      throw new ProviderError(/api key|apikey/i.test(info) && !/rate|limit|per day/i.test(info) ? 'auth' : 'ratelimit', info);
    }
    if (j && typeof j['Error Message'] === 'string') throw new ProviderError('nodata', String(j['Error Message']));
    return j;
  };
  const parseAvTime = (s: string) => {
    const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/.exec(s);
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : Date.now();
  };
  const series = (obj: Record<string, Record<string, string>> | undefined, tz: string) =>
    Object.entries(obj ?? {}).map(([k, v]) => {
      const m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}):(\d{2}))?$/.exec(k);
      return { t: m ? zonedToUtc(+m[1], +m[2], +m[3], m[4] ? +m[4] : 16, m[5] ? +m[5] : 0, 0, tz) : NaN, c: parseFloat(v['4. close']) };
    });
  return {
    name: 'alphavantage',
    label: 'Alpha Vantage',
    async quote(symbol) {
      const j = await get(`function=GLOBAL_QUOTE&symbol=${encodeURIComponent(symbol)}`);
      const q = (j['Global Quote'] ?? {}) as Record<string, string>;
      const price = parseFloat(q['05. price']);
      if (!Number.isFinite(price)) throw new ProviderError('nodata', symbol);
      return {
        symbol,
        price,
        change: parseFloat(q['09. change']),
        changePercent: parseFloat(String(q['10. change percent'] ?? '0').replace('%', '')),
        prevClose: parseFloat(q['08. previous close']),
        open: num(q['02. open']),
        high: num(q['03. high']),
        low: num(q['04. low']),
        time: q['07. latest trading day'] ? Date.parse(q['07. latest trading day']) : Date.now(),
      };
    },
    async news(symbol, from) {
      const t = `${ymd(from).replace(/-/g, '')}T0000`;
      const j = await get(`function=NEWS_SENTIMENT&tickers=${encodeURIComponent(symbol)}&time_from=${t}&sort=LATEST&limit=20`);
      const feed = (j.feed ?? []) as Record<string, string>[];
      return feed.map((n) => ({ id: n.url, symbol, headline: n.title, source: n.source, url: n.url, datetime: parseAvTime(n.time_published), summary: n.summary }));
    },
    async search(query) {
      const j = await get(`function=SYMBOL_SEARCH&keywords=${encodeURIComponent(query)}`);
      const best = (j.bestMatches ?? []) as Record<string, string>[];
      return best.map((b) => ({ symbol: b['1. symbol'], description: b['2. name'], type: b['3. type'] }));
    },
    async candles(symbol, range, now = new Date()) {
      const tz = 'America/New_York';
      if (range === '1T' || range === '1W') {
        const iv = range === '1T' ? '5min' : '60min';
        const j = await get(`function=TIME_SERIES_INTRADAY&symbol=${encodeURIComponent(symbol)}&interval=${iv}&outputsize=full`);
        return trimCandles(series(j[`Time Series (${iv})`] as Record<string, Record<string, string>>, tz), range, now);
      }
      if (range === 'Max') {
        const j = await get(`function=TIME_SERIES_MONTHLY&symbol=${encodeURIComponent(symbol)}`);
        return trimCandles(series(j['Monthly Time Series'] as Record<string, Record<string, string>>, tz), range, now);
      }
      const j = await get(`function=TIME_SERIES_DAILY&symbol=${encodeURIComponent(symbol)}&outputsize=${range === '1J' ? 'full' : 'compact'}`);
      return trimCandles(series(j['Time Series (Daily)'] as Record<string, Record<string, string>>, tz), range, now);
    },
    async stats(symbol) {
      const j = await get(`function=OVERVIEW&symbol=${encodeURIComponent(symbol)}`);
      const o = j as Record<string, string>;
      return {
        week52High: num(o['52WeekHigh']),
        week52Low: num(o['52WeekLow']),
        marketCapMio: num(o.MarketCapitalization) !== undefined ? num(o.MarketCapitalization)! / 1e6 : undefined,
        pe: num(o.PERatio),
        dividendYield: num(o.DividendYield) !== undefined ? num(o.DividendYield)! * 100 : undefined,
        beta: num(o.Beta),
        exchange: o.Exchange,
        currency: o.Currency,
      };
    },
  };
}

/** Datenquelle gemäß Name; ohne Key `null` (die App zeigt dann „API-Key fehlt“). */
export function createProvider(name: ProviderName, apiKey: string | null | undefined, http: HttpGet): StockProvider | null {
  if (!apiKey) return null;
  if (name === 'finnhub') return createFinnhubProvider(apiKey, http);
  if (name === 'twelvedata') return createTwelveDataProvider(apiKey, http);
  if (name === 'alphavantage') return createAlphaVantageProvider(apiKey, http);
  return null;
}

// ---------- Schwellen, Auswahl, TradingView ----------

export function thresholdFor(item: WatchItem, config: CockpitConfig): number {
  return item.thresholdPercent ?? config.stocks.defaultThresholdPercent;
}

export interface ThresholdAlert {
  symbol: string;
  name: string;
  changePercent: number;
  threshold: number;
  direction: 'hoch' | 'runter';
}

/** Hinweis, wenn |Tagesänderung| ≥ Schwelle (nur wichtige Aktien, außer allItems = true). */
export function checkThresholds(
  watchlist: WatchItem[],
  quotes: Record<string, Quote | undefined>,
  config: CockpitConfig,
  allItems = false,
): ThresholdAlert[] {
  const out: ThresholdAlert[] = [];
  for (const w of watchlist) {
    if (!allItems && !w.important) continue;
    const q = quotes[w.symbol];
    if (!q || !Number.isFinite(q.changePercent)) continue;
    const th = thresholdFor(w, config);
    if (Math.abs(q.changePercent) >= th)
      out.push({ symbol: w.symbol, name: w.name, changePercent: q.changePercent, threshold: th, direction: q.changePercent > 0 ? 'hoch' : 'runter' });
  }
  return out.sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent));
}

/** Top-N News, Duplikate (gleiche Schlagzeile) entfernt. */
export function topNews(items: NewsItem[], n: number): NewsItem[] {
  const seen = new Set<string>();
  const out: NewsItem[] = [];
  for (const it of [...items].sort((a, b) => b.datetime - a.datetime)) {
    const k = it.headline.trim().toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(it);
    if (out.length >= n) break;
  }
  return out;
}

/** TradingView-Symbol raten, falls keines gepflegt ist. */
export function guessTvSymbol(item: Pick<WatchItem, 'symbol' | 'tvSymbol'>): string {
  if (item.tvSymbol) return item.tvSymbol;
  const s = item.symbol.toUpperCase();
  if (s.includes(':')) return s;
  const m = /^([A-Z0-9.-]+?)\.([A-Z]{1,3})$/.exec(s);
  if (m) {
    const ex: Record<string, string> = { DE: 'XETR', F: 'FWB', L: 'LSE', PA: 'EURONEXT', AS: 'EURONEXT', SW: 'SIX', MI: 'MIL', TO: 'TSX', VI: 'VIE' };
    if (ex[m[2]]) return `${ex[m[2]]}:${m[1]}`;
  }
  return s; // TradingView findet viele US-Kürzel auch ohne Börse
}

/** Grobe Währung je Kürzel (Finnhub liefert keine). */
export function guessCurrency(item: Pick<WatchItem, 'symbol' | 'currency'>): string {
  if (item.currency) return item.currency;
  const s = item.symbol.toUpperCase();
  if (/\.(DE|F|PA|AS|MI|VI|MC|BR)$/.test(s)) return 'EUR';
  if (/\.L$/.test(s)) return 'GBP';
  if (/\.SW$/.test(s)) return 'CHF';
  return 'USD';
}

/** Einfache Prüfung einer ISIN (Format + Prüfziffer). */
export function isValidIsin(isin: string): boolean {
  const s = isin.trim().toUpperCase();
  if (!/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(s)) return false;
  const digits = s
    .split('')
    .map((c) => (/[A-Z]/.test(c) ? String(c.charCodeAt(0) - 55) : c))
    .join('');
  let sum = 0;
  let dbl = true;
  for (let i = digits.length - 2; i >= 0; i--) {
    let d = +digits[i];
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return (10 - (sum % 10)) % 10 === +s[11];
}
