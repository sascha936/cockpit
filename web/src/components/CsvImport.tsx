import { useMemo, useState } from 'react';
import {
  FIELD_LABEL,
  guessMapping,
  parseCsv,
  toHoldings,
  type ColumnMapping,
  type CsvTable,
  type DecimalStyle,
  type Delimiter,
  type Field,
  type Holding,
  type SearchResult,
  detectDecimalStyle,
} from '../../../shared/src/index';
import { readFileText } from '../lib/clipboard';
import { currentProvider } from '../lib/market';
import { newId } from '../lib/store';
import { useToast } from './ui';

interface Draft extends Holding {
  include: boolean;
  candidates?: SearchResult[];
}

const FIELDS: Field[] = ['name', 'isin', 'ticker', 'quantity', 'avgPrice', 'totalCost', 'currency', 'type'];
const DELIMS: { v: Delimiter; l: string }[] = [
  { v: ';', l: 'Semikolon ;' },
  { v: ',', l: 'Komma ,' },
  { v: '\t', l: 'Tabulator' },
  { v: '|', l: 'Strich |' },
];

/**
 * CSV-Import in 3 Schritten: Datei → Spalten zuordnen → Vorschau/Korrektur (inkl. ISIN→Ticker).
 * Alles passiert lokal; an die Kurs-API gehen nur ISIN/Ticker für die Suche.
 */
