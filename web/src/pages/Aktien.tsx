import { useState } from 'react';
import {
  checkThresholds,
  formatAgo,
  formatChange,
  formatNumber,
  formatPercent,
  formatPrice,
  formatTime,
  guessCurrency,
  thresholdFor,
  trendArrow,
  type Quote,
  type WatchItem,
} from '../../../shared/src/index';
import type { Tab } from '../App';
import { Portfolio } from '../components/Portfolio';
import { TvMarketOverview, TvMiniChart, TvNewsTimeline, TvTickerTape } from '../components/TradingView';
import { Disclaimer, Empty } from '../components/ui';
import { useMarket } from '../lib/market';
import { updateLocal, useAppState } from '../lib/store';

function pctClass(q?: Quote) {
  if (!q || Math.abs(q.changePercent) < 0.005) return 'sub';
  return q.changePercent > 0 ? 'green-text' : 'red-text';
}

export function AktienPage({ go }: { go: (t: Tab) => void }) {
  const s = useAppState();
  const { data, loading, demo, refresh } = useMarket();
  const wl = s.config.watchlist;
  const alerts = data ? checkThresholds(wl, data.quotes, s.config) : [];
  const important = wl.filter((w) => w.important);
  const [newsFor, setNewsFor] = useState<string>(important[0]?.symbol ?? '');
  const now = new Date();

  const StockCard = ({ w }: { w: WatchItem }) => {
    const q = data?.quotes[w.symbol];
    const alert = alerts.find((a) => a.symbol === w.symbol);
    const news = data?.news[w.symbol] ?? [];
    const stale = data?.stale.includes(w.symbol);
    return (
      <article className={`card${alert ? ' red' : ''}`}>
        <div className="stock">
          <div className="sym">
            {w.important && <span title="wichtig">★ </span>}
            {w.symbol}
          </div>
          <div className="price">{q ? formatPrice(q.price, q.currency ?? guessCurrency(w)) : '–'}</div>
          <div className="sub ellipsis">{w.name}</div>
          <div className={`pct ${pctClass(q)}`}>
            {q ? `${trendArrow(q.changePercent)} ${formatPercent(q.changePercent)} (${formatChange(q.change)})` : loading ? 'lädt …' : 'keine Daten'}
          </div>
        </div>
        {alert && (
          <div className="red-text small" style={{ fontWeight: 700, marginTop: 6 }}>
            ⚠️ Bewegung {formatPercent(alert.changePercent)} – deine Schwelle ist ±{formatNumber(alert.threshold, 1)} %
          </div>
        )}
        {w.important && !alert && <div className="sub small">Schwelle ±{formatNumber(thresholdFor(w, s.config), 1)} %</div>}
        {stale && <div className="sub small">⏱ gespeicherter Wert</div>}
        {w.important && news.length > 0 && (
          <ul className="news">
            {news.map((n) => (
              <li key={n.id}>
                <a href={n.url} target="_blank" rel="noopener noreferrer">
                  {n.headline}
                </a>
                <div className="sub small">
                  {n.source || 'Quelle unbekannt'} · {formatAgo(new Date(n.datetime), now)}
                </div>
              </li>
            ))}
          </ul>
        )}
        {w.important && data && news.length === 0 && <div className="sub small" style={{ marginTop: 6 }}>Keine aktuellen Schlagzeilen.</div>}
      </article>
    );
  };

  return (
    <>
      <div className="spread">
        <h1>Aktien & News</h1>
        <button className="small" onClick={() => refresh(true)} disabled={loading} aria-label="Kurse aktualisieren">
          {loading ? '…' : '↻'}
        </button>
      </div>
      <Disclaimer />
      <p className="sub small" style={{ textAlign: 'center' }}>
        {demo ? '🧪 Demo-Daten (kein API-Key) · ' : ''}
        {data?.fetchedAt ? `Stand ${formatTime(new Date(data.fetchedAt))}` : ''} · alle {s.config.general.refreshMinutes} Min.
      </p>

      {data?.messages.map((m) => (
        <div key={m} className="card warn small">
          {m}
        </div>
      ))}

      {alerts.length > 0 && (
        <div className="card red">
          <b className="red-text">⚠️ Starke Bewegung</b>
          {alerts.map((a) => (
            <div key={a.symbol}>
              {a.name}: <b>{formatPercent(a.changePercent)}</b>
            </div>
          ))}
        </div>
      )}

      {s.local.showTradingView && <TvTickerTape items={wl} />}

      {wl.length === 0 && (
        <Empty>
          Deine Watchlist ist leer. <button className="small" onClick={() => go('einstellungen')}>Aktien hinzufügen ›</button>
        </Empty>
      )}

      {important.length > 0 && <h2>Wichtige Aktien</h2>}
      {important.map((w) => (
        <StockCard key={w.symbol} w={w} />
      ))}
      {wl.some((w) => !w.important) && <h2>Watchlist</h2>}
      {wl
        .filter((w) => !w.important)
        .map((w) => (
          <StockCard key={w.symbol} w={w} />
        ))}

      <Portfolio />

      {s.local.showTradingView && wl.length > 0 && (
        <>
          <h2>TradingView</h2>
          <p className="sub small">Live-Widgets von TradingView (eigene Datenquelle, eigenes Branding). Ohne Internet bleiben sie leer.</p>
          <TvMarketOverview items={wl} />
          {important.map((w) => (
            <TvMiniChart key={w.symbol} item={w} />
          ))}
          <h3>News-Timeline</h3>
          <select value={newsFor} onChange={(e) => setNewsFor(e.target.value)} aria-label="News für">
            <option value="">Allgemeiner Aktienmarkt</option>
            {wl.map((w) => (
              <option key={w.symbol} value={w.symbol}>
                {w.name} ({w.symbol})
              </option>
            ))}
          </select>
          <TvNewsTimeline item={wl.find((w) => w.symbol === newsFor) ?? null} />
          <button className="small" onClick={() => updateLocal((l) => ({ ...l, showTradingView: false }))}>
            TradingView-Widgets ausblenden
          </button>
        </>
      )}
      <Disclaimer />
    </>
  );
}
