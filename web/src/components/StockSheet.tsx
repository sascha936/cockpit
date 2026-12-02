/**
 * Detailansicht einer Aktie als Bottom Sheet (Muster: Apple Aktien / Trade Republic).
 * Grabber + Wischen nach unten schließt, Zeitraum-Umschalter, Chart mit Fadenkreuz,
 * Kennzahlen als ruhige Tabelle, darunter Nachrichten.
 */
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Star, X } from 'lucide-react';
import {
  CHART_RANGES,
  DISCLAIMER,
  formatAgo,
  formatChange,
  formatDate,
  formatNumber,
  formatPercent,
  formatPrice,
  formatTime,
  guessCurrency,
  seriesChange,
  type ChartRange,
  type KeyStats,
  type NewsItem,
  type Quote,
  type WatchItem,
} from '../../../shared/src/index';
import { useCandles, useStats } from '../lib/market';
import { updateConfig } from '../lib/store';
import { PriceChart, type ScrubPoint } from './PriceChart';
import { changeClass } from './ui';

const RANGE_LABEL: Record<ChartRange, string> = { '1T': 'Heute', '1W': '1 Woche', '1M': '1 Monat', '1J': '1 Jahr', Max: 'Gesamter Zeitraum' };

function formatBig(mio: number): string {
  if (mio >= 1e6) return `${formatNumber(mio / 1e6, 2)} Bio.`;
  if (mio >= 1e3) return `${formatNumber(mio / 1e3, 1)} Mrd.`;
  return `${formatNumber(mio, 0)} Mio.`;
}

function statRows(q: Quote | undefined, s: KeyStats | null, cur: string): [string, string][] {
  const p = (v?: number) => (v !== undefined && Number.isFinite(v) ? formatPrice(v, cur) : undefined);
  const rows: [string, string | undefined][] = [
    ['Eröffnung', p(q?.open ?? s?.open)],
    ['Vortag', p(q?.prevClose ?? s?.prevClose)],
    ['Tageshoch', p(q?.high ?? s?.high)],
    ['Tagestief', p(q?.low ?? s?.low)],
    ['52 W hoch', p(s?.week52High)],
    ['52 W tief', p(s?.week52Low)],
    ['Marktkap.', s?.marketCapMio ? `${formatBig(s.marketCapMio)} ${s.currency ?? cur}` : undefined],
    ['KGV', s?.pe !== undefined ? formatNumber(s.pe, 1) : undefined],
    ['Div.-Rendite', s?.dividendYield !== undefined ? `${formatNumber(s.dividendYield, 2)} %` : undefined],
    ['Beta', s?.beta !== undefined ? formatNumber(s.beta, 2) : undefined],
    ['Volumen', s?.volume !== undefined ? formatNumber(s.volume, 0) : undefined],
    ['Börse', s?.exchange],
  ];
  return rows.filter((r): r is [string, string] => !!r[1]);
}

