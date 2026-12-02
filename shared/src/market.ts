/** Kurse/News laden mit Zwischenspeicher und freundlicher Fehlerbehandlung. */
import type { CockpitConfig, WatchItem } from './config';
import {
  friendlyError,
  ProviderError,
  topNews,
  type Candle,
  type ChartRange,
  type KeyStats,
  type NewsItem,
  type Quote,
  type StockProvider,
} from './stocks';

export interface MarketCache {
  provider?: string;
  quotes: Record<string, { quote: Quote; fetchedAt: number }>;
  news: Record<string, { items: NewsItem[]; fetchedAt: number }>;
}

export function emptyCache(): MarketCache {
  return { quotes: {}, news: {} };
}

export interface MarketResult {
  quotes: Record<string, Quote>;
  news: Record<string, NewsItem[]>;
  /** Kürzel, deren Werte aus dem Zwischenspeicher stammen (älter als gewünscht) */
  stale: string[];
  /** Freundliche Hinweise (ohne Duplikate) */
  messages: string[];
  cache: MarketCache;
  /** Ältester verwendeter Kurszeitpunkt */
  fetchedAt: number | null;
}

export interface LoadOptions {
  now?: Date;
  /** Cache ignorieren */
  force?: boolean;
  /** News für wichtige Aktien laden */
  withNews?: boolean;
  /** nur diese Kürzel (z. B. wichtige für das Widget) */
  onlySymbols?: string[];
}

export async function loadMarket(
  provider: StockProvider,
  config: CockpitConfig,
  cacheIn: MarketCache | null | undefined,
  opts: LoadOptions = {},
): Promise<MarketResult> {
  const now = (opts.now ?? new Date()).getTime();
  let cache: MarketCache = cacheIn && cacheIn.quotes ? cacheIn : emptyCache();
  if (cache.provider && cache.provider !== provider.name) cache = emptyCache();
  cache = { provider: provider.name, quotes: { ...cache.quotes }, news: { ...(cache.news ?? {}) } };

  const maxAge = config.general.refreshMinutes * 60000;
  const items: WatchItem[] = opts.onlySymbols
    ? config.watchlist.filter((w) => opts.onlySymbols!.includes(w.symbol))
    : config.watchlist;
  const quotes: Record<string, Quote> = {};
  const news: Record<string, NewsItem[]> = {};
  const stale = new Set<string>();
  const messages = new Set<string>();
  let blocked = false; // nach Rate-Limit/Netzfehler keine weiteren Abrufe

  const fail = (e: unknown) => {
    messages.add(friendlyError(e));
    const kind = e instanceof ProviderError ? e.kind : 'unknown';
    if (kind === 'ratelimit' || kind === 'network' || kind === 'auth') blocked = true;
  };

  for (const w of items) {
    const c = cache.quotes[w.symbol];
    if (c && !opts.force && now - c.fetchedAt < maxAge) {
      quotes[w.symbol] = c.quote;
      continue;
    }
    if (!blocked) {
      try {
        const q = await provider.quote(w.symbol);
        if (!q.currency && w.currency) q.currency = w.currency;
        quotes[w.symbol] = q;
        cache.quotes[w.symbol] = { quote: q, fetchedAt: now };
        continue;
      } catch (e) {
        if (e instanceof ProviderError && e.kind === 'nodata') messages.add(`${w.symbol}: ${friendlyError(e)}`);
        else fail(e);
      }
    }
    if (c) {
      quotes[w.symbol] = c.quote;
      stale.add(w.symbol);
    }
  }

  if (opts.withNews) {
    const from = new Date(now - config.stocks.newsDays * 86400000);
    const to = new Date(now);
    for (const w of items.filter((x) => x.important)) {
      const c = cache.news[w.symbol];
      if (c && !opts.force && now - c.fetchedAt < maxAge * 2) {
        news[w.symbol] = topNews(c.items, config.stocks.newsPerStock);
        continue;
      }
      if (!blocked) {
        try {
          const list = topNews(await provider.news(w.symbol, from, to), 10);
          cache.news[w.symbol] = { items: list, fetchedAt: now };
          news[w.symbol] = topNews(list, config.stocks.newsPerStock);
          continue;
        } catch (e) {
          if (!(e instanceof ProviderError && e.kind === 'nodata')) fail(e);
        }
      }
      if (c) {
        news[w.symbol] = topNews(c.items, config.stocks.newsPerStock);
        stale.add(w.symbol);
      }
    }
  }

  // Cache von Kürzeln befreien, die nicht mehr in der Watchlist sind
  const keep = new Set(config.watchlist.map((w) => w.symbol));
  for (const k of Object.keys(cache.quotes)) if (!keep.has(k)) delete cache.quotes[k];
  for (const k of Object.keys(cache.news)) if (!keep.has(k)) delete cache.news[k];

  const times = Object.keys(quotes).map((s) => cache.quotes[s]?.fetchedAt).filter((x): x is number => !!x);
  return {
    quotes,
    news,
    stale: [...stale],
    messages: [...messages],
    cache,
    fetchedAt: times.length ? Math.min(...times) : null,
  };
}

