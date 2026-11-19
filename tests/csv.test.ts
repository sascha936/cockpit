import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  computePortfolio, detectDelimiter, guessMapping, parseCsv, parseNumber, toHoldings,
} from '../shared/src/csv';
import { isValidIsin } from '../shared/src/stocks';

const fx = (n: string) => readFileSync(join(__dirname, 'fixtures/csv', n), 'utf8');

describe('Zahlen lesen', () => {
  it.each([
    ['1.234,56', 1234.56],
    ['1,234.56', 1234.56],
    ['12,5', 12.5],
    ['0.5', 0.5],
    ['-3', -3],
    ['1 234,50 €', 1234.5],
    ['(12,50)', -12.5],
    ['+7', 7],
    ['1.000.000', 1000000],
    ['1,000', 1000],
    ['12 Stk.', 12],
  ])('%s → %s', (s, n) => {
    expect(parseNumber(s)).toBeCloseTo(n as number, 6);
  });
  it('mit Stil-Vorgabe', () => {
    expect(parseNumber('1,000', 'komma')).toBe(1);
    expect(parseNumber('1.000', 'komma')).toBe(1000);
    expect(parseNumber('1.000', 'punkt')).toBe(1);
  });
  it('ungültig → null', () => {
    expect(parseNumber('abc')).toBeNull();
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('1.2.3', 'punkt')).toBeNull();
  });
});

describe('CSV-Parser', () => {
  it('erkennt Trennzeichen', () => {
    expect(detectDelimiter('a;b;c\n1;2;3')).toBe(';');
    expect(detectDelimiter('a,b,c\n1,2,3')).toBe(',');
    expect(detectDelimiter('a\tb\n1\t2')).toBe('\t');
  });

  it('Trade-Republic-ähnlicher Bestand (Semikolon, deutsche Zahlen)', () => {
    const t = parseCsv(fx('trade-republic-bestand.csv'));
    expect(t.delimiter).toBe(';');
    const m = guessMapping(t);
    expect(t.headers[m.name!]).toBe('Name');
    expect(t.headers[m.isin!]).toBe('ISIN');
    expect(t.headers[m.quantity!]).toBe('Stück');
    expect(t.headers[m.avgPrice!]).toBe('Einstandskurs');
    expect(t.headers[m.currency!]).toBe('Währung');
    const r = toHoldings(t, m);
    expect(r.mode).toBe('bestand');
    expect(r.holdings).toHaveLength(4);
    expect(r.holdings[0]).toMatchObject({ name: 'Apple Inc.', isin: 'US0378331005', quantity: 12.5, avgPrice: 145.3, currency: 'EUR' });
    expect(r.holdings[1].name).toBe('NVIDIA Corp.');
  });

  it('Englisch mit Komma, Anführungszeichen und Tausendertrennern', () => {
    const t = parseCsv(fx('englisch-komma.csv'));
    const m = guessMapping(t);
    expect(t.headers[m.ticker!]).toBe('Symbol');
    expect(t.headers[m.avgPrice!]).toBe('Average Price');
    const r = toHoldings(t, m);
    expect(r.holdings).toHaveLength(2);
    expect(r.holdings[0]).toMatchObject({ name: 'Apple Inc., Cupertino', ticker: 'AAPL', quantity: 10, avgPrice: 1050.25 });
    expect(r.holdings[1].quantity).toBe(3.5);
    expect(r.errors).toHaveLength(1); // TSLA mit 0 Stück
  });

  it('Transaktionen werden zu Beständen zusammengefasst', () => {
    const t = parseCsv(fx('transaktionen.csv'));
    const m = guessMapping(t);
    expect(t.headers[m.type!]).toBe('Typ');
    expect(t.headers[m.name!]).toBe('Wertpapier');
    const r = toHoldings(t, m);
    expect(r.mode).toBe('transaktionen');
    expect(r.holdings).toHaveLength(1); // Tesla komplett verkauft
    const a = r.holdings[0];
    expect(a.quantity).toBe(8);
    expect(a.avgPrice!).toBeCloseTo((10 * 150 + 2 * 160) / 12, 6);
  });

  it('Tabulator, BOM, CRLF, Summenzeile, Einstandswert gesamt', () => {
    const t = parseCsv(fx('tab-bom-summe.csv'));
    expect(t.delimiter).toBe('\t');
    expect(t.headers[0]).toBe('Wertpapier');
    const m = guessMapping(t);
    expect(t.headers[m.ticker!]).toBe('WKN/Ticker');
    expect(t.headers[m.totalCost!]).toBe('Einstandswert');
    const r = toHoldings(t, m);
    expect(r.holdings.map((h) => h.ticker)).toEqual(['MSFT', 'AMZN']);
    expect(r.holdings[0].avgPrice).toBe(300);
    expect(r.holdings[1].quantity).toBe(1.5);
    expect(r.holdings[1].avgPrice).toBeCloseTo(180.2, 6);
  });

  it('Excel "sep="-Zeile und fehlerhafte Zahl', () => {
    const t = parseCsv(fx('excel-sep.csv'));
    expect(t.headers).toEqual(['Bezeichnung', 'Ticker', 'Menge', 'Kaufkurs']);
    const r = toHoldings(t, guessMapping(t));
    expect(r.holdings).toHaveLength(1);
    expect(r.holdings[0].quantity).toBe(1000);
    expect(r.errors[0].message).toMatch(/abc/);
  });

  it('fehlende Zuordnung wird erklärt', () => {
    const t = parseCsv('A;B\nx;1');
    expect(toHoldings(t, {}).errors[0].message).toMatch(/Stückzahl/);
    expect(toHoldings(t, { quantity: 1 }).errors[0].message).toMatch(/Name, ISIN oder Ticker/);
  });

  it('ISIN-Prüfziffer', () => {
    expect(isValidIsin('US0378331005')).toBe(true);
    expect(isValidIsin('DE0007164600')).toBe(true);
    expect(isValidIsin('US0378331006')).toBe(false);
    expect(isValidIsin('XX00')).toBe(false);
  });
});

