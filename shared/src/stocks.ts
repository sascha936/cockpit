/**
 * Aktien-Datenquelle hinter einer austauschbaren Schnittstelle.
 * HTTP wird injiziert: Browser → fetch, Scriptable → Request.
 * An die API gehen ausschließlich Ticker/Suchbegriffe – keine persönlichen Daten.
 */
import type { CockpitConfig, ProviderName, WatchItem } from './config';

export interface Quote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  prevClose: number;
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

export interface StockProvider {
  readonly name: ProviderName;
  readonly label: string;
  quote(symbol: string): Promise<Quote>;
  news(symbol: string, from: Date, to: Date): Promise<NewsItem[]>;
  search(query: string): Promise<SearchResult[]>;
}

export type HttpResponse = { status: number; json: unknown };
export type HttpGet = (url: string) => Promise<HttpResponse>;

export type ProviderErrorKind = 'ratelimit' | 'auth' | 'network' | 'nodata' | 'unknown';

export class ProviderError extends Error {
  kind: ProviderErrorKind;
  constructor(kind: ProviderErrorKind, message: string) {
    super(message);
    this.kind = kind;
    this.name = 'ProviderError';
  }
}

/** Freundliche deutsche Meldung für Fehlerarten. */
export function friendlyError(e: unknown): string {
  const kind = e instanceof ProviderError ? e.kind : (e as { kind?: string })?.kind;
  switch (kind) {
    case 'ratelimit':
      return 'Abruf-Limit der Kurs-API erreicht. Es werden die zuletzt gespeicherten Werte gezeigt – in ein paar Minuten klappt es wieder.';
    case 'auth':
      return 'Der API-Key wurde nicht akzeptiert (oder dieses Kürzel ist im kostenlosen Tarif nicht enthalten). Bitte Key in den Einstellungen prüfen.';
    case 'network':
      return 'Keine Verbindung. Es werden die zuletzt gespeicherten Werte gezeigt.';
    case 'nodata':
      return 'Für dieses Kürzel gibt es keine Daten. Bitte Kürzel prüfen.';
    default:
      return 'Daten konnten nicht geladen werden. Es werden gespeicherte Werte gezeigt.';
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

// ---------- Finnhub (kostenlos: 60 Abrufe/Minute) ----------

export function createFinnhubProvider(apiKey: string, http: HttpGet): StockProvider {
  const base = 'https://finnhub.io/api/v1';
  const tok = `token=${encodeURIComponent(apiKey)}`;
  const get = async (path: string) => {
    const r = await safeGet(http, `${base}${path}${path.includes('?') ? '&' : '?'}${tok}`);
    if (r.status === 429) throw new ProviderError('ratelimit', 'Rate-Limit');
    if (r.status === 401 || r.status === 403) throw new ProviderError('auth', 'Kein Zugriff');
    if (r.status >= 400) throw new ProviderError('unknown', `HTTP ${r.status}`);
    const j = r.json as Record<string, unknown> | null;
    if (j && typeof j === 'object' && !Array.isArray(j) && typeof j.error === 'string') {
      const msg = j.error.toLowerCase();
      throw new ProviderError(msg.includes('limit') ? 'ratelimit' : msg.includes('access') || msg.includes('key') ? 'auth' : 'unknown', j.error);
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
      throw new ProviderError(/api key|apikey/i.test(info) && !/rate|limit|per day/i.test(info) ? 'auth' : 'ratelimit', info);
    }
    if (j && typeof j['Error Message'] === 'string') throw new ProviderError('nodata', String(j['Error Message']));
    return j;
  };
  const parseAvTime = (s: string) => {
    // Format 20251119T153000
    const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/.exec(s);
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : Date.now();
  };
  return {
    name: 'alphavantage',
    label: 'Alpha Vantage',
    async quote(symbol) {
      const j = await get(`function=GLOBAL_QUOTE&symbol=${encodeURIComponent(symbol)}`);
      const q = (j['Global Quote'] ?? {}) as Record<string, string>;
      const price = parseFloat(q['05. price']);
      if (!Number.isFinite(price)) throw new ProviderError('nodata', symbol);
      const prev = parseFloat(q['08. previous close']);
      return {
        symbol,
        price,
        change: parseFloat(q['09. change']),
        changePercent: parseFloat(String(q['10. change percent'] ?? '0').replace('%', '')),
        prevClose: prev,
        high: parseFloat(q['03. high']),
        low: parseFloat(q['04. low']),
        time: q['07. latest trading day'] ? Date.parse(q['07. latest trading day']) : Date.now(),
      };
    },
    async news(symbol, from) {
      const t = `${ymd(from).replace(/-/g, '')}T0000`;
      const j = await get(`function=NEWS_SENTIMENT&tickers=${encodeURIComponent(symbol)}&time_from=${t}&sort=LATEST&limit=20`);
      const feed = (j.feed ?? []) as Record<string, string>[];
      return feed.map((n) => ({
        id: n.url,
        symbol,
        headline: n.title,
        source: n.source,
        url: n.url,
        datetime: parseAvTime(n.time_published),
        summary: n.summary,
      }));
    },
    async search(query) {
      const j = await get(`function=SYMBOL_SEARCH&keywords=${encodeURIComponent(query)}`);
      const best = (j.bestMatches ?? []) as Record<string, string>[];
      return best.map((b) => ({ symbol: b['1. symbol'], description: b['2. name'], type: b['3. type'] }));
    },
  };
}

// ---------- Mock (Demo-Daten, sofort lauffähig) ----------

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministische Pseudo-Zufallszahl 0..1 */
function rnd(seed: string): number {
  return (hash(seed) % 100000) / 100000;
}

export const DEMO_COMPANIES: SearchResult[] = [
  { symbol: 'AAPL', description: 'APPLE INC', type: 'Common Stock' },
  { symbol: 'MSFT', description: 'MICROSOFT CORP', type: 'Common Stock' },
  { symbol: 'NVDA', description: 'NVIDIA CORP', type: 'Common Stock' },
  { symbol: 'AMZN', description: 'AMAZON.COM INC', type: 'Common Stock' },
  { symbol: 'GOOGL', description: 'ALPHABET INC-CL A', type: 'Common Stock' },
  { symbol: 'TSLA', description: 'TESLA INC', type: 'Common Stock' },
  { symbol: 'META', description: 'META PLATFORMS INC-CLASS A', type: 'Common Stock' },
  { symbol: 'SAP', description: 'SAP SE-SPONSORED ADR', type: 'ADR' },
  { symbol: 'ASML', description: 'ASML HOLDING NV-NY REG SHS', type: 'ADR' },
  { symbol: 'NVO', description: 'NOVO-NORDISK A/S-SPONS ADR', type: 'ADR' },
];

/** Bekannte ISINs für den Demo-Modus (für den CSV-Import ohne API-Key). */
export const DEMO_ISIN: Record<string, string> = {
  US0378331005: 'AAPL',
  US5949181045: 'MSFT',
  US67066G1040: 'NVDA',
  US0231351067: 'AMZN',
  US02079K3059: 'GOOGL',
  US88160R1014: 'TSLA',
  US30303M1027: 'META',
  DE0007164600: 'SAP',
  NL0010273215: 'ASML',
  DK0062498333: 'NVO',
};

const DEMO_HEADLINES = [
  '{n}: Analysten heben Kursziel nach starken Quartalszahlen an',
  '{n} kündigt neues Produkt an – Markt reagiert gespalten',
  'Was die Zinswende für {n} bedeutet',
  '{n}-Aktie: Großinvestor stockt Position auf',
  '{n} im Fokus: Neue Regulierungsdebatte in der EU',
  'Insider-Verkäufe bei {n} sorgen für Gesprächsstoff',
  '{n} erhöht Dividende überraschend deutlich',
];
const DEMO_SOURCES = ['Demo-Finanzen', 'Beispiel-Börse', 'Muster-News', 'Test-Wirtschaft'];

export function createMockProvider(opts: { now?: () => Date } = {}): StockProvider {
  const now = () => (opts.now ? opts.now() : new Date());
  return {
    name: 'mock',
    label: 'Demo-Daten',
    async quote(symbol) {
      const s = symbol.toUpperCase();
      const base = 20 + rnd(s) * 480;
      // ändert sich alle 5 Minuten leicht, bleibt aber innerhalb eines Tages plausibel
      const n = now();
      const day = `${n.getFullYear()}-${n.getMonth()}-${n.getDate()}`;
      const slot = Math.floor(n.getTime() / 300000);
      const dayMove = (rnd(`${s}|${day}`) - 0.5) * 8; // ±4 %
      const wiggle = (rnd(`${s}|${slot}`) - 0.5) * 0.6;
      const pct = Math.round((dayMove + wiggle) * 100) / 100;
      const prev = Math.round(base * 100) / 100;
      const price = Math.round(prev * (1 + pct / 100) * 100) / 100;
      return {
        symbol: s,
        price,
        change: Math.round((price - prev) * 100) / 100,
        changePercent: pct,
        prevClose: prev,
        high: Math.round(Math.max(price, prev) * 1.01 * 100) / 100,
        low: Math.round(Math.min(price, prev) * 0.99 * 100) / 100,
        currency: 'USD',
        time: n.getTime(),
      };
    },
    async news(symbol) {
      const s = symbol.toUpperCase();
      const name = DEMO_COMPANIES.find((c) => c.symbol === s)?.description.split(/[ -]/)[0] ?? s;
      const pretty = name.charAt(0) + name.slice(1).toLowerCase();
      const n = now().getTime();
      return [0, 1, 2, 3, 4].map((i) => {
        const h = DEMO_HEADLINES[(hash(s) + i) % DEMO_HEADLINES.length].replace('{n}', pretty);
        return {
          id: `demo-${s}-${i}`,
          symbol: s,
          headline: `[Demo] ${h}`,
          source: DEMO_SOURCES[(hash(s) + i) % DEMO_SOURCES.length],
          url: 'https://example.com/',
          datetime: n - (i * 5 + 1 + (hash(s) % 3)) * 3600000,
          summary: 'Beispielmeldung im Demo-Modus. Mit einem API-Key erscheinen echte Schlagzeilen.',
        };
      });
    },
    async search(query) {
      const q = query.trim().toUpperCase();
      if (!q) return [];
      if (DEMO_ISIN[q]) return DEMO_COMPANIES.filter((c) => c.symbol === DEMO_ISIN[q]);
      return DEMO_COMPANIES.filter((c) => c.symbol.includes(q) || c.description.includes(q));
    },
  };
}

export function createProvider(name: ProviderName, apiKey: string | null | undefined, http: HttpGet): StockProvider {
  if (name === 'finnhub' && apiKey) return createFinnhubProvider(apiKey, http);
  if (name === 'alphavantage' && apiKey) return createAlphaVantageProvider(apiKey, http);
  return createMockProvider();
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