// ---------- Kursverlauf und Kennzahlen (Detailansicht) ----------

/** Einträge sind pro Datenquelle getrennt (Schlüssel beginnt mit dem Namen der Datenquelle). */
export interface DetailCache {
  candles: Record<string, { candles: Candle[]; fetchedAt: number }>;
  stats: Record<string, { stats: KeyStats; fetchedAt: number }>;
}

export function emptyDetailCache(): DetailCache {
  return { candles: {}, stats: {} };
}

/** Wie lange ein Kursverlauf gültig bleibt (ms). */
export function candleTtl(range: ChartRange, refreshMinutes: number): number {
  if (range === '1T') return refreshMinutes * 60000;
  if (range === '1W') return Math.max(refreshMinutes, 60) * 60000;
  return 12 * 3600000;
}

export interface DetailResult<T> {
  value: T | null;
  stale: boolean;
  message: string | null;
  cache: DetailCache;
}

function prepDetail(cacheIn: DetailCache | null | undefined): DetailCache {
  const c = cacheIn && cacheIn.candles ? cacheIn : emptyDetailCache();
  return { candles: { ...c.candles }, stats: { ...(c.stats ?? {}) } };
}

/** Kursverlauf laden; bei Fehler den gespeicherten Verlauf zurückgeben. */
export async function loadCandles(
  provider: StockProvider,
  symbol: string,
  range: ChartRange,
  cacheIn: DetailCache | null | undefined,
  opts: { now?: Date; refreshMinutes?: number; force?: boolean } = {},
): Promise<DetailResult<Candle[]>> {
  const now = opts.now ?? new Date();
  const cache = prepDetail(cacheIn);
  const key = `${provider.name}|${symbol}|${range}`;
  const hit = cache.candles[key];
  if (hit && !opts.force && now.getTime() - hit.fetchedAt < candleTtl(range, opts.refreshMinutes ?? 30)) {
    return { value: hit.candles, stale: false, message: null, cache };
  }
  try {
    const candles = await provider.candles(symbol, range, now);
    cache.candles[key] = { candles, fetchedAt: now.getTime() };
    return { value: candles, stale: false, message: null, cache };
  } catch (e) {
    return { value: hit ? hit.candles : null, stale: !!hit, message: friendlyError(e), cache };
  }
}

/** Kennzahlen laden (12 Stunden gültig). */
export async function loadStats(
  provider: StockProvider,
  symbol: string,
  cacheIn: DetailCache | null | undefined,
  opts: { now?: Date; force?: boolean } = {},
): Promise<DetailResult<KeyStats>> {
  const now = opts.now ?? new Date();
  const cache = prepDetail(cacheIn);
  const key = `${provider.name}|${symbol}`;
  const hit = cache.stats[key];
  if (hit && !opts.force && now.getTime() - hit.fetchedAt < 12 * 3600000) return { value: hit.stats, stale: false, message: null, cache };
  try {
    const stats = await provider.stats(symbol);
    cache.stats[key] = { stats, fetchedAt: now.getTime() };
    return { value: stats, stale: false, message: null, cache };
  } catch (e) {
    return { value: hit ? hit.stats : null, stale: !!hit, message: friendlyError(e), cache };
  }
}

/** Veränderung über einen Verlauf (erster bis letzter Punkt). */
export function seriesChange(candles: Candle[], basis?: number): { abs: number; pct: number } | null {
  if (!candles.length) return null;
  const first = basis ?? candles[0].c;
  const last = candles[candles.length - 1].c;
  if (!first) return null;
  return { abs: last - first, pct: ((last - first) / first) * 100 };
}
