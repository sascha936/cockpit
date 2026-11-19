import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createProvider,
  loadMarket,
  validateConfig,
  type MarketResult,
  type StockProvider,
} from '../../../shared/src/index';
import { fetchHttp } from './http';
import { getState, setState, useAppState } from './store';

export function currentProvider(): StockProvider {
  const s = getState();
  return createProvider(s.config.stocks.provider, s.secrets.apiKey, fetchHttp);
}

export function isDemoMode(): boolean {
  return currentProvider().name === 'mock';
}

export interface MarketState {
  data: MarketResult | null;
  loading: boolean;
  demo: boolean;
  refresh: (force?: boolean) => void;
}

/** Kurse + News der Watchlist; aktualisiert sich im eingestellten Intervall. */
export function useMarket(): MarketState {
  const s = useAppState();
  const [data, setData] = useState<MarketResult | null>(null);
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const provider = createProvider(s.config.stocks.provider, s.secrets.apiKey, fetchHttp);

  const refresh = useCallback(
    async (force = false) => {
      if (busy.current) return;
      busy.current = true;
      setLoading(true);
      try {
        const st = getState();
        const p = createProvider(st.config.stocks.provider, st.secrets.apiKey, fetchHttp);
        const res = await loadMarket(p, st.config, st.marketCache, { force, withNews: true });
        setState({ marketCache: res.cache });
        setData(res);
      } finally {
        busy.current = false;
        setLoading(false);
      }
    },
    [],
  );

  const watchKey = s.config.watchlist.map((w) => `${w.symbol}${w.important ? '*' : ''}`).join(',');
  useEffect(() => {
    refresh(false);
    const t = setInterval(() => refresh(false), s.config.general.refreshMinutes * 60000);
    return () => clearInterval(t);
  }, [refresh, watchKey, s.config.stocks.provider, s.secrets.apiKey, s.config.general.refreshMinutes, s.config.stocks.newsPerStock]);

  return { data, loading, demo: provider.name === 'mock', refresh: (f) => void refresh(f) };
}

/** Kurse für Depot-Positionen (eigener Zwischenspeicher, unabhängig von der Watchlist). */
export async function loadPortfolioQuotes(symbols: string[], force = false): Promise<MarketResult> {
  const st = getState();
  const p = createProvider(st.config.stocks.provider, st.secrets.apiKey, fetchHttp);
  const cfg = validateConfig({
    ...st.config,
    watchlist: symbols.map((symbol) => ({ symbol, name: symbol, important: false })),
  }).config;
  const res = await loadMarket(p, cfg, st.portfolioCache, { force });
  setState({ portfolioCache: res.cache });
  return res;
}
