/** Formatierung (deutsch). Ohne Intl-Abhängigkeiten, damit Ergebnisse überall gleich sind. */

export const DISCLAIMER = 'Kurse können verzögert sein. Keine Anlageberatung.';

const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const WEEKDAYS_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

const pad = (n: number) => String(n).padStart(2, '0');

/** Zahl mit deutschem Tausenderpunkt und Dezimalkomma. */
export function formatNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '–';
  const neg = value < 0;
  const fixed = Math.abs(value).toFixed(decimals);
  const [int, frac] = fixed.split('.');
  const intDots = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const res = frac ? `${intDots},${frac}` : intDots;
  return neg && Number(fixed) !== 0 ? `-${res}` : res;
}

const CURRENCY_SYMBOL: Record<string, string> = { EUR: '€', USD: '$', GBP: '£', CHF: 'CHF', JPY: '¥' };

/** Kurs: Nachkommastellen je nach Größe (Pennystocks 4, sonst 2). */
export function formatPrice(value: number, currency?: string): string {
  if (!Number.isFinite(value)) return '–';
  const decimals = Math.abs(value) > 0 && Math.abs(value) < 1 ? 4 : 2;
  const sym = currency ? CURRENCY_SYMBOL[currency.toUpperCase()] ?? currency.toUpperCase() : '';
  return sym ? `${formatNumber(value, decimals)} ${sym}` : formatNumber(value, decimals);
}

/** Geldbetrag immer mit 2 Nachkommastellen. */
export function formatMoney(value: number, currency = 'EUR'): string {
  if (!Number.isFinite(value)) return '–';
  const sym = CURRENCY_SYMBOL[currency.toUpperCase()] ?? currency.toUpperCase();
  return `${formatNumber(value, 2)} ${sym}`;
}

/** Prozent mit Vorzeichen: "+1,23 %", "-0,50 %", "0,00 %". */
export function formatPercent(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '–';
  const s = formatNumber(value, decimals);
  const isZero = Number(Math.abs(value).toFixed(decimals)) === 0;
  return `${value > 0 && !isZero ? '+' : ''}${isZero ? formatNumber(0, decimals) : s} %`;
}

/** Änderung mit Vorzeichen: "+2,10", "-0,35" */
export function formatChange(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '–';
  const isZero = Number(Math.abs(value).toFixed(decimals)) === 0;
  return `${value > 0 && !isZero ? '+' : ''}${isZero ? formatNumber(0, decimals) : formatNumber(value, decimals)}`;
}

export type Trend = 'hoch' | 'runter' | 'gleich';
export function trendOf(changePercent: number): Trend {
  if (!Number.isFinite(changePercent) || Math.abs(changePercent) < 0.005) return 'gleich';
  return changePercent > 0 ? 'hoch' : 'runter';
}
export function trendArrow(changePercent: number): string {
  const t = trendOf(changePercent);
  return t === 'hoch' ? '▲' : t === 'runter' ? '▼' : '■';
}

export function formatTime(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDate(d: Date, withYear = false): string {
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${withYear ? d.getFullYear() : ''}`;
}

function startOfDay(d: Date): number {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
}

/** Ganze Kalendertage zwischen zwei Daten (lokale Zeit, sommerzeitfest). */
export function dayDiff(a: Date, b: Date): number {
  return Math.round((startOfDay(b) - startOfDay(a)) / 86400000);
}

/** "Heute", "Morgen", "Übermorgen", sonst "Mo, 24.11." */
export function formatDayLabel(d: Date, now: Date, long = false): string {
  const diff = dayDiff(now, d);
  if (diff === 0) return 'Heute';
  if (diff === 1) return 'Morgen';
  if (diff === 2) return 'Übermorgen';
  if (diff === -1) return 'Gestern';
  return `${long ? WEEKDAYS_LONG[d.getDay()] : WEEKDAYS[d.getDay()]}, ${formatDate(d)}`;
}

/** "Heute · 18:30", "Mo, 24.11. · ganztägig" */
export function formatEventWhen(start: Date, allDay: boolean, now: Date): string {
  return `${formatDayLabel(start, now)} · ${allDay ? 'ganztägig' : formatTime(start)}`;
}

/** Frist relativ: "in 3 Std.", "in 2 Tagen", "seit 5 Min. überfällig" */
export function formatRelative(target: Date, now: Date): string {
  const diffMs = target.getTime() - now.getTime();
  const abs = Math.abs(diffMs);
  const min = Math.round(abs / 60000);
  let s: string;
  if (min < 1) s = 'jetzt';
  else if (min < 60) s = `${min} Min.`;
  else if (min < 48 * 60) s = `${Math.round(min / 60)} Std.`;
  else s = `${Math.round(min / 1440)} Tagen`;
  if (s === 'jetzt') return 'jetzt';
  if (diffMs >= 0) return `in ${s}`;
  return `seit ${s} überfällig`;
}

/** Zeit einer News: "vor 5 Min.", "vor 3 Std.", "gestern", "12.11." */
export function formatAgo(t: Date, now: Date): string {
  const min = Math.floor((now.getTime() - t.getTime()) / 60000);
  if (min < 1) return 'gerade eben';
  if (min < 60) return `vor ${min} Min.`;
  if (min < 24 * 60 && dayDiff(t, now) === 0) return `vor ${Math.floor(min / 60)} Std.`;
  if (dayDiff(t, now) === 1) return 'gestern';
  return formatDate(t);
}

/** Frist als Text: "Mo, 24.11. 18:00" bzw. "Heute 18:00" */
export function formatDeadline(d: Date, now: Date): string {
  return `${formatDayLabel(d, now)} ${formatTime(d)}`;
}

/** Kurzform für Sperrbildschirm / kleine Widgets: max. Länge mit … */
export function truncate(s: string, max: number): string {
  return s.length <= max ? s : s.slice(0, Math.max(0, max - 1)).trimEnd() + '…';
}

/** Kurzform für kleine Widgets: "18:30" (heute), "Morgen 9:00", "Fr 19:00", "Sa ganzt." */
export function formatShortWhen(start: Date, allDay: boolean, now: Date): string {
  const diff = dayDiff(now, start);
  const day = diff === 0 ? '' : diff === 1 ? 'Morgen' : WEEKDAYS[start.getDay()];
  if (allDay) return diff === 0 ? 'Heute' : day;
  return `${day ? day + ' ' : ''}${formatTime(start)}`;
}