export function StockSheet({
  item,
  quote,
  news,
  onClose,
}: {
  item: WatchItem;
  quote?: Quote;
  news: NewsItem[];
  onClose: () => void;
}) {
  const [range, setRange] = useState<ChartRange>('1T');
  const [scrub, setScrub] = useState<ScrubPoint | null>(null);
  const [closing, setClosing] = useState(false);
  const [drag, setDrag] = useState(0);
  const dragStart = useRef<number | null>(null);
  const lastMove = useRef<{ y: number; t: number }>({ y: 0, t: 0 });
  const chart = useCandles(item.symbol, range);
  const stats = useStats(item.symbol);
  const cur = quote?.currency ?? stats?.currency ?? guessCurrency(item);

  const close = () => {
    if (closing) return;
    setClosing(true);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(onClose, reduce ? 0 : 240);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // Wischen nach unten (Grabber und Kopfzeile)
  const onDown = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragStart.current = e.clientY;
    lastMove.current = { y: e.clientY, t: e.timeStamp };
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (dragStart.current === null) return;
    setDrag(Math.max(0, e.clientY - dragStart.current));
    lastMove.current = { y: e.clientY, t: e.timeStamp };
  };
  const onUp = (e: PointerEvent) => {
    if (dragStart.current === null) return;
    const dy = e.clientY - dragStart.current;
    const v = (e.clientY - lastMove.current.y) / Math.max(1, e.timeStamp - lastMove.current.t);
    dragStart.current = null;
    if (dy > 120 || v > 0.6) close();
    else setDrag(0);
  };
  const dragHandlers = { onPointerDown: onDown, onPointerMove: onMove, onPointerUp: onUp, onPointerCancel: onUp };

  // Kopfzahlen: beim Ziehen im Chart der berührte Punkt, sonst aktueller Kurs
  const candles = chart.candles ?? [];
  const baseline = range === '1T' ? quote?.prevClose : undefined;
  let price = quote?.price;
  let abs: number | undefined = range === '1T' ? quote?.change : undefined;
  let pct: number | undefined = range === '1T' ? quote?.changePercent : undefined;
  let when = RANGE_LABEL[range];
  if (range !== '1T' && candles.length) {
    const ch = seriesChange(price !== undefined ? [...candles, { t: Date.now(), c: price }] : candles);
    if (ch) ({ abs, pct } = ch);
  }
  if (scrub) {
    price = scrub.candle.c;
    const ref = baseline ?? candles[0]?.c;
    abs = ref !== undefined ? price - ref : undefined;
    pct = ref ? ((price - ref) / ref) * 100 : undefined;
    const d = new Date(scrub.candle.t);
    when = range === '1T' || range === '1W' ? `${formatDate(d)} ${formatTime(d)}` : formatDate(d, true);
  }

  const rows = statRows(quote, stats, cur);

  return (
    <>
      <div className={`scrim${closing ? ' closing' : ''}`} onClick={close} />
      <div
        className={`sheet${closing ? ' closing' : ''}${dragStart.current !== null ? ' dragging' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={`${item.name} Details`}
        style={drag && !closing ? { transform: `translateY(${drag}px)`, transition: dragStart.current === null ? 'transform 200ms var(--ease)' : 'none' } : undefined}
      >
        <div className="sheet-grab" {...dragHandlers}>
          <span />
        </div>
        <div className="sheet-head" {...dragHandlers}>
          <div className="row-main">
            <h2 className="sheet-title ellipsis">{item.name}</h2>
            <div className="sheet-sub">
              {item.symbol}
              {stats?.exchange ? ` · ${stats.exchange}` : ''}
            </div>
          </div>
          <button
            className={`icon-btn${item.important ? '' : ' muted'}`}
            aria-pressed={item.important}
            aria-label={item.important ? 'Nicht mehr als wichtig markieren' : 'Als wichtig markieren'}
            onClick={() => updateConfig((c) => ({ ...c, watchlist: c.watchlist.map((w) => (w.symbol === item.symbol ? { ...w, important: !w.important } : w)) }))}
          >
            <Star size={22} strokeWidth={1.75} fill={item.important ? 'currentColor' : 'none'} />
          </button>
          <button className="icon-btn muted" aria-label="Schließen" onClick={close}>
            <X size={22} strokeWidth={1.75} />
          </button>
        </div>

        <div className="sheet-body">
          <div className="price-big">{price !== undefined ? formatPrice(price, cur) : '–'}</div>
          <div className={`price-change ${changeClass(pct)}`}>
            {abs !== undefined && pct !== undefined ? `${formatChange(abs)} (${formatPercent(pct)})` : ' '}
            <span className="price-when"> {when}</span>
          </div>

          {chart.noKey ? (
            <div className="chart">
              <div className="chart-state">Für den Kursverlauf einen API-Key der Chart-Datenquelle in den Einstellungen eintragen.</div>
            </div>
          ) : candles.length > 1 ? (
            <PriceChart candles={candles} range={range} baseline={baseline} onScrub={setScrub} />
          ) : (
            <div className="chart">
              <div className="chart-state">{chart.loading ? 'Lädt …' : chart.message ?? 'Keine Kursdaten für diesen Zeitraum.'}</div>
            </div>
          )}
          {chart.message && candles.length > 1 && <p className="price-when">{chart.message}</p>}

          <div className="segmented" role="group" aria-label="Zeitraum">
            {CHART_RANGES.map((r) => (
              <button key={r} aria-pressed={range === r} onClick={() => setRange(r)}>
                {r}
              </button>
            ))}
          </div>

          {rows.length > 0 && (
            <section className="section">
              <div className="section-head">
                <h3 className="section-title">Kennzahlen</h3>
              </div>
              <dl className="group kv" style={{ margin: 0 }}>
                {rows.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {news.length > 0 && (
            <section className="section">
              <div className="section-head">
                <h3 className="section-title">Nachrichten</h3>
              </div>
              <div className="group">
                {news.map((n) => (
                  <a key={n.id} className="row" href={n.url} target="_blank" rel="noopener noreferrer">
                    <div className="row-main">
                      <div className="row-title strong clamp-2" style={{ fontSize: 'var(--fs-subhead)', lineHeight: 'var(--lh-subhead)' }}>
                        {n.headline}
                      </div>
                      <div className="news-meta">
                        {n.source || 'Quelle unbekannt'} · {formatAgo(new Date(n.datetime), new Date())}
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </section>
          )}
          <p className="disclaimer">{DISCLAIMER}</p>
        </div>
      </div>
    </>
  );
}
