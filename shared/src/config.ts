/**
 * Gemeinsame Konfiguration für Web-App und Scriptable.
 * Das JSON-Schema dazu liegt in shared/config.schema.json.
 * Diese Datei enthält KEINE persönlichen Daten, nur Struktur + Beispielwerte.
 */

export const CONFIG_VERSION = 2;

export type Theme = 'auto' | 'hell' | 'dunkel';
export type ProviderName = 'finnhub' | 'twelvedata' | 'alphavantage';
export type MatchField = 'titel' | 'titel+notizen';

export interface Rule {
  id: string;
  /** Anzeigename, z. B. "Fußball-Anmeldung" */
  name: string;
  /** Begriffe; die Regel greift, wenn EINER davon vorkommt (Groß-/Kleinschreibung egal) */
  contains: string[];
  matchIn: MatchField;
  /** Was zu tun ist, z. B. "Anmelden" oder "Zu-/Absagen" */
  action: string;
  daysBefore: number;
  hoursBefore: number;
  /** Optionale feste Uhrzeit "HH:MM" am Fristtag */
  atTime?: string;
  enabled: boolean;
}

export interface WatchItem {
  /** Kürzel der Daten-API, z. B. "AAPL" */
  symbol: string;
  name: string;
  /** TradingView-Symbol, z. B. "NASDAQ:AAPL" (optional) */
  tvSymbol?: string;
  isin?: string;
  /** Wichtige Aktie: Schlagzeilen + Schwellen-Hinweise */
  important: boolean;
  /** Schwelle für Hinweis in % (Betrag der Tagesänderung); leer = Standard */
  thresholdPercent?: number;
  /** Währung der Kurse (Standard USD) */
  currency?: string;
}

export interface ManualTaskExport {
  id: string;
  title: string;
  deadline?: string;
}

export interface CockpitConfig {
  $schema?: string;
  version: number;
  general: {
    theme: Theme;
    /** Aktualisierungsintervall in Minuten (Kurse, Widgets) */
    refreshMinutes: number;
    /** Wie viele Tage im Voraus Termine angezeigt werden */
    daysAhead: number;
    /** Frist für Schlüsselwort-Treffer ohne Datum: Stunden vor Terminbeginn */
    keywordLeadHours: number;
  };
  calendars: {
    /** Kalendernamen für Scriptable (leer = alle) */
    include: string[];
  };
  keywords: string[];
  rules: Rule[];
  reminders: {
    /** Erinnerungen vor der Frist in Minuten, z. B. [2880, 1440, 180] */
    offsetsMinutes: number[];
    /** Uhrzeit der täglichen Zusammenfassung "HH:MM" (Kurzbefehle-Automation) */
    dailyTime: string;
  };
  stocks: {
    /** Datenquelle für Kurse und Nachrichten */
    provider: ProviderName;
    /** Datenquelle für den Kursverlauf (Chart) */
    chartProvider: ProviderName;
    /** Anzahl Schlagzeilen pro wichtiger Aktie (3–5) */
    newsPerStock: number;
    /** News der letzten N Tage */
    newsDays: number;
    /** Standard-Schwelle in % */
    defaultThresholdPercent: number;
  };
  watchlist: WatchItem[];
  /** Optional: offene manuelle Aufgaben (nur wenn beim Export gewählt) */
  tasks?: ManualTaskExport[];
  /** Serbisch lernen: tägliche Erinnerung (Scriptable) */
  lernen?: { erinnerung: string | null };
}

export const DEFAULT_KEYWORDS = [
  'Anmeldung',
  'anmelden',
  'RSVP',
  'Zusage',
  'Rückmeldung',
  'bis spätestens',
  'Frist',
];

export function defaultConfig(): CockpitConfig {
  return {
    version: CONFIG_VERSION,
    general: { theme: 'auto', refreshMinutes: 30, daysAhead: 14, keywordLeadHours: 24 },
    calendars: { include: [] },
    keywords: [...DEFAULT_KEYWORDS],
    rules: [],
    reminders: { offsetsMinutes: [2880, 1440, 180], dailyTime: '08:00' },
    stocks: { provider: 'finnhub', chartProvider: 'twelvedata', newsPerStock: 3, newsDays: 3, defaultThresholdPercent: 3 },
    watchlist: [],
  };
}

