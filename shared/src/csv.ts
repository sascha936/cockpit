/**
 * Flexibler CSV-Import für Depot-Bestände (z. B. Trade Republic, Scalable, comdirect, eigene Listen).
 * Läuft komplett lokal.
 */

export type Delimiter = ',' | ';' | '\t' | '|';
export type DecimalStyle = 'komma' | 'punkt';

export interface CsvTable {
  delimiter: Delimiter;
  headers: string[];
  rows: string[][];
}

/** Trennzeichen raten: das Zeichen, das in den ersten Zeilen am gleichmäßigsten vorkommt. */
export function detectDelimiter(text: string): Delimiter {
  const lines = text.split(/\r?\n/).filter((l) => l.trim()).slice(0, 10);
  const cands: Delimiter[] = [';', '\t', ',', '|'];
  let best: Delimiter = ',';
  let bestScore = -1;
  for (const d of cands) {
    const counts = lines.map((l) => splitLine(l, d).length - 1);
    if (!counts.length || counts[0] === 0) continue;
    const consistent = counts.filter((c) => c === counts[0]).length;
    const score = consistent * 100 + counts[0];
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return best;
}

function splitLine(line: string, d: string): string[] {
  return parseRows(line, d)[0] ?? [];
}

/** RFC-4180-artiges Parsen inkl. Anführungszeichen, "" und Zeilenumbrüchen in Feldern. */
export function parseRows(text: string, d: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQ = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQ) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQ = false;
      } else field += ch;
    } else if (ch === '"' && field.trim() === '') {
      inQ = true;
      field = '';
    } else if (ch === d) {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c !== ''));
}

export function parseCsv(text: string, delimiter?: Delimiter): CsvTable {
  const clean = text.replace(/^\uFEFF/, '');
  const d = delimiter ?? detectDelimiter(clean);
  let rows = parseRows(clean, d);
  // "sep=;"-Zeile (Excel) überspringen
  if (rows.length && /^sep=/i.test(rows[0][0] ?? '')) rows = rows.slice(1);
  // Kopfzeile = erste Zeile mit mind. 2 nicht-numerischen Feldern
  let h = 0;
  while (h < rows.length - 1 && rows[h].filter((c) => c && !/^[-+\d.,\s%€$]+$/.test(c)).length < 2) h++;
  const headers = (rows[h] ?? []).map((x, i) => x || `Spalte ${i + 1}`);
  const width = headers.length;
  const body = rows.slice(h + 1).map((r) => {
    const x = r.slice(0, width);
    while (x.length < width) x.push('');
    return x;
  });
  return { delimiter: d, headers, rows: body };
}

