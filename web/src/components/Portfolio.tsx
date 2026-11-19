import { useEffect, useState } from 'react';
import {
  computePortfolio,
  formatMoney,
  formatNumber,
  formatPercent,
  formatPrice,
  type Holding,
  type MarketResult,
} from '../../../shared/src/index';
import { loadPortfolioQuotes } from '../lib/market';
import { updateConfig, updateLocal, useAppState } from '../lib/store';
import { CsvImport } from './CsvImport';
import { useToast } from './ui';

export function Portfolio() {
  const s = useAppState();
  const toast = useToast();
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
    toast(`✅ ${list.length} Positionen gespeichert (nur auf diesem Gerät)`);
  };

  return (
    <>
      <h2>Mein Depot</h2>
      {importing ? (
        <CsvImport onDone={save} onCancel={() => setImporting(false)} />
      ) : holdings.length === 0 ? (
        <div className="card">
          <p>Optional: Importiere eine CSV-Datei aus deinem Broker, um Wert, Gewinn/Verlust und Anteile zu sehen. Die Daten bleiben nur auf diesem Gerät.</p>
          <button className="primary" onClick={() => setImporting(true)}>📄 CSV importieren</button>
        </div>
      ) : (
        <>
          <div className="card">
            <div className="spread">
              <span className="sub">Gesamtwert</span>
              <b style={{ fontSize: 24 }}>{formatMoney(pf.totalValue)}</b>
            </div>
            {pf.totalPlPercent !== null && (
              <div className="spread">
                <span className="sub">Gewinn/Verlust</span>
                <b className={pf.totalPl >= 0 ? 'green-text' : 'red-text'}>
                  {formatMoney(pf.totalPl)} ({formatPercent(pf.totalPlPercent)})
                </b>
              </div>
            )}
            {pf.missingPrices > 0 && <p className="sub small">{pf.missingPrices} Position(en) ohne Kurs (Ticker fehlt oder nicht verfügbar).</p>}
            <p className="sub small">USD-Kurse umgerechnet mit 1 $ = {formatNumber(s.local.usdToEur, 4)} € (Einstellungen).</p>
          </div>
          <div className="scroll-x card" style={{ padding: 8 }}>
            <table className="grid">
              <thead>
                <tr>
                  <th>Position</th>
                  <th className="num">Wert</th>
                  <th className="num">G/V</th>
                  <th className="num">Anteil</th>
                </tr>
              </thead>
              <tbody>
                {pf.positions.map((p) => (
                  <tr key={p.holding.id}>
                    <td>
                      <b>{p.holding.name}</b>
                      <div className="sub small">
                        {formatNumber(p.holding.quantity, p.holding.quantity % 1 ? 4 : 0)} × {p.price !== undefined ? formatPrice(p.price, p.priceCurrency) : '–'}
                        {p.holding.symbol ? ` · ${p.holding.symbol}` : ''}
                      </div>
                      {p.holding.symbol && !s.config.watchlist.some((w) => w.symbol === p.holding.symbol) && (
                        <button
                          className="small"
                          onClick={() => {
                            updateConfig((c) => ({ ...c, watchlist: [...c.watchlist, { symbol: p.holding.symbol!, name: p.holding.name, important: false, ...(p.holding.isin ? { isin: p.holding.isin } : {}) }] }));
                            toast('Zur Watchlist hinzugefügt');
                          }}
                        >
                          + Watchlist
                        </button>
                      )}
                    </td>
                    <td className="num">{p.value !== undefined ? formatMoney(p.value) : '–'}</td>
                    <td className={`num ${p.pl === undefined ? '' : p.pl >= 0 ? 'green-text' : 'red-text'}`}>
                      {p.pl !== undefined ? formatMoney(p.pl) : '–'}
                      <div className="small">{p.plPercent !== undefined ? formatPercent(p.plPercent) : ''}</div>
                    </td>
                    <td className="num">{p.share !== undefined ? `${formatNumber(p.share, 1)} %` : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="row">
            <button onClick={() => setImporting(true)}>📄 Neu importieren</button>
            <button onClick={() => loadPortfolioQuotes(symbols, true).then(setRes)}>↻ Kurse</button>
            <button
              className="danger"
              onClick={() => {
                if (confirm('Alle Bestände von diesem Gerät löschen?')) updateLocal((l) => ({ ...l, holdings: [] }));
              }}
            >
              Bestände löschen
            </button>
          </div>
        </>
      )}
    </>
  );
}
