import { describe, expect, it } from 'vitest';
import {
  formatAgo, formatChange, formatDayLabel, formatEventWhen, formatMoney, formatNumber,
  formatPercent, formatPrice, formatRelative, trendArrow, trendOf, truncate,
} from '../shared/src/format';

describe('Kursformatierung', () => {
  it('Zahlen deutsch', () => {
    expect(formatNumber(1234567.891)).toBe('1.234.567,89');
    expect(formatNumber(-0.004)).toBe('0,00');
    expect(formatNumber(-12.5, 1)).toBe('-12,5');
    expect(formatNumber(NaN)).toBe('–');
  });
  it('Preise mit Währung und Penny-Stocks', () => {
    expect(formatPrice(189.456, 'USD')).toBe('189,46 $');
    expect(formatPrice(1234.5, 'EUR')).toBe('1.234,50 €');
    expect(formatPrice(0.12345, 'usd')).toBe('0,1235 $');
    expect(formatPrice(10)).toBe('10,00');
    expect(formatPrice(5, 'NOK')).toBe('5,00 NOK');
  });
  it('Prozent und Änderung mit Vorzeichen', () => {
    expect(formatPercent(1.234)).toBe('+1,23 %');
    expect(formatPercent(-0.5)).toBe('-0,50 %');
    expect(formatPercent(0)).toBe('0,00 %');
    expect(formatPercent(-0.001)).toBe('0,00 %');
    expect(formatChange(2.1)).toBe('+2,10');
    expect(formatChange(-0.35)).toBe('-0,35');
    expect(formatMoney(-1500)).toBe('-1.500,00 €');
  });
  it('Trend', () => {
    expect(trendOf(0.5)).toBe('hoch');
    expect(trendOf(-0.5)).toBe('runter');
    expect(trendOf(0.001)).toBe('gleich');
    expect(trendArrow(-2)).toBe('▼');
  });
});

describe('Datum & Zeit', () => {
  const now = new Date('2026-11-19T12:00:00+01:00');
  it('Tagesbezeichnung', () => {
    expect(formatDayLabel(new Date('2026-11-19T23:30:00+01:00'), now)).toBe('Heute');
    expect(formatDayLabel(new Date('2026-11-20T00:10:00+01:00'), now)).toBe('Morgen');
    expect(formatDayLabel(new Date('2026-11-21T10:00:00+01:00'), now)).toBe('Übermorgen');
    expect(formatDayLabel(new Date('2026-11-24T10:00:00+01:00'), now)).toBe('Di, 24.11.');
    expect(formatDayLabel(new Date('2026-11-24T10:00:00+01:00'), now, true)).toBe('Dienstag, 24.11.');
  });
  it('Terminzeit', () => {
    expect(formatEventWhen(new Date('2026-11-20T18:30:00+01:00'), false, now)).toBe('Morgen · 18:30');
    expect(formatEventWhen(new Date('2026-11-25T00:00:00+01:00'), true, now)).toBe('Mi, 25.11. · ganztägig');
  });
  it('relative Frist', () => {
    expect(formatRelative(new Date(now.getTime() + 30 * 60000), now)).toBe('in 30 Min.');
    expect(formatRelative(new Date(now.getTime() + 5 * 3600000), now)).toBe('in 5 Std.');
    expect(formatRelative(new Date(now.getTime() + 3 * 86400000), now)).toBe('in 3 Tagen');
    expect(formatRelative(new Date(now.getTime() - 2 * 3600000), now)).toBe('seit 2 Std. überfällig');
    expect(formatRelative(now, now)).toBe('jetzt');
  });
  it('News-Zeit', () => {
    expect(formatAgo(new Date(now.getTime() - 10 * 60000), now)).toBe('vor 10 Min.');
    expect(formatAgo(new Date(now.getTime() - 3 * 3600000), now)).toBe('vor 3 Std.');
    expect(formatAgo(new Date('2026-11-18T09:00:00+01:00'), now)).toBe('gestern');
    expect(formatAgo(new Date('2026-11-10T09:00:00+01:00'), now)).toBe('10.11.');
  });
  it('truncate', () => {
    expect(truncate('Kurz', 10)).toBe('Kurz');
    expect(truncate('Ein sehr langer Titel', 10)).toBe('Ein sehr…');
  });
});

describe('Kurzform Terminzeit', () => {
  const now = new Date('2026-11-19T12:00:00+01:00'); // Donnerstag
  it('heute/morgen/Wochentag/ganztägig', async () => {
    const { formatShortWhen } = await import('../shared/src/format');
    expect(formatShortWhen(new Date('2026-11-19T18:30:00+01:00'), false, now)).toBe('18:30');
    expect(formatShortWhen(new Date('2026-11-20T09:00:00+01:00'), false, now)).toBe('Morgen 09:00');
    expect(formatShortWhen(new Date('2026-11-21T19:00:00+01:00'), false, now)).toBe('Sa 19:00');
    expect(formatShortWhen(new Date('2026-11-19T00:00:00+01:00'), true, now)).toBe('Heute');
    expect(formatShortWhen(new Date('2026-11-22T00:00:00+01:00'), true, now)).toBe('So');
  });
});