describe('Portfolio', () => {
  it('Wert, G/V und Anteil mit Umrechnung USD→EUR', () => {
    const p = computePortfolio(
      [
        { id: '1', name: 'Apple', symbol: 'AAPL', quantity: 10, avgPrice: 150, currency: 'EUR' },
        { id: '2', name: 'Euro-Aktie', symbol: 'X.DE', quantity: 5, avgPrice: 100, currency: 'EUR' },
        { id: '3', name: 'Ohne Kurs', quantity: 1, avgPrice: 10, currency: 'EUR' },
      ],
      { AAPL: { price: 200, currency: 'USD' }, 'X.DE': { price: 80, currency: 'EUR' } },
      { usdToEur: 0.9 },
    );
    const apple = p.positions.find((x) => x.holding.id === '1')!;
    expect(apple.value).toBeCloseTo(1800);
    expect(apple.pl).toBeCloseTo(300);
    expect(apple.plPercent).toBeCloseTo(20);
    expect(p.totalValue).toBeCloseTo(2200);
    expect(apple.share).toBeCloseTo((1800 / 2200) * 100);
    expect(p.totalPl).toBeCloseTo(200);
    expect(p.missingPrices).toBe(1);
    expect(p.positions[0].holding.id).toBe('1');
  });
  it('ohne Wechselkurs bleibt USD-Wert offen', () => {
    const p = computePortfolio([{ id: '1', name: 'A', symbol: 'A', quantity: 1, currency: 'EUR' }], { A: { price: 5, currency: 'USD' } });
    expect(p.positions[0].value).toBeUndefined();
    expect(p.totalPlPercent).toBeNull();
  });
});
