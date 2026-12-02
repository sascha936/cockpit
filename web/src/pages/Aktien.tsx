import { useState } from 'react';
import { ChevronRight, RefreshCw, Star } from 'lucide-react';
import {
  checkThresholds,
  formatAgo,
  formatPercent,
  formatPrice,
  formatTime,
  guessCurrency,
  type NewsItem,
} from '../../../shared/src/index';
import type { Tab } from '../App';
import { Portfolio } from '../components/Portfolio';
import { StockSheet } from '../components/StockSheet';
import { TvMarketOverview, TvNewsTimeline } from '../components/TradingView';
import { changeClass, Disclaimer, Empty, PageHeader, Section } from '../components/ui';
import { useMarket } from '../lib/market';
import { useAppState } from '../lib/store';
import { openSettingsAt } from './Einstellungen';

export function AktienPage({ go }: { go: (t: Tab) => void }) {
  const s = useAppState();
  const { data, loading, noKey, refresh } = useMarket();
  const [open, setOpen] = useState<string | null>(null);
  const wl = s.config.watchlist;
  const alerts = data ? checkThresholds(wl, data.quotes, s.config) : [];
  const now = new Date();
  const openItem = wl.find((w) => w.symbol === open);

  const news: NewsItem[] = wl
    .filter((w) => w.important)
    .flatMap((w) => data?.news[w.symbol] ?? [])
    .sort((a, b) => b.datetime - a.datetime);

  const meta = data?.fetchedAt ? `Stand ${formatTime(new Date(data.fetchedAt))} · aktualisiert alle ${s.config.general.refreshMinutes} Min.` : undefined;

  return (
    <>
      <PageHeader
        title="Aktien"
        meta={meta}
        actions={
          !noKey &&
          wl.length > 0 && (
            <button className="icon-btn" onClick={() => refresh(true)} disabled={loading} aria-label="Kurse aktualisieren">
              <RefreshCw size={22} strokeWidth={1.75} className={loading ? 'spin' : undefined} />
            </button>
          )
        }
      />

      {wl.length === 0 ? (
        <Section>
          <Empty title="Keine Aktien in der Watchlist" text="Aktien über Name, Kürzel oder ISIN suchen und hinzufügen.">
            <button
              className="btn"
              onClick={() => {
                openSettingsAt('watchlist');
                go('einstellungen');
              }}
            >
              Aktie hinzufügen
            </button>
          </Empty>
        </Section>
      ) : noKey ? (
        <Section>
          <Empty title="API-Key fehlt" text="Für Kurse und Nachrichten wird ein kostenloser API-Key benötigt, z. B. von Finnhub.">
            <button
              className="btn"
              onClick={() => {
                openSettingsAt('daten');
                go('einstellungen');
              }}
            >
              Key eintragen
            </button>
          </Empty>
        </Section>
      ) : (
        <>
          {data?.messages.map((m) => (
            <div key={m} className="notice">
              <span className="grow">{m}</span>
              <button className="btn plain" onClick={() => refresh(true)}>
                Erneut
              </button>
            </div>
          ))}

          <Section title="Watchlist">
            {wl.map((w) => {
              const q = data?.quotes[w.symbol];
              const alert = alerts.find((a) => a.symbol === w.symbol);
              return (
                <button key={w.symbol} className="row" onClick={() => setOpen(w.symbol)} aria-label={`${w.name} öffnen`}>
                  <div className="row-main">
                    <div className="row-title strong ellipsis">{w.name}</div>
                    <div className="symbol-line">
                      {w.important && <Star size={11} fill="currentColor" strokeWidth={0} aria-label="wichtig" />}
                      {w.symbol}
                      {data?.stale.includes(w.symbol) && ' · gespeichert'}
                    </div>
                    {alert && <div className={`alert-line ${changeClass(alert.changePercent)}`}>Bewegung über ±{String(alert.threshold).replace('.', ',')} %</div>}
                  </div>
                  <div className="quote-right">
                    <div className="quote-price">{q ? formatPrice(q.price, q.currency ?? guessCurrency(w)) : loading ? '…' : '–'}</div>
                    <div className={`quote-change ${changeClass(q?.changePercent)}`}>{q ? formatPercent(q.changePercent) : ''}</div>
                  </div>
                  <ChevronRight size={18} className="row-chevron" aria-hidden />
                </button>
              );
            })}
          </Section>

          {news.length > 0 && (
            <Section title="Nachrichten zu wichtigen Aktien">
              {news.slice(0, 8).map((n) => (
                <a key={n.id} className="row" href={n.url} target="_blank" rel="noopener noreferrer">
                  <div className="row-main">
                    <div className="row-title strong clamp-2" style={{ fontSize: 'var(--fs-subhead)', lineHeight: 'var(--lh-subhead)' }}>
                      {n.headline}
                    </div>
                    <div className="news-meta">
                      {n.symbol} · {n.source || 'Quelle unbekannt'} · {formatAgo(new Date(n.datetime), now)}
                    </div>
                  </div>
                </a>
              ))}
            </Section>
          )}
        </>
      )}

      <Portfolio />

      {s.local.showTradingView && wl.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2 className="section-title">TradingView</h2>
          </div>
          <TvMarketOverview items={wl} />
          <TvNewsTimeline item={wl.find((w) => w.important) ?? null} />
        </section>
      )}

      <Disclaimer />

      {openItem && (
        <StockSheet
          item={openItem}
          quote={data?.quotes[openItem.symbol]}
          news={data?.news[openItem.symbol] ?? []}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