export function CsvImport({ onDone, onCancel }: { onDone: (h: Holding[], mode: 'ersetzen' | 'ergaenzen') => void; onCancel: () => void }) {
  const toast = useToast();
  const [raw, setRaw] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [delim, setDelim] = useState<Delimiter | undefined>();
  const [style, setStyle] = useState<DecimalStyle | undefined>();
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [errors, setErrors] = useState<{ row: number; message: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'ersetzen' | 'ergaenzen'>('ersetzen');

  const table: CsvTable | null = useMemo(() => (raw ? parseCsv(raw, delim) : null), [raw, delim]);
  const effStyle = style ?? (table ? detectDecimalStyle(table) : 'komma');

  const loadFile = async (f: File) => {
    const text = await readFileText(f);
    setRaw(text);
    setFileName(f.name);
    setDrafts(null);
    const t = parseCsv(text);
    setDelim(t.delimiter);
    setMapping(guessMapping(t));
  };

  const preview = () => {
    if (!table) return;
    const r = toHoldings(table, mapping, effStyle);
    setErrors(r.errors);
    setDrafts(
      r.holdings.map((h) => ({
        id: newId(),
        name: h.name,
        isin: h.isin,
        symbol: h.ticker,
        quantity: h.quantity,
        avgPrice: h.avgPrice,
        currency: h.currency ?? 'EUR',
        include: true,
      })),
    );
    if (r.mode === 'transaktionen') toast('Käufe/Verkäufe erkannt – zu Beständen zusammengefasst');
  };

  const findTickers = async () => {
    if (!drafts) return;
    setBusy(true);
    const p = currentProvider();
    const next = [...drafts];
    let found = 0;
    for (let i = 0; i < next.length; i++) {
      const d = next[i];
      if (d.symbol || !d.isin) continue;
      try {
        const res = (await p.search(d.isin)).slice(0, 5);
        next[i] = { ...d, candidates: res, symbol: res.length === 1 ? res[0].symbol : d.symbol };
        if (res.length === 1) found++;
      } catch (e) {
        toast((e as Error).message);
        break;
      }
      setDrafts([...next]);
      await new Promise((r) => setTimeout(r, p.name === 'mock' ? 0 : 1100)); // freundlich zur API (≤ 60/Min.)
    }
    setDrafts(next);
    setBusy(false);
    toast(`${found} Ticker automatisch gefunden. Bitte Rest auswählen oder eintippen.`);
  };

  const upd = (i: number, patch: Partial<Draft>) => setDrafts((ds) => ds!.map((d, j) => (j === i ? { ...d, ...patch } : d)));

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Bestände aus CSV importieren</h3>
      <p className="sub small">Die Datei bleibt auf deinem Gerät. Unterstützt: Bestandslisten und Kauf-/Verkauf-Listen (z. B. Trade Republic, Scalable, comdirect, eigene Tabellen).</p>

      <label htmlFor="csvfile">1. Datei wählen</label>
      <input id="csvfile" type="file" accept=".csv,.txt,text/csv,text/plain" onChange={(e) => e.target.files?.[0] && loadFile(e.target.files[0])} />
      {fileName && <p className="sub small">{fileName}: {table?.rows.length ?? 0} Zeilen, {table?.headers.length ?? 0} Spalten</p>}

      {table && (
        <>
          <label>2. Spalten zuordnen</label>
          <div className="row">
            <select value={delim ?? ''} onChange={(e) => setDelim(e.target.value as Delimiter)} aria-label="Trennzeichen" style={{ flex: 1 }}>
              {DELIMS.map((d) => (
                <option key={d.l} value={d.v}>Trennzeichen: {d.l}</option>
              ))}
            </select>
            <select value={effStyle} onChange={(e) => setStyle(e.target.value as DecimalStyle)} aria-label="Zahlenformat" style={{ flex: 1 }}>
              <option value="komma">Zahlen: 1.234,56</option>
              <option value="punkt">Zahlen: 1,234.56</option>
            </select>
          </div>
          {FIELDS.map((f) => (
            <div key={f} className="row" style={{ marginTop: 6 }}>
              <span className="grow small" style={{ fontWeight: 600 }}>
                {FIELD_LABEL[f]}
                {f === 'quantity' ? ' *' : ''}
              </span>
              <select
                style={{ flex: 1.3 }}
                value={mapping[f] ?? ''}
                onChange={(e) => setMapping((m) => ({ ...m, [f]: e.target.value === '' ? undefined : Number(e.target.value) }))}
                aria-label={FIELD_LABEL[f]}
              >
                <option value="">– nicht vorhanden –</option>
                {table.headers.map((h, i) => (
                  <option key={i} value={i}>
                    {h} {table.rows[0]?.[i] ? `(z. B. ${table.rows[0][i].slice(0, 18)})` : ''}
                  </option>
                ))}
              </select>
            </div>
          ))}
          <button className="primary" style={{ marginTop: 12, width: '100%' }} onClick={preview}>
            Vorschau anzeigen
          </button>
        </>
      )}

      {errors.length > 0 && (
        <div className="card warn small">
          {errors.slice(0, 8).map((e, i) => (
            <div key={i}>{e.row ? `Zeile ${e.row}: ` : ''}{e.message}</div>
          ))}
          {errors.length > 8 && <div>… und {errors.length - 8} weitere</div>}
        </div>
      )}

      {drafts && (
        <>
          <label>3. Prüfen und korrigieren</label>
          {drafts.some((d) => !d.symbol && d.isin) && (
            <button onClick={findTickers} disabled={busy} style={{ width: '100%' }}>
              {busy ? 'Suche läuft …' : '🔎 Ticker zu ISIN automatisch suchen'}
            </button>
          )}
          <div className="scroll-x">
            <table className="grid">
              <thead>
                <tr>
                  <th>✓</th>
                  <th>Name / ISIN</th>
                  <th>Ticker</th>
                  <th className="num">Stück</th>
                  <th className="num">Einstand</th>
                </tr>
              </thead>
              <tbody>
                {drafts.map((d, i) => (
                  <tr key={d.id}>
                    <td><input type="checkbox" checked={d.include} onChange={(e) => upd(i, { include: e.target.checked })} aria-label="übernehmen" /></td>
                    <td>
                      {d.name}
                      <div className="sub small">{d.isin}</div>
                    </td>
                    <td style={{ minWidth: 110 }}>
                      {d.candidates && d.candidates.length > 1 ? (
                        <select value={d.symbol ?? ''} onChange={(e) => upd(i, { symbol: e.target.value || undefined })} aria-label="Ticker wählen">
                          <option value="">wählen …</option>
                          {d.candidates.map((c) => (
                            <option key={c.symbol} value={c.symbol}>{c.symbol} – {c.description}</option>
                          ))}
                        </select>
                      ) : (
                        <input value={d.symbol ?? ''} placeholder="z. B. AAPL" onChange={(e) => upd(i, { symbol: e.target.value.toUpperCase() || undefined })} aria-label="Ticker" />
                      )}
                      {d.candidates && d.candidates.length === 0 && <div className="sub small">nicht gefunden</div>}
                    </td>
                    <td className="num">
                      <input inputMode="decimal" value={String(d.quantity).replace('.', ',')} onChange={(e) => { const n = Number(e.target.value.replace(',', '.')); if (Number.isFinite(n)) upd(i, { quantity: n }); }} style={{ width: 80 }} aria-label="Stück" />
                    </td>
                    <td className="num">
                      <input inputMode="decimal" value={d.avgPrice !== undefined ? String(Math.round(d.avgPrice * 10000) / 10000).replace('.', ',') : ''} onChange={(e) => { const v = e.target.value.trim(); const n = Number(v.replace(',', '.')); upd(i, { avgPrice: v === '' ? undefined : Number.isFinite(n) ? n : d.avgPrice }); }} style={{ width: 90 }} aria-label="Einstandskurs" />
                      <div className="sub small">{d.currency}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <label className="inline"><input type="radio" name="m" checked={mode === 'ersetzen'} onChange={() => setMode('ersetzen')} style={{ width: 22, minHeight: 0 }} /> Bisherige Bestände ersetzen</label>
          <label className="inline"><input type="radio" name="m" checked={mode === 'ergaenzen'} onChange={() => setMode('ergaenzen')} style={{ width: 22, minHeight: 0 }} /> Ergänzen</label>
          <button
            className="primary"
            style={{ width: '100%', marginTop: 8 }}
            disabled={!drafts.some((d) => d.include)}
            onClick={() => onDone(drafts.filter((d) => d.include).map(({ include: _i, candidates: _c, ...h }) => h), mode)}
          >
            {drafts.filter((d) => d.include).length} Positionen übernehmen
          </button>
        </>
      )}
      <button style={{ width: '100%', marginTop: 8 }} onClick={onCancel}>Abbrechen</button>
    </div>
  );
}
