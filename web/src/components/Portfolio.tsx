import { useEffect, useState } from 'react';
import { FileUp, RefreshCw } from 'lucide-react';
import { computePortfolio, formatMoney, formatNumber, formatPercent, formatPrice, type Holding, type MarketResult } from '../../../shared/src/index';
import { loadPortfolioQuotes } from '../lib/market';
import { updateConfig, updateLocal, useAppState } from '../lib/store';
import { CsvImport } from './CsvImport';
import { changeClass, Empty, Section, useSnackbar } from './ui';

export function Portfolio() {
  const s = useAppState();
  const snack = useSnackbar();
  const [importing, setImporting] = useState(false);
  const [res, setRes] = useState<MarketResult | null>(null);
  const holdings = s.local.holdings;
  const symbols = [...new Set(holdings.map((h) => h.symbol).filter((x): x is string => !!x))];
  const key = symbols.join(',');

  useEffect(() => {
    if (!symbols.length) return;
    loadPortfolioQuotes(symbols).then(setRes).catch(() => {});
  }, [key, s.config.stocks.provider, s.secrets.apiKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const pf = computePortfolio(holdings, res?.quotes ?? {}, { baseCurrency: 'EUR', usdToEur: s.local.usdToEur });

  const save = (list: Holding[], mode: 'ersetzen' | 'ergaenzen') => {
    updateLocal((l) => ({ ...l, holdings: mode === 'ersetzen' ? list : [...l.holdings, ...list] }));
    setImporting(false);
    snack(list.length === 1 ? '1 Position gespeichert' : `${list.length} Positionen gespeichert`);
  };

  if (importing) return <CsvImport onDone={save} onCancel={() => setImporting(false)} />;

  if (!holdings.length)
    return (
      <Section title="Depot">
        <Empty title="Kein Depot hinterlegt" text="Optional: CSV-Export des Brokers importieren, um Wert, Gewinn/Verlust und Anteile zu sehen. Die Daten bleiben auf diesem Gerät.">
          <button className="btn" onClick={() => setImporting(true)}>
            <FileUp size={18} strokeWidth={1.75} aria-hidden />
            CSV importieren
          </button>
        </Empty>
      </Section>
    );

  return (
    <>
      <Section
        title="Depot"
        action={
          <button className="section-link" onClick={() => setImporting(true)}>
            Importieren
          </button>
        }
        foot={`USD-Kurse umgerechnet mit 1 $ = ${formatNumber(s.local.usdToEur, 4)} €.${pf.missingPrices ? ` ${pf.missingPrices} Position(en) ohne Kurs.` : ''}`}
      >
        <div className="row">
          <div className="row-main">
            <div className="row-sub" style={{ marginTop: 0 }}>Gesamtwert</div>
            <div className="price-big" style={{ fontSize: 28, lineHeight: '34px' }}>{formatMoney(pf.totalValue)}</div>
            {pf.totalPlPercent !== null && (
              <div className={`quote-change ${changeClass(pf.totalPl)}`}>
                {formatMoney(pf.totalPl)} ({formatPercent(pf.totalPlPercent)})
              </div>
            )}
          </div>
          <button className="icon-btn" aria-label="Depotkurse aktualisieren" onClick={() => loadPortfolioQuotes(symbols, true).then(setRes)}>
            <RefreshCw size={20} strokeWidth={1.75} />
          </button>
        </div>
        <div className="scroll-x">
          <table className="data">
            <thead>
              <tr>
                <th>Position</th>
                <th className="r">Wert</th>
                <th className="r">G/V</th>
                <th className="r">Anteil</th>
              </tr>
            </thead>
            <tbody>
              {pf.positions.map((p) => (
                <tr key={p.holding.id}>
                  <td>
                    <div>{p.holding.name}</div>
                    <div className="news-meta">
                      {formatNumber(p.holding.quantity, p.holding.quantity % 1 ? 4 : 0)} × {p.price !== undefined ? formatPrice(p.price, p.priceCurrency) : '–'}
                      {p.holding.symbol ? ` · ${p.holding.symbol}` : ''}
                    </div>
                    {p.holding.symbol && !s.config.watchlist.some((w) => w.symbol === p.holding.symbol) && (
                      <button
                        className="section-link"
                        style={{ fontSize: 'var(--fs-footnote)', marginTop: 4 }}
                        onClick={() => {
                          updateConfig((c) => ({ ...c, watchlist: [...c.watchlist, { symbol: p.holding.symbol!, name: p.holding.name, important: false, ...(p.holding.isin ? { isin: p.holding.isin } : {}) }] }));
                          snack('Zur Watchlist hinzugefügt');
                        }}
                      >
                        Zur Watchlist
                      </button>
                    )}
                  </td>
                  <td className="r">{p.value !== undefined ? formatMoney(p.value) : '–'}</td>
                  <td className={`r ${changeClass(p.pl)}`}>
                    {p.pl !== undefined ? formatMoney(p.pl) : '–'}
                    <div className="news-meta" style={{ color: 'inherit' }}>{p.plPercent !== undefined ? formatPercent(p.plPercent) : ''}</div>
                  </td>
                  <td className="r">{p.share !== undefined ? `${formatNumber(p.share, 1)} %` : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <div style={{ padding: 'var(--s2) var(--s1) 0' }}>
        <button
          className="btn plain destructive"
          onClick={() => {
            if (confirm('Alle Depotpositionen von diesem Gerät löschen?')) updateLocal((l) => ({ ...l, holdings: [] }));
          }}
        >
          Depot löschen
        </button>
      </div>
    </>
  );
}
