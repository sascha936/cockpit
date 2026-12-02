/**
 * Linienchart mit Fadenkreuz: Halten und Ziehen zeigt Datum und Kurs (wie Apple Aktien).
 * Eigene SVG-Umsetzung, keine Fremdbibliothek. Farbe nach Performance im Zeitraum.
 */
import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { formatNumber, type Candle, type ChartRange } from '../../../shared/src/index';

const W = 400;
const H = 220;
const PAD_TOP = 16;
const PAD_BOTTOM = 20;

export interface ScrubPoint {
  candle: Candle;
  index: number;
}

export function PriceChart({
  candles,
  range,
  baseline,
  onScrub,
}: {
  candles: Candle[];
  range: ChartRange;
  /** gestrichelte Linie, z. B. Vortagesschluss bei 1T */
  baseline?: number;
  onScrub: (p: ScrubPoint | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);

  const geo = useMemo(() => {
    const vals = candles.map((c) => c.c);
    if (baseline !== undefined) vals.push(baseline);
    let min = Math.min(...vals);
    let max = Math.max(...vals);
    if (min === max) {
      min -= 1;
      max += 1;
    }
    const pad = (max - min) * 0.08;
    min -= pad;
    max += pad;
    const x = (i: number) => (candles.length === 1 ? W / 2 : (i / (candles.length - 1)) * W);
    const y = (v: number) => PAD_TOP + (1 - (v - min) / (max - min)) * (H - PAD_TOP - PAD_BOTTOM);
    const d = candles.map((c, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(c.c).toFixed(1)}`).join('');
    const hi = candles.reduce((a, c, i) => (c.c > candles[a].c ? i : a), 0);
    const lo = candles.reduce((a, c, i) => (c.c < candles[a].c ? i : a), 0);
    return { x, y, d, hi, lo };
  }, [candles, baseline]);

  const first = baseline ?? candles[0]?.c ?? 0;
  const last = candles[candles.length - 1]?.c ?? 0;
  const color = last >= first ? 'var(--pos)' : 'var(--neg)';

  const pick = (e: PointerEvent) => {
    const rect = ref.current!.getBoundingClientRect();
    const rel = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const i = Math.round(rel * (candles.length - 1));
    setActive(i);
    onScrub({ candle: candles[i], index: i });
  };
  const end = () => {
    setActive(null);
    onScrub(null);
  };

  const labelX = (i: number) => Math.min(W - 24, Math.max(24, geo.x(i)));
  const showMinMax = range !== '1T' && candles.length > 2;

  return (
    <div
      className="chart"
      ref={ref}
      onPointerDown={(e) => {
        (e.target as Element).setPointerCapture?.(e.pointerId);
        pick(e);
      }}
      onPointerMove={(e) => active !== null && pick(e)}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={(e) => e.pointerType === 'mouse' && end()}
      role="img"
      aria-label={`Kursverlauf ${range}: von ${formatNumber(candles[0]?.c ?? 0)} auf ${formatNumber(last)}`}
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
        {baseline !== undefined && <line className="chart-base" x1={0} x2={W} y1={geo.y(baseline)} y2={geo.y(baseline)} vectorEffect="non-scaling-stroke" />}
        <path className="chart-line" d={geo.d} stroke={color} vectorEffect="non-scaling-stroke" opacity={active !== null ? 0.9 : 1} />
        {active !== null && (
          <>
            <line className="chart-cross" x1={geo.x(active)} x2={geo.x(active)} y1={0} y2={H} vectorEffect="non-scaling-stroke" />
            <circle cx={geo.x(active)} cy={geo.y(candles[active].c)} r={4.5} fill={color} stroke="var(--surface)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          </>
        )}
      </svg>
      {showMinMax &&
        active === null &&
        [
          { i: geo.hi, dy: -18 },
          { i: geo.lo, dy: 4 },
        ].map(({ i, dy }) => (
          <span
            key={dy}
            className="chart-label"
            aria-hidden
            style={{ left: `${(labelX(i) / W) * 100}%`, top: `calc(${(geo.y(candles[i].c) / H) * 100}% + ${dy}px)` }}
          >
            {formatNumber(candles[i].c)}
          </span>
        ))}
    </div>
  );
}
