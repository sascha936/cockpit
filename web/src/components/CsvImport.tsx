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
import { useSnackbar } from './ui';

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
  const toast = useSnackbar();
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
    if (r.mode === 'transaktionen') toast('Käufe und Verkäufe zu Beständen zusammengefasst');
  };

  const findTickers = async () => {
    if (!drafts) return;
    setBusy(true);
    const p = currentProvider();
    if (!p) {
      toast('Für die Suche wird ein API-Key benötigt.');
      setBusy(false);
      return;
    }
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
      await new Promise((r) => setTimeout(r, 1100)); // freundlich zur API (höchstens 60 Abrufe pro Minute)
    }
    setDrafts(next);
    setBusy(false);
    toast(`${found} Kürzel gefunden`);
  };

  const upd = (i: number, patch: Partial<Draft>) => setDrafts((ds) => ds!.map((d, j) => (j === i ? { ...d, ...patch } : d)));

  return (
    <section className="section">
      <div className="section-head">
        <h2 className="section-title">CSV importieren</h2>
        <button className="section-link" onClick={onCancel}>
          Abbrechen
        </button>
      </div>
      <div className="group">
        <label className="field">
          <span className="field-label">1. Datei</span>
          <input id="csvfile" type="file" accept=".csv,.txt,text/csv,text/plain" onChange={(e) => e.target.files?.[0] && loadFile(e.target.files[0])} />
          <span className="field-hint">
            {fileName ? `${fileName}: ${table?.rows.length ?? 0} Zeilen, ${table?.headers.length ?? 0} Spalten` : 'Bestandsliste oder Kauf-/Verkauf-Liste. Die Datei bleibt auf diesem Gerät.'}
          </span>
        </label>
      </div>

      {table && (
        <>
          <p className="section-foot">2. Spalten zuordnen</p>
          <div className="group">
            <div className="row">
              <div className="row-main row-title">Trennzeichen</div>
              <select value={delim ?? ''} onChange={(e) => setDelim(e.target.value as Delimiter)} aria-label="Trennzeichen">
                {DELIMS.map((d) => (
                  <option key={d.l} value={d.v}>{d.l}</option>
                ))}
              </select>
            </div>
            <div className="row">
              <div className="row-main row-title">Zahlenformat</div>
              <select value={effStyle} onChange={(e) => setStyle(e.target.value as DecimalStyle)} aria-label="Zahlenformat">
                <option value="komma">1.234,56</option>
                <option value="punkt">1,234.56</option>
              </select>
            </div>
            {FIELDS.map((f) => (
              <div key={f} className="row">
                <div className="row-main row-title">
                  {FIELD_LABEL[f]}
                  {f === 'quantity' ? ' *' : ''}
                </div>
                <select
                  value={mapping[f] ?? ''}
                  onChange={(e) => setMapping((m) => ({ ...m, [f]: e.target.value === '' ? undefined : Number(e.target.value) }))}
                  aria-label={FIELD_LABEL[f]}
                  style={{ maxWidth: '55%' }}
                >
                  <option value="">nicht vorhanden</option>
                  {table.headers.map((h, i) => (
                    <option key={i} value={i}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 'var(--s3)' }}>
            <button className="btn primary block" onClick={preview}>
              Vorschau
            </button>
          </div>
        </>
      )}

      {errors.length > 0 && (
        <div className="notice" style={{ display: 'block' }}>
          {errors.slice(0, 8).map((e, i) => (
            <div key={i}>
              {e.row ? `Zeile ${e.row}: ` : ''}
              {e.message}
            </div>
          ))}
          {errors.length > 8 && <div>und {errors.length - 8} weitere</div>}
        </div>
      )}

      {drafts && (
        <>
          <p className="section-foot">3. Prüfen und korrigieren</p>
          {drafts.some((d) => !d.symbol && d.isin) && (
            <button className="btn block" onClick={findTickers} disabled={busy} style={{ marginBottom: 'var(--s2)' }}>
              {busy ? 'Suche läuft …' : 'Kürzel zu ISIN suchen'}
            </button>
          )}
          <div className="group scroll-x">
            <table className="data">
              <thead>
                <tr>
                  <th></th>
                  <th>Name</th>
                  <th>Kürzel</th>
                  <th className="r">Stück</th>
                  <th className="r">Einstand</th>
                </tr>
              </thead>
              <tbody>
                {drafts.map((d, i) => (
                  <tr key={d.id}>
                    <td>
                      <input type="checkbox" checked={d.include} onChange={(e) => upd(i, { include: e.target.checked })} aria-label="übernehmen" style={{ width: 20, minHeight: 20 }} />
                    </td>
                    <td>
                      {d.name}
                      <div className="news-meta">{d.isin}</div>
                    </td>
                    <td style={{ minWidth: 96 }}>
                      {d.candidates && d.candidates.length > 1 ? (
                        <select value={d.symbol ?? ''} onChange={(e) => upd(i, { symbol: e.target.value || undefined })} aria-label="Kürzel wählen">
                          <option value="">wählen</option>
                          {d.candidates.map((c) => (
                            <option key={c.symbol} value={c.symbol}>
                              {c.symbol} – {c.description}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input className="input-boxed" value={d.symbol ?? ''} placeholder="z. B. AAPL" onChange={(e) => upd(i, { symbol: e.target.value.toUpperCase() || undefined })} aria-label="Kürzel" />
                      )}
                      {d.candidates && d.candidates.length === 0 && <div className="news-meta">nicht gefunden</div>}
                    </td>
                    <td className="r">
                      <input
                        className="input-boxed num"
                        inputMode="decimal"
                        value={String(d.quantity).replace('.', ',')}
                        onChange={(e) => {
                          const n = Number(e.target.value.replace(',', '.'));
                          if (Number.isFinite(n)) upd(i, { quantity: n });
                        }}
                        style={{ width: 72, textAlign: 'right' }}
                        aria-label="Stück"
                      />
                    </td>
                    <td className="r">
                      <input
                        className="input-boxed num"
                        inputMode="decimal"
                        value={d.avgPrice !== undefined ? String(Math.round(d.avgPrice * 10000) / 10000).replace('.', ',') : ''}
                        onChange={(e) => {
                          const v = e.target.value.trim();
                          const n = Number(v.replace(',', '.'));
                          upd(i, { avgPrice: v === '' ? undefined : Number.isFinite(n) ? n : d.avgPrice });
                        }}
                        style={{ width: 84, textAlign: 'right' }}
                        aria-label="Einstandskurs"
                      />
                      <div className="news-meta">{d.currency}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="group" style={{ marginTop: 'var(--s3)' }}>
            <div className="segmented" style={{ margin: 'var(--s3) var(--s4)' }} role="group" aria-label="Import-Art">
              <button aria-pressed={mode === 'ersetzen'} onClick={() => setMode('ersetzen')}>Bestehende ersetzen</button>
              <button aria-pressed={mode === 'ergaenzen'} onClick={() => setMode('ergaenzen')}>Ergänzen</button>
            </div>
          </div>
          <div style={{ marginTop: 'var(--s3)' }}>
            <button
              className="btn primary block"
              disabled={!drafts.some((d) => d.include)}
              onClick={() => onDone(drafts.filter((d) => d.include).map(({ include: _i, candidates: _c, ...h }) => h), mode)}
            >
              {drafts.filter((d) => d.include).length} Positionen übernehmen
            </button>
          </div>
        </>
      )}
    </section>
  );
}
