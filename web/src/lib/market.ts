import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createProvider,
  loadCandles,
  loadMarket,
  loadStats,
  validateConfig,
  type Candle,
  type ChartRange,
  type KeyStats,
  type MarketResult,
  type StockProvider,
} from '../../../shared/src/index';
import { fetchHttp } from './http';
import { getState, setState, useAppState } from './store';

/** Datenquelle für Kurse/Nachrichten; ohne Key null. */
export function currentProvider(): StockProvider | null {
  const s = getState();
  return createProvider(s.config.stocks.provider, s.secrets.apiKey, fetchHttp);
}

/** Datenquelle für Charts; nutzt den Kurs-Key, wenn es dieselbe Datenquelle ist. */
export function chartProvider(): StockProvider | null {
  const s = getState();
  const name = s.config.stocks.chartProvider;
  const key = name === s.config.stocks.provider ? s.secrets.apiKey : s.secrets.chartKey;
  return createProvider(name, key, fetchHttp);
}

export interface MarketState {
  data: MarketResult | null;
  loading: boolean;
  noKey: boolean;
  refresh: (force?: boolean) => void;
}

/** Kurse und Nachrichten der Watchlist; aktualisiert sich im eingestellten Intervall. */
export function useMarket(): MarketState {
  const s = useAppState();
  const [data, setData] = useState<MarketResult | null>(null);
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const noKey = !s.secrets.apiKey;

  const refresh = useCallback(async (force = false) => {
    const p = currentProvider();
    if (busy.current || !p) return;
    busy.current = true;
    setLoading(true);
    try {
      const st = getState();
      const res = await loadMarket(p, st.config, st.marketCache, { force, withNews: true });
      setState({ marketCache: res.cache });
      setData(res);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, []);

  const watchKey = s.config.watchlist.map((w) => `${w.symbol}${w.important ? '*' : ''}`).join(',');
  useEffect(() => {
    if (noKey || !s.config.watchlist.length) {
      setData(null);
      return;
    }
    refresh(false);
    const t = setInterval(() => refresh(false), s.config.general.refreshMinutes * 60000);
    return () => clearInterval(t);
  }, [refresh, watchKey, noKey, s.config.stocks.provider, s.secrets.apiKey, s.config.general.refreshMinutes, s.config.stocks.newsPerStock]); // eslint-disable-line react-hooks/exhaustive-deps

  return { data, loading, noKey, refresh: (f) => void refresh(f) };
}

export interface ChartState {
  candles: Candle[] | null;
  loading: boolean;
  message: string | null;
  noKey: boolean;
}

/** Kursverlauf für die Detailansicht. */
export function useCandles(symbol: string, range: ChartRange): ChartState {
  const s = useAppState();
  const [st, setSt] = useState<ChartState>({ candles: null, loading: true, message: null, noKey: false });
  const keyOk = !!(s.config.stocks.chartProvider === s.config.stocks.provider ? s.secrets.apiKey : s.secrets.chartKey);
  useEffect(() => {
    let alive = true;
    const p = chartProvider();
    if (!p) {
      setSt({ candles: null, loading: false, message: null, noKey: true });
      return;
    }
    setSt((x) => ({ ...x, loading: true, message: null, noKey: false }));
    loadCandles(p, symbol, range, getState().detailCache, { refreshMinutes: getState().config.general.refreshMinutes }).then((r) => {
      if (!alive) return;
      setState({ detailCache: r.cache });
      setSt({ candles: r.value, loading: false, message: r.message, noKey: false });
    });
    return () => {
      alive = false;
    };
  }, [symbol, range, keyOk, s.config.stocks.chartProvider]); // eslint-disable-line react-hooks/exhaustive-deps
  return st;
}

/** Kennzahlen für die Detailansicht (Kurs-Datenquelle). */
export function useStats(symbol: string): KeyStats | null {
  const [stats, setStats] = useState<KeyStats | null>(null);
  useEffect(() => {
    let alive = true;
    const p = currentProvider();
    if (!p) return;
    loadStats(p, symbol, getState().detailCache).then((r) => {
      if (!alive) return;
      setState({ detailCache: r.cache });
      setStats(r.value);
    });
    return () => {
      alive = false;
    };
  }, [symbol]);
  return stats;
}

/** Kurse für Depot-Positionen (eigener Zwischenspeicher, unabhängig von der Watchlist). */
export async function loadPortfolioQuotes(symbols: string[], force = false): Promise<MarketResult | null> {
  const st = getState();
  const p = currentProvider();
  if (!p) return null;
  const cfg = validateConfig({ ...st.config, watchlist: symbols.map((symbol) => ({ symbol, name: symbol, important: false })) }).config;
  const res = await loadMarket(p, cfg, st.portfolioCache, { force });
  setState({ portfolioCache: res.cache });
  return res;
}