export interface ValidationResult {
  config: CockpitConfig;
  warnings: string[];
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function num(v: unknown, def: number, min: number, max: number, path: string, w: string[]): number {
  if (v === undefined) return def;
  const n = typeof v === 'string' ? Number(v.replace(',', '.')) : v;
  if (typeof n !== 'number' || !Number.isFinite(n)) {
    w.push(`${path}: keine Zahl, Standard ${def} verwendet`);
    return def;
  }
  if (n < min || n > max) {
    const c = Math.min(max, Math.max(min, n));
    w.push(`${path}: ${n} außerhalb ${min}–${max}, auf ${c} gesetzt`);
    return c;
  }
  return n;
}

function str(v: unknown, def: string): string {
  return typeof v === 'string' ? v : def;
}

function strList(v: unknown, def: string[], path: string, w: string[]): string[] {
  if (v === undefined) return [...def];
  if (!Array.isArray(v)) {
    w.push(`${path}: keine Liste, Standard verwendet`);
    return [...def];
  }
  return v.filter((x): x is string => typeof x === 'string').map((s) => s.trim()).filter(Boolean);
}

const TIME_RE = /^([01]?\d|2[0-3]):[0-5]\d$/;

export function slugId(s: string): string {
  const base = s
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return base || 'regel';
}

export function normalizeRule(r: unknown, i: number, w: string[]): Rule | null {
  if (!isObj(r)) {
    w.push(`rules[${i}]: ungültig, übersprungen`);
    return null;
  }
  const contains = strList(r.contains, [], `rules[${i}].contains`, w);
  if (contains.length === 0) {
    w.push(`rules[${i}]: keine Suchbegriffe, übersprungen`);
    return null;
  }
  const name = str(r.name, contains[0]);
  const atTime = typeof r.atTime === 'string' && TIME_RE.test(r.atTime) ? r.atTime : undefined;
  if (r.atTime !== undefined && r.atTime !== '' && !atTime) w.push(`rules[${i}].atTime: Format HH:MM erwartet`);
  return {
    id: typeof r.id === 'string' && r.id ? r.id : slugId(name),
    name,
    contains,
    matchIn: r.matchIn === 'titel+notizen' ? 'titel+notizen' : 'titel',
    action: str(r.action, 'Anmelden'),
    daysBefore: num(r.daysBefore, 1, 0, 365, `rules[${i}].daysBefore`, w),
    hoursBefore: num(r.hoursBefore, 0, 0, 23 * 24, `rules[${i}].hoursBefore`, w),
    ...(atTime ? { atTime } : {}),
    enabled: r.enabled !== false,
  };
}

export function normalizeWatchItem(x: unknown, i: number, w: string[]): WatchItem | null {
  if (typeof x === 'string') x = { symbol: x };
  if (!isObj(x) || typeof x.symbol !== 'string' || !x.symbol.trim()) {
    w.push(`watchlist[${i}]: ohne Kürzel, übersprungen`);
    return null;
  }
  const symbol = x.symbol.trim().toUpperCase();
  const item: WatchItem = {
    symbol,
    name: str(x.name, symbol),
    important: x.important === true,
  };
  if (typeof x.tvSymbol === 'string' && x.tvSymbol.trim()) item.tvSymbol = x.tvSymbol.trim().toUpperCase();
  if (typeof x.isin === 'string' && x.isin.trim()) item.isin = x.isin.trim().toUpperCase();
  if (x.thresholdPercent !== undefined && x.thresholdPercent !== null && x.thresholdPercent !== '')
    item.thresholdPercent = num(x.thresholdPercent, 3, 0.1, 100, `watchlist[${i}].thresholdPercent`, w);
  if (typeof x.currency === 'string' && /^[A-Za-z]{3}$/.test(x.currency)) item.currency = x.currency.toUpperCase();
  return item;
}

/** Ältere Formate auf die aktuelle Version heben. */
export function migrateConfig(raw: Record<string, unknown>, w: string[]): Record<string, unknown> {
  const out: Record<string, unknown> = { ...raw };
  const v = typeof out.version === 'number' ? out.version : 0;
  if (v === 0) {
    // Version 0 (Entwurf): flache Felder "theme", "symbols", "keywords"
    const general = isObj(out.general) ? { ...out.general } : {};
    if (typeof out.theme === 'string' && !('theme' in general)) general.theme = out.theme;
    out.general = general;
    if (Array.isArray(out.symbols) && !Array.isArray(out.watchlist)) out.watchlist = out.symbols;
    delete out.symbols;
    delete out.theme;
    out.version = 1;
    w.push('Konfiguration von Version 0 auf 1 aktualisiert');
  }
  if (v <= 1 && (out.version as number) <= 1) {
    // Version 1 → 2: Demo-Datenquelle entfällt, eigene Datenquelle für Charts
    const st = isObj(out.stocks) ? { ...out.stocks } : {};
    if (st.provider === 'mock' || st.provider === undefined) st.provider = 'finnhub';
    if (st.chartProvider === undefined) st.chartProvider = 'twelvedata';
    out.stocks = st;
    out.version = 2;
    if (v === 1) w.push('Konfiguration von Version 1 auf 2 aktualisiert');
  } else if (v > CONFIG_VERSION) {
    w.push(`Konfiguration hat neuere Version ${v}; unbekannte Felder werden ignoriert`);
  }
  return out;
}

/**
 * Prüft und vervollständigt eine (evtl. unvollständige) Konfiguration.
 * Wirft nie; Probleme landen in `warnings`.
 */
export function validateConfig(input: unknown): ValidationResult {
  const w: string[] = [];
  const d = defaultConfig();
  if (!isObj(input)) {
    return { config: d, warnings: ['Keine gültige Konfiguration – Beispielwerte verwendet'] };
  }
  const raw = migrateConfig(input, w);
  const g = isObj(raw.general) ? raw.general : {};
  const theme: Theme = g.theme === 'hell' || g.theme === 'dunkel' || g.theme === 'auto' ? g.theme : d.general.theme;
  const cal = isObj(raw.calendars) ? raw.calendars : {};
  const rem = isObj(raw.reminders) ? raw.reminders : {};
  const st = isObj(raw.stocks) ? raw.stocks : {};

  let offsets = d.reminders.offsetsMinutes;
  if (Array.isArray(rem.offsetsMinutes)) {
    offsets = rem.offsetsMinutes
      .map((x) => (typeof x === 'string' ? Number(x) : x))
      .filter((x): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 60 * 24 * 60)
      .map((x) => Math.round(x));
    offsets = [...new Set(offsets)].sort((a, b) => b - a);
  }
  const dailyTime = typeof rem.dailyTime === 'string' && TIME_RE.test(rem.dailyTime) ? rem.dailyTime : d.reminders.dailyTime;

  const isProv = (x: unknown): x is ProviderName => x === 'finnhub' || x === 'twelvedata' || x === 'alphavantage';
  const provider: ProviderName = isProv(st.provider) ? st.provider : d.stocks.provider;
  const chartProvider: ProviderName = isProv(st.chartProvider) ? st.chartProvider : d.stocks.chartProvider;

  const rules = Array.isArray(raw.rules)
    ? raw.rules.map((r, i) => normalizeRule(r, i, w)).filter((r): r is Rule => r !== null)
    : d.rules;
  // doppelte Regel-IDs eindeutig machen
  const seen = new Set<string>();
  for (const r of rules) {
    let id = r.id;
    let n = 2;
    while (seen.has(id)) id = `${r.id}-${n++}`;
    r.id = id;
    seen.add(id);
  }

  const watchlist = Array.isArray(raw.watchlist)
    ? raw.watchlist.map((x, i) => normalizeWatchItem(x, i, w)).filter((x): x is WatchItem => x !== null)
    : d.watchlist;
  const uniq = new Map<string, WatchItem>();
  for (const x of watchlist) if (!uniq.has(x.symbol)) uniq.set(x.symbol, x);

  const config: CockpitConfig = {
    ...(typeof raw.$schema === 'string' ? { $schema: raw.$schema } : {}),
    version: CONFIG_VERSION,
    general: {
      theme,
      refreshMinutes: num(g.refreshMinutes, d.general.refreshMinutes, 5, 24 * 60, 'general.refreshMinutes', w),
      daysAhead: num(g.daysAhead, d.general.daysAhead, 1, 90, 'general.daysAhead', w),
      keywordLeadHours: num(g.keywordLeadHours, d.general.keywordLeadHours, 0, 24 * 30, 'general.keywordLeadHours', w),
    },
    calendars: { include: strList(cal.include, d.calendars.include, 'calendars.include', w) },
    keywords: strList(raw.keywords, d.keywords, 'keywords', w),
    rules,
    reminders: { offsetsMinutes: offsets, dailyTime },
    stocks: {
      provider,
      chartProvider,
      newsPerStock: num(st.newsPerStock, d.stocks.newsPerStock, 1, 5, 'stocks.newsPerStock', w),
      newsDays: num(st.newsDays, d.stocks.newsDays, 1, 30, 'stocks.newsDays', w),
      defaultThresholdPercent: num(st.defaultThresholdPercent, d.stocks.defaultThresholdPercent, 0.1, 100, 'stocks.defaultThresholdPercent', w),
    },
    watchlist: [...uniq.values()],
  };
  if (isObj(raw.lernen)) {
    const t = raw.lernen.erinnerung;
    config.lernen = { erinnerung: typeof t === 'string' && TIME_RE.test(t) ? t : null };
  }
  if (Array.isArray(raw.tasks)) {
    config.tasks = raw.tasks
      .filter(isObj)
      .filter((t) => typeof t.title === 'string' && t.title)
      .map((t, i) => ({
        id: typeof t.id === 'string' ? t.id : `aufgabe-${i}`,
        title: t.title as string,
        ...(typeof t.deadline === 'string' && !isNaN(Date.parse(t.deadline)) ? { deadline: t.deadline } : {}),
      }));
  }
  return { config, warnings: w };
}

/** Text (z. B. aus der Zwischenablage) als Konfiguration lesen. */
export function parseConfigText(text: string): ValidationResult {
  let obj: unknown;
  try {
    obj = JSON.parse(text.trim().replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('Der Text ist kein gültiges JSON. Bitte den Export aus der Web-App vollständig kopieren.');
  }
  if (isObj(obj) && obj.format === 'cockpit-termine') {
    throw new Error('Das ist ein Termin-Export, keine Konfiguration.');
  }
  if (isObj(obj) && isObj(obj.config) && obj.format === 'cockpit-config') obj = obj.config;
  return validateConfig(obj);
}

/**
 * Teilmenge für Scriptable: nur Watchlist, wichtige Aktien, Regeln, Schlüsselwörter,
 * Erinnerungszeiten (+ allgemeine Anzeige-Einstellungen). Keine Bestände, keine Keys.
 */
export function toScriptableConfig(
  c: CockpitConfig,
  opts: { includeTasks?: ManualTaskExport[] } = {},
): CockpitConfig {
  const out: CockpitConfig = {
    version: c.version,
    general: { ...c.general },
    calendars: { include: [...c.calendars.include] },
    keywords: [...c.keywords],
    rules: c.rules.map((r) => ({ ...r, contains: [...r.contains] })),
    reminders: { offsetsMinutes: [...c.reminders.offsetsMinutes], dailyTime: c.reminders.dailyTime },
    stocks: { ...c.stocks },
    watchlist: c.watchlist.map((x) => ({ ...x })),
  };
  if (c.lernen) out.lernen = { ...c.lernen };
  if (opts.includeTasks && opts.includeTasks.length) out.tasks = opts.includeTasks.map((t) => ({ ...t }));
  return out;
}

export function configToText(c: CockpitConfig): string {
  return JSON.stringify(c, null, 2);
}

/**
 * Liste von Aktien aus freiem Text lesen, z. B. aus einer Notiz oder Nachricht:
 * "1. Nvidia (NVDA)", "TSLA", "AAPL: Apple", "Apple - AAPL", auch durch Komma getrennt.
 * Doppelte Kürzel werden zusammengefasst.
 */
export function parseSymbolList(text: string): { symbol: string; name: string }[] {
  const out: { symbol: string; name: string }[] = [];
  const seen = new Set<string>();
  const TICK = '([A-Za-z][A-Za-z0-9]{0,5}(?:[.:-][A-Za-z0-9]{1,4})?)';
  const parts = text
    .split(/\r?\n|;|,(?![^(]*\))/)
    .map((p) => p.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, '').trim())
    .filter(Boolean);
  for (const p of parts) {
    let symbol = '';
    let name = '';
    let m: RegExpMatchArray | null;
    if ((m = p.match(new RegExp(`^(.*?)\\s*\\(\\s*${TICK}\\s*\\)`)))) {
      // "Name (KÜRZEL)" – Text danach wird ignoriert
      name = m[1];
      symbol = m[2];
    } else if ((m = p.match(new RegExp(`^${TICK}\\s*[:–-]\\s*(.+)$`))) && m[1] === m[1].toUpperCase()) {
      symbol = m[1];
      name = m[2];
    } else if ((m = p.match(new RegExp(`^(.+?)\\s*[:–-]\\s*${TICK}$`))) && m[2] === m[2].toUpperCase()) {
      name = m[1];
      symbol = m[2];
    } else if ((m = p.match(new RegExp(`^${TICK}$`))) && (p === p.toUpperCase() || p === p.toLowerCase())) {
      symbol = m[1];
    } else continue;
    symbol = symbol.toUpperCase();
    if (seen.has(symbol)) continue;
    seen.add(symbol);
    out.push({ symbol, name: name.trim() || symbol });
  }
  return out;
}
