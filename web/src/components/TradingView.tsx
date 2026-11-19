/**
 * Kostenlose TradingView-Widgets (Einbettung per Skript).
 * Nutzungsbedingungen: Das TradingView-Branding und der Link zu TradingView müssen sichtbar
 * bleiben (wird hier nicht entfernt). Kein Login, keine Zugangsdaten.
 * Die Widgets setzen sich automatisch aus der Watchlist zusammen.
 */
import { useEffect, useRef, useState } from 'react';
import { guessTvSymbol, type WatchItem } from '../../../shared/src/index';
import { useAppState } from '../lib/store';

const BASE = 'https://s3.tradingview.com/external-embedding/';

export function useTvTheme(): 'light' | 'dark' {
  const s = useAppState();
  const mq = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const [sysDark, setSysDark] = useState(!!mq?.matches);
  useEffect(() => {
    if (!mq) return;
    const fn = () => setSysDark(mq.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, [mq]);
  const t = s.config.general.theme;
  return t === 'dunkel' || (t === 'auto' && sysDark) ? 'dark' : 'light';
}

function TvEmbed({ script, config, height, label }: { script: string; config: Record<string, unknown>; height: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const json = JSON.stringify(config);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = '';
    const inner = document.createElement('div');
    inner.className = 'tradingview-widget-container__widget';
    el.appendChild(inner);
    const copy = document.createElement('div');
    copy.className = 'tradingview-widget-copyright';
    copy.innerHTML =
      '<a href="https://de.tradingview.com/" rel="noopener nofollow" target="_blank">Charts &amp; Daten von TradingView</a>';
    el.appendChild(copy);
    const s = document.createElement('script');
    s.src = BASE + script;
    s.async = true;
    s.type = 'text/javascript';
    s.innerHTML = json;
    el.appendChild(s);
    return () => {
      el.innerHTML = '';
    };
  }, [script, json]);
  return (
    <div className="tv-wrap" aria-label={label}>
      <div className="tradingview-widget-container" ref={ref} style={{ minHeight: height }} />
    </div>
  );
}

const common = (theme: 'light' | 'dark') => ({ colorTheme: theme, isTransparent: true, locale: 'de_DE' });

export function TvTickerTape({ items }: { items: WatchItem[] }) {
  const theme = useTvTheme();
  if (!items.length) return null;
  return (
    <TvEmbed
      script="embed-widget-ticker-tape.js"
      height={46}
      label="TradingView Ticker-Leiste"
      config={{
        ...common(theme),
        symbols: items.map((w) => ({ proName: guessTvSymbol(w), title: w.name })),
        showSymbolLogo: true,
        displayMode: 'adaptive',
      }}
    />
  );
}

export function TvMarketOverview({ items }: { items: WatchItem[] }) {
  const theme = useTvTheme();
  if (!items.length) return null;
  const important = items.filter((w) => w.important);
  const tab = (title: string, list: WatchItem[]) => ({ title, symbols: list.map((w) => ({ s: guessTvSymbol(w), d: w.name })), originalTitle: title });
  return (
    <TvEmbed
      script="embed-widget-market-overview.js"
      height={460}
      label="TradingView Marktübersicht"
      config={{
        ...common(theme),
        dateRange: '1D',
        showChart: true,
        width: '100%',
        height: 460,
        showSymbolLogo: true,
        showFloatingTooltip: false,
        tabs: [tab('Watchlist', items), ...(important.length ? [tab('Wichtig', important)] : [])],
      }}
    />
  );
}

export function TvMiniChart({ item }: { item: WatchItem }) {
  const theme = useTvTheme();
  return (
    <TvEmbed
      script="embed-widget-mini-symbol-overview.js"
      height={220}
      label={`TradingView Mini-Chart ${item.name}`}
      config={{ ...common(theme), symbol: guessTvSymbol(item), width: '100%', height: 220, dateRange: '1M', autosize: false, chartOnly: false, noTimeScale: false }}
    />
  );
}

export function TvNewsTimeline({ item }: { item: WatchItem | null }) {
  const theme = useTvTheme();
  return (
    <TvEmbed
      script="embed-widget-timeline.js"
      height={480}
      label="TradingView News"
      config={{
        ...common(theme),
        ...(item ? { feedMode: 'symbol', symbol: guessTvSymbol(item) } : { feedMode: 'market', market: 'stock' }),
        displayMode: 'regular',
        width: '100%',
        height: 480,
      }}
    />
  );
}