/** Zahl lesen: "1.234,56", "1,234.56", "12,5", "-3", "1 234,5 €", "(12,50)" */
export function parseNumber(raw: string, style?: DecimalStyle): number | null {
  if (raw === undefined || raw === null) return null;
  let s = String(raw).trim();
  if (!s) return null;
  let neg = false;
  if (/^\(.*\)$/.test(s)) {
    neg = true;
    s = s.slice(1, -1);
  }
  s = s.replace(/[€$£%]|EUR|USD|CHF|GBP|Stk\.?|St\.?/gi, '').replace(/[\s\u00a0']/g, '');
  if (s.startsWith('-')) {
    neg = !neg;
    s = s.slice(1);
  } else if (s.startsWith('+')) s = s.slice(1);
  if (!/^[\d.,]+$/.test(s)) return null;
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  let st = style;
  if (lastComma >= 0 && lastDot >= 0) st = lastComma > lastDot ? 'komma' : 'punkt';
  else if (!st) {
    if (lastComma >= 0) st = /^\d{1,3}(,\d{3})+$/.test(s) ? 'punkt' : 'komma';
    else if (lastDot >= 0) st = /^\d{1,3}(\.\d{3})+$/.test(s) && s.split('.').length > 2 ? 'komma' : 'punkt';
    else st = 'punkt';
  }
  const norm = st === 'komma' ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  if ((norm.match(/\./g) ?? []).length > 1) return null;
  const n = Number(norm);
  return Number.isFinite(n) ? (neg ? -n : n) : null;
}

/** Dezimalstil einer Tabelle erkennen (anhand der Zahlenwerte). */
export function detectDecimalStyle(table: CsvTable): DecimalStyle {
  let komma = 0;
  let punkt = 0;
  for (const r of table.rows.slice(0, 50))
    for (const c of r) {
      if (/^-?[\d.]*\d,\d{1,4}$/.test(c.replace(/[\s€$%]|EUR|USD/g, ''))) komma++;
      else if (/^-?[\d,]*\d\.\d{1,4}$/.test(c.replace(/[\s€$%]|EUR|USD/g, ''))) punkt++;
    }
  if (komma === punkt) return table.delimiter === ';' ? 'komma' : 'punkt';
  return komma > punkt ? 'komma' : 'punkt';
}

export type Field = 'name' | 'isin' | 'ticker' | 'quantity' | 'avgPrice' | 'totalCost' | 'currency' | 'type';

export type ColumnMapping = Partial<Record<Field, number>>;

export const FIELD_LABEL: Record<Field, string> = {
  name: 'Name',
  isin: 'ISIN',
  ticker: 'Ticker/Kürzel',
  quantity: 'Stückzahl',
  avgPrice: 'Einstandskurs (pro Stück)',
  totalCost: 'Einstandswert (gesamt)',
  currency: 'Währung',
  type: 'Art (Kauf/Verkauf)',
};

const SYNONYMS: Record<Field, string[]> = {
  name: ['name', 'wertpapier', 'bezeichnung', 'titel', 'instrument', 'security', 'asset', 'produkt', 'description', 'wertpapiername'],
  isin: ['isin'],
  ticker: ['ticker', 'symbol', 'kuerzel', 'kürzel', 'wkn/ticker'],
  quantity: ['stueck', 'stück', 'stk', 'anzahl', 'menge', 'quantity', 'shares', 'bestand', 'nominale', 'units', 'qty', 'stückzahl'],
  avgPrice: ['einstandskurs', 'kaufkurs', 'durchschnittskurs', 'avg', 'average', 'kurs', 'preis', 'price', 'einstandspreis', 'buy in', 'buyin', 'cost basis per share', 'einstand/stk'],
  totalCost: ['einstandswert', 'kaufwert', 'investiert', 'betrag', 'amount', 'cost basis', 'total cost', 'gesamtkosten', 'einstand'],
  currency: ['waehrung', 'währung', 'currency', 'whg'],
  type: ['typ', 'type', 'art', 'transaktion', 'transaction', 'vorgang', 'buchungsart'],
};

function normHeader(h: string): string {
  return h.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/[_\-()]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Spalten automatisch zuordnen (Kopfzeile + Inhalt). */
export function guessMapping(table: CsvTable): ColumnMapping {
  const m: ColumnMapping = {};
  const used = new Set<number>();
  const headers = table.headers.map(normHeader);
  const order: Field[] = ['isin', 'ticker', 'currency', 'type', 'quantity', 'avgPrice', 'totalCost', 'name'];
  for (const f of order) {
    const syns = SYNONYMS[f].map(normHeader);
    // exakte Treffer zuerst, dann "beginnt mit", dann "enthält"
    const tests: ((h: string, s: string) => boolean)[] = [
      (h, s) => h === s,
      (h, s) => h.startsWith(s + ' ') || h.startsWith(s),
      (h, s) => h.includes(s),
    ];
    outer: for (const t of tests)
      for (const s of syns)
        for (let i = 0; i < headers.length; i++) {
          if (used.has(i)) continue;
          // "Kurswert", "aktueller Kurs", "Marktwert" sind KEIN Einstand; "Bestandswert" keine Stückzahl
          if ((f === 'avgPrice' || f === 'quantity') && /wert|value|aktuell|current|markt|letzt|last/.test(headers[i])) continue;
          if (f === 'totalCost' && /aktuell|current|markt/.test(headers[i])) continue;
          if (t(headers[i], s)) {
            m[f] = i;
            used.add(i);
            break outer;
          }
        }
  }
  // ISIN über den Inhalt finden, falls Kopfzeile unklar
  if (m.isin === undefined) {
    for (let i = 0; i < table.headers.length; i++) {
      if (used.has(i)) continue;
      const vals = table.rows.slice(0, 20).map((r) => r[i]).filter(Boolean);
      if (vals.length && vals.every((v) => /^[A-Z]{2}[A-Z0-9]{9}\d$/.test(v.toUpperCase()))) {
        m.isin = i;
        used.add(i);
        break;
      }
    }
  }
  return m;
}

export interface ParsedHolding {
  /** Zeilennummer(n) in der Datei (1 = erste Datenzeile) */
  rows: number[];
  name: string;
  isin?: string;
  ticker?: string;
  quantity: number;
  /** Einstand pro Stück */
  avgPrice?: number;
  currency?: string;
}

export interface CsvImportResult {
  holdings: ParsedHolding[];
  errors: { row: number; message: string }[];
  /** 'transaktionen', wenn Käufe/Verkäufe zusammengefasst wurden */
  mode: 'bestand' | 'transaktionen';
}

const BUY = /kauf|buy|sparplan|savings|einbuchung|zugang|purchase/i;
const SELL = /verkauf|sell|ausbuchung|abgang|sale/i;

/**
 * Tabellenzeilen anhand der Zuordnung in Positionen umwandeln.
 * Hat die Datei eine Spalte "Art" mit Kauf/Verkauf, werden Transaktionen pro Wertpapier zusammengefasst.
 */
export function toHoldings(table: CsvTable, mapping: ColumnMapping, style?: DecimalStyle): CsvImportResult {
  const ds = style ?? detectDecimalStyle(table);
  const errors: CsvImportResult['errors'] = [];
  if (mapping.quantity === undefined) {
    return { holdings: [], errors: [{ row: 0, message: 'Bitte die Spalte „Stückzahl“ zuordnen.' }], mode: 'bestand' };
  }
  if (mapping.name === undefined && mapping.isin === undefined && mapping.ticker === undefined) {
    return { holdings: [], errors: [{ row: 0, message: 'Bitte Name, ISIN oder Ticker zuordnen.' }], mode: 'bestand' };
  }
  const get = (r: string[], f: Field) => (mapping[f] !== undefined ? (r[mapping[f]!] ?? '').trim() : '');
  const isTx =
    mapping.type !== undefined && table.rows.some((r) => BUY.test(get(r, 'type')) || SELL.test(get(r, 'type')));

  const map = new Map<string, ParsedHolding & { cost: number; boughtQty: number }>();
  const list: ParsedHolding[] = [];

  table.rows.forEach((r, idx) => {
    const rowNo = idx + 1;
    const name = get(r, 'name');
    const isinRaw = get(r, 'isin').toUpperCase().replace(/\s/g, '');
    const isin = /^[A-Z]{2}[A-Z0-9]{9}\d$/.test(isinRaw) ? isinRaw : undefined;
    const ticker = get(r, 'ticker').toUpperCase() || undefined;
    if (!name && !isin && !ticker) {
      // Summen-/Leerzeilen still überspringen
      return;
    }
    if (/^(summe|gesamt|total)\b/i.test(name)) return;
    let qty = parseNumber(get(r, 'quantity'), ds);
    if (qty === null) {
      errors.push({ row: rowNo, message: `Stückzahl „${get(r, 'quantity')}“ ist keine Zahl` });
      return;
    }
    let avg = parseNumber(get(r, 'avgPrice'), ds) ?? undefined;
    const total = parseNumber(get(r, 'totalCost'), ds);
    if (avg === undefined && total !== null && qty !== 0) avg = Math.abs(total) / Math.abs(qty);
    const currency = get(r, 'currency').toUpperCase() || undefined;
    const label = name || ticker || isin!;

    if (isTx) {
      const t = get(r, 'type');
      const sell = SELL.test(t); // zuerst: "Verkauf" enthält "kauf"
      const buy = !sell && BUY.test(t);
      if (!buy && !sell) return; // Dividenden, Gebühren usw. ignorieren
      qty = Math.abs(qty);
      const key = isin ?? ticker ?? name.toLowerCase();
      const h = map.get(key) ?? { rows: [], name: label, isin, ticker, quantity: 0, currency, cost: 0, boughtQty: 0 };
      h.rows.push(rowNo);
      if (buy) {
        h.quantity += qty;
        if (avg !== undefined) {
          h.cost += avg * qty;
          h.boughtQty += qty;
        }
      } else h.quantity -= qty;
      map.set(key, h);
      return;
    }
    if (qty <= 0) {
      errors.push({ row: rowNo, message: `${label}: Stückzahl ${qty} – übersprungen` });
      return;
    }
    list.push({ rows: [rowNo], name: label, isin, ticker, quantity: qty, ...(avg !== undefined ? { avgPrice: avg } : {}), ...(currency ? { currency } : {}) });
  });

  if (isTx) {
    for (const h of map.values()) {
      const q = Math.round(h.quantity * 1e6) / 1e6;
      if (q <= 0) continue; // komplett verkauft
      const { cost, boughtQty, ...rest } = h;
      list.push({ ...rest, quantity: q, ...(boughtQty > 0 ? { avgPrice: cost / boughtQty } : {}) });
    }
  }
  return { holdings: list, errors, mode: isTx ? 'transaktionen' : 'bestand' };
}

// ---------- Portfolio-Berechnung ----------

export interface Holding {
  id: string;
  name: string;
  isin?: string;
  /** Kürzel der Daten-API (nach ISIN-Zuordnung) */
  symbol?: string;
  quantity: number;
  avgPrice?: number;
  /** Währung des Einstands (Standard EUR) */
  currency: string;
}

export interface PositionView {
  holding: Holding;
  price?: number;
  priceCurrency?: string;
  /** Wert in Depotwährung (EUR) */
  value?: number;
  cost?: number;
  pl?: number;
  plPercent?: number;
  share?: number;
}

export interface PortfolioView {
  positions: PositionView[];
  totalValue: number;
  totalCost: number;
  totalPl: number;
  totalPlPercent: number | null;
  missingPrices: number;
}

/**
 * Wert, Gewinn/Verlust und Anteil berechnen. Kurse in USD werden mit `usdToEur` umgerechnet,
 * wenn die Depotwährung EUR ist.
 */
export function computePortfolio(
  holdings: Holding[],
  prices: Record<string, { price: number; currency?: string } | undefined>,
  opts: { baseCurrency?: string; usdToEur?: number } = {},
): PortfolioView {
  const base = (opts.baseCurrency ?? 'EUR').toUpperCase();
  const fx = (amount: number, from: string): number | undefined => {
    const f = from.toUpperCase();
    if (f === base) return amount;
    if (f === 'USD' && base === 'EUR' && opts.usdToEur) return amount * opts.usdToEur;
    if (f === 'EUR' && base === 'USD' && opts.usdToEur) return amount / opts.usdToEur;
    return undefined;
  };
  const positions: PositionView[] = holdings.map((h) => {
    const p = h.symbol ? prices[h.symbol] : undefined;
    const pv: PositionView = { holding: h };
    if (p && Number.isFinite(p.price)) {
      pv.price = p.price;
      pv.priceCurrency = p.currency ?? 'USD';
      pv.value = fx(p.price * h.quantity, pv.priceCurrency);
    }
    if (h.avgPrice !== undefined) pv.cost = fx(h.avgPrice * h.quantity, h.currency || base);
    if (pv.value !== undefined && pv.cost !== undefined) {
      pv.pl = pv.value - pv.cost;
      pv.plPercent = pv.cost ? (pv.pl / pv.cost) * 100 : undefined;
    }
    return pv;
  });
  const totalValue = positions.reduce((s, p) => s + (p.value ?? 0), 0);
  for (const p of positions) if (p.value !== undefined && totalValue > 0) p.share = (p.value / totalValue) * 100;
  const withBoth = positions.filter((p) => p.value !== undefined && p.cost !== undefined);
  const totalCost = withBoth.reduce((s, p) => s + p.cost!, 0);
  const totalPl = withBoth.reduce((s, p) => s + p.pl!, 0);
  return {
    positions: positions.sort((a, b) => (b.value ?? -1) - (a.value ?? -1)),
    totalValue,
    totalCost,
    totalPl,
    totalPlPercent: totalCost ? (totalPl / totalCost) * 100 : null,
    missingPrices: positions.filter((p) => p.value === undefined).length,
  };
}
