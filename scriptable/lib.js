// Variables used by Scriptable.
// These must be at the top of the file. Do not edit.
// icon-color: gray; icon-glyph: cogs;
// ---------------------------------------------------------------
// Cockpit – gemeinsame Bibliothek (lib.js) v1.0.0
// AUTOMATISCH ERZEUGT aus shared/src und scriptable/src/lib.entry.js.
// Nicht von Hand bearbeiten, sondern "npm run build:scriptable" ausführen.
// Wird von den anderen Skripten mit importModule('lib') geladen.
// ---------------------------------------------------------------
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// scriptable/src/lib.entry.js
var lib_entry_exports = {};
__export(lib_entry_exports, {
  CHART_RANGES: () => CHART_RANGES,
  CONFIG_VERSION: () => CONFIG_VERSION,
  DEFAULT_KEYWORDS: () => DEFAULT_KEYWORDS,
  DIR_NAME: () => DIR_NAME,
  DISCLAIMER: () => DISCLAIMER,
  FIELD_LABEL: () => FIELD_LABEL,
  KEYCHAIN_KEY: () => KEYCHAIN_KEY,
  LERN_ID: () => LERN_ID,
  NOTIFY_THREAD: () => NOTIFY_THREAD,
  ProviderError: () => ProviderError,
  SFSymbolImage: () => SFSymbolImage,
  URGENCY_LABEL: () => URGENCY_LABEL,
  VERSION: () => VERSION,
  addDisclaimer: () => addDisclaimer,
  addSymbol: () => addSymbol,
  buildActionItems: () => buildActionItems,
  candleTtl: () => candleTtl,
  checkThresholds: () => checkThresholds,
  computePortfolio: () => computePortfolio,
  configExists: () => configExists,
  configToText: () => configToText,
  containsTerm: () => containsTerm,
  createAlphaVantageProvider: () => createAlphaVantageProvider,
  createFinnhubProvider: () => createFinnhubProvider,
  createProvider: () => createProvider,
  createTwelveDataProvider: () => createTwelveDataProvider,
  dayDiff: () => dayDiff,
  deadlineText: () => deadlineText,
  defaultConfig: () => defaultConfig,
  detectDecimalStyle: () => detectDecimalStyle,
  detectDelimiter: () => detectDelimiter,
  dirPath: () => dirPath,
  emptyCache: () => emptyCache,
  emptyDetailCache: () => emptyDetailCache,
  eventKey: () => eventKey,
  eventText: () => eventText,
  extractDeadline: () => extractDeadline,
  familyOf: () => familyOf,
  findKeywords: () => findKeywords,
  fm: () => fm,
  fonts: () => fonts,
  formatAgo: () => formatAgo,
  formatChange: () => formatChange,
  formatDate: () => formatDate,
  formatDayLabel: () => formatDayLabel,
  formatDeadline: () => formatDeadline,
  formatEventWhen: () => formatEventWhen,
  formatMoney: () => formatMoney,
  formatNumber: () => formatNumber,
  formatOffset: () => formatOffset,
  formatPercent: () => formatPercent,
  formatPrice: () => formatPrice,
  formatRelative: () => formatRelative,
  formatShortWhen: () => formatShortWhen,
  formatTime: () => formatTime,
  friendlyError: () => friendlyError,
  getActionItems: () => getActionItems,
  getApiKey: () => getApiKey,
  getEvents: () => getEvents,
  guessCurrency: () => guessCurrency,
  guessMapping: () => guessMapping,
  guessTvSymbol: () => guessTvSymbol,
  http: () => http,
  importConfigText: () => importConfigText,
  isValidIsin: () => isValidIsin,
  lernErinnerungPlanen: () => lernErinnerungPlanen,
  loadCandles: () => loadCandles,
  loadConfig: () => loadConfig,
  loadMarket: () => loadMarket,
  loadMarketCached: () => loadMarketCached,
  loadState: () => loadState,
  loadStats: () => loadStats,
  makeEventExport: () => makeEventExport,
  makeProvider: () => makeProvider,
  mergeEvents: () => mergeEvents,
  migrateConfig: () => migrateConfig,
  normalizeIcsUrl: () => normalizeIcsUrl,
  normalizeRule: () => normalizeRule,
  normalizeText: () => normalizeText,
  normalizeWatchItem: () => normalizeWatchItem,
  palette: () => palette,
  parseConfigText: () => parseConfigText,
  parseCsv: () => parseCsv,
  parseEventJson: () => parseEventJson,
  parseIcs: () => parseIcs,
  parseNumber: () => parseNumber,
  parseRows: () => parseRows,
  parseSymbolList: () => parseSymbolList,
  planReminders: () => planReminders,
  rangeStart: () => rangeStart,
  readJson: () => readJson,
  reminderTimes: () => reminderTimes,
  ruleDeadline: () => ruleDeadline,
  ruleMatches: () => ruleMatches,
  saveConfig: () => saveConfig,
  saveState: () => saveState,
  seriesChange: () => seriesChange,
  setApiKey: () => setApiKey,
  showAlert: () => showAlert,
  slugId: () => slugId,
  sortEvents: () => sortEvents,
  sortItems: () => sortItems,
  thresholdFor: () => thresholdFor,
  toCalEvent: () => toCalEvent,
  toHoldings: () => toHoldings,
  toScriptableConfig: () => toScriptableConfig,
  topNews: () => topNews,
  trendArrow: () => trendArrow,
  trendOf: () => trendOf,
  trimCandles: () => trimCandles,
  truncate: () => truncate,
  upcomingEvents: () => upcomingEvents,
  urgencyOf: () => urgencyOf,
  urgentItems: () => urgentItems,
  validateConfig: () => validateConfig,
  writeJson: () => writeJson,
  zonedToUtc: () => zonedToUtc
});
module.exports = __toCommonJS(lib_entry_exports);

// shared/src/config.ts
var CONFIG_VERSION = 2;
var DEFAULT_KEYWORDS = [
  "Anmeldung",
  "anmelden",
  "RSVP",
  "Zusage",
  "Rückmeldung",
  "bis spätestens",
  "Frist"
];
function defaultConfig() {
  return {
    version: CONFIG_VERSION,
    general: { theme: "auto", refreshMinutes: 30, daysAhead: 14, keywordLeadHours: 24 },
    calendars: { include: [] },
    keywords: [...DEFAULT_KEYWORDS],
    rules: [],
    reminders: { offsetsMinutes: [2880, 1440, 180], dailyTime: "08:00" },
    stocks: { provider: "finnhub", chartProvider: "twelvedata", newsPerStock: 3, newsDays: 3, defaultThresholdPercent: 3 },
    watchlist: []
  };
}
var isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
function num(v, def, min, max, path, w) {
  if (v === void 0) return def;
  const n = typeof v === "string" ? Number(v.replace(",", ".")) : v;
  if (typeof n !== "number" || !Number.isFinite(n)) {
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
function str(v, def) {
  return typeof v === "string" ? v : def;
}
function strList(v, def, path, w) {
  if (v === void 0) return [...def];
  if (!Array.isArray(v)) {
    w.push(`${path}: keine Liste, Standard verwendet`);
    return [...def];
  }
  return v.filter((x) => typeof x === "string").map((s) => s.trim()).filter(Boolean);
}
var TIME_RE = /^([01]?\d|2[0-3]):[0-5]\d$/;
function slugId(s) {
  const base = s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return base || "regel";
}
function normalizeRule(r, i, w) {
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
  const atTime = typeof r.atTime === "string" && TIME_RE.test(r.atTime) ? r.atTime : void 0;
  if (r.atTime !== void 0 && r.atTime !== "" && !atTime) w.push(`rules[${i}].atTime: Format HH:MM erwartet`);
  return {
    id: typeof r.id === "string" && r.id ? r.id : slugId(name),
    name,
    contains,
    matchIn: r.matchIn === "titel+notizen" ? "titel+notizen" : "titel",
    action: str(r.action, "Anmelden"),
    daysBefore: num(r.daysBefore, 1, 0, 365, `rules[${i}].daysBefore`, w),
    hoursBefore: num(r.hoursBefore, 0, 0, 23 * 24, `rules[${i}].hoursBefore`, w),
    ...atTime ? { atTime } : {},
    enabled: r.enabled !== false
  };
}
function normalizeWatchItem(x, i, w) {
  if (typeof x === "string") x = { symbol: x };
  if (!isObj(x) || typeof x.symbol !== "string" || !x.symbol.trim()) {
    w.push(`watchlist[${i}]: ohne Kürzel, übersprungen`);
    return null;
  }
  const symbol = x.symbol.trim().toUpperCase();
  const item = {
    symbol,
    name: str(x.name, symbol),
    important: x.important === true
  };
  if (typeof x.tvSymbol === "string" && x.tvSymbol.trim()) item.tvSymbol = x.tvSymbol.trim().toUpperCase();
  if (typeof x.isin === "string" && x.isin.trim()) item.isin = x.isin.trim().toUpperCase();
  if (x.thresholdPercent !== void 0 && x.thresholdPercent !== null && x.thresholdPercent !== "")
    item.thresholdPercent = num(x.thresholdPercent, 3, 0.1, 100, `watchlist[${i}].thresholdPercent`, w);
  if (typeof x.currency === "string" && /^[A-Za-z]{3}$/.test(x.currency)) item.currency = x.currency.toUpperCase();
  return item;
}
function migrateConfig(raw, w) {
  const out = { ...raw };
  const v = typeof out.version === "number" ? out.version : 0;
  if (v === 0) {
    const general = isObj(out.general) ? { ...out.general } : {};
    if (typeof out.theme === "string" && !("theme" in general)) general.theme = out.theme;
    out.general = general;
    if (Array.isArray(out.symbols) && !Array.isArray(out.watchlist)) out.watchlist = out.symbols;
    delete out.symbols;
    delete out.theme;
    out.version = 1;
    w.push("Konfiguration von Version 0 auf 1 aktualisiert");
  }
  if (v <= 1 && out.version <= 1) {
    const st = isObj(out.stocks) ? { ...out.stocks } : {};
    if (st.provider === "mock" || st.provider === void 0) st.provider = "finnhub";
    if (st.chartProvider === void 0) st.chartProvider = "twelvedata";
    out.stocks = st;
    out.version = 2;
    if (v === 1) w.push("Konfiguration von Version 1 auf 2 aktualisiert");
  } else if (v > CONFIG_VERSION) {
    w.push(`Konfiguration hat neuere Version ${v}; unbekannte Felder werden ignoriert`);
  }
  return out;
}
function validateConfig(input) {
  const w = [];
  const d = defaultConfig();
  if (!isObj(input)) {
    return { config: d, warnings: ["Keine gültige Konfiguration – Beispielwerte verwendet"] };
  }
  const raw = migrateConfig(input, w);
  const g = isObj(raw.general) ? raw.general : {};
  const theme = g.theme === "hell" || g.theme === "dunkel" || g.theme === "auto" ? g.theme : d.general.theme;
  const cal = isObj(raw.calendars) ? raw.calendars : {};
  const rem = isObj(raw.reminders) ? raw.reminders : {};
  const st = isObj(raw.stocks) ? raw.stocks : {};
  let offsets = d.reminders.offsetsMinutes;
  if (Array.isArray(rem.offsetsMinutes)) {
    offsets = rem.offsetsMinutes.map((x) => typeof x === "string" ? Number(x) : x).filter((x) => typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= 60 * 24 * 60).map((x) => Math.round(x));
    offsets = [...new Set(offsets)].sort((a, b) => b - a);
  }
  const dailyTime = typeof rem.dailyTime === "string" && TIME_RE.test(rem.dailyTime) ? rem.dailyTime : d.reminders.dailyTime;
  const isProv = (x) => x === "finnhub" || x === "twelvedata" || x === "alphavantage";
  const provider = isProv(st.provider) ? st.provider : d.stocks.provider;
  const chartProvider = isProv(st.chartProvider) ? st.chartProvider : d.stocks.chartProvider;
  const rules = Array.isArray(raw.rules) ? raw.rules.map((r, i) => normalizeRule(r, i, w)).filter((r) => r !== null) : d.rules;
  const seen = /* @__PURE__ */ new Set();
  for (const r of rules) {
    let id = r.id;
    let n = 2;
    while (seen.has(id)) id = `${r.id}-${n++}`;
    r.id = id;
    seen.add(id);
  }
  const watchlist = Array.isArray(raw.watchlist) ? raw.watchlist.map((x, i) => normalizeWatchItem(x, i, w)).filter((x) => x !== null) : d.watchlist;
  const uniq = /* @__PURE__ */ new Map();
  for (const x of watchlist) if (!uniq.has(x.symbol)) uniq.set(x.symbol, x);
  const config = {
    ...typeof raw.$schema === "string" ? { $schema: raw.$schema } : {},
    version: CONFIG_VERSION,
    general: {
      theme,
      refreshMinutes: num(g.refreshMinutes, d.general.refreshMinutes, 5, 24 * 60, "general.refreshMinutes", w),
      daysAhead: num(g.daysAhead, d.general.daysAhead, 1, 90, "general.daysAhead", w),
      keywordLeadHours: num(g.keywordLeadHours, d.general.keywordLeadHours, 0, 24 * 30, "general.keywordLeadHours", w)
    },
    calendars: { include: strList(cal.include, d.calendars.include, "calendars.include", w) },
    keywords: strList(raw.keywords, d.keywords, "keywords", w),
    rules,
    reminders: { offsetsMinutes: offsets, dailyTime },
    stocks: {
      provider,
      chartProvider,
      newsPerStock: num(st.newsPerStock, d.stocks.newsPerStock, 1, 5, "stocks.newsPerStock", w),
      newsDays: num(st.newsDays, d.stocks.newsDays, 1, 30, "stocks.newsDays", w),
      defaultThresholdPercent: num(st.defaultThresholdPercent, d.stocks.defaultThresholdPercent, 0.1, 100, "stocks.defaultThresholdPercent", w)
    },
    watchlist: [...uniq.values()]
  };
  if (isObj(raw.lernen)) {
    const t = raw.lernen.erinnerung;
    config.lernen = { erinnerung: typeof t === "string" && TIME_RE.test(t) ? t : null };
  }
  if (Array.isArray(raw.tasks)) {
    config.tasks = raw.tasks.filter(isObj).filter((t) => typeof t.title === "string" && t.title).map((t, i) => ({
      id: typeof t.id === "string" ? t.id : `aufgabe-${i}`,
      title: t.title,
      ...typeof t.deadline === "string" && !isNaN(Date.parse(t.deadline)) ? { deadline: t.deadline } : {}
    }));
  }
  return { config, warnings: w };
}
function parseConfigText(text) {
  let obj;
  try {
    obj = JSON.parse(text.trim().replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("Der Text ist kein gültiges JSON. Bitte den Export aus der Web-App vollständig kopieren.");
  }
  if (isObj(obj) && obj.format === "cockpit-termine") {
    throw new Error("Das ist ein Termin-Export, keine Konfiguration.");
  }
  if (isObj(obj) && isObj(obj.config) && obj.format === "cockpit-config") obj = obj.config;
  return validateConfig(obj);
}
function toScriptableConfig(c, opts = {}) {
  const out = {
    version: c.version,
    general: { ...c.general },
    calendars: { include: [...c.calendars.include] },
    keywords: [...c.keywords],
    rules: c.rules.map((r) => ({ ...r, contains: [...r.contains] })),
    reminders: { offsetsMinutes: [...c.reminders.offsetsMinutes], dailyTime: c.reminders.dailyTime },
    stocks: { ...c.stocks },
    watchlist: c.watchlist.map((x) => ({ ...x }))
  };
  if (c.lernen) out.lernen = { ...c.lernen };
  if (opts.includeTasks && opts.includeTasks.length) out.tasks = opts.includeTasks.map((t) => ({ ...t }));
  return out;
}
function configToText(c) {
  return JSON.stringify(c, null, 2);
}
function parseSymbolList(text) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  const TICK = "([A-Za-z][A-Za-z0-9]{0,5}(?:[.:-][A-Za-z0-9]{1,4})?)";
  const parts = text.split(/\r?\n|;|,(?![^(]*\))/).map((p) => p.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, "").trim()).filter(Boolean);
  for (const p of parts) {
    let symbol = "";
    let name = "";
    let m;
    if (m = p.match(new RegExp(`^(.*?)\\s*\\(\\s*${TICK}\\s*\\)`))) {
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

// shared/src/events.ts
function eventKey(e) {
  return `${e.id}@${e.start}`;
}
function makeEventExport(events, now = /* @__PURE__ */ new Date()) {
  return { format: "cockpit-termine", version: 1, exportedAt: now.toISOString(), events };
}
function toIso(v) {
  if (typeof v !== "string" && typeof v !== "number") return null;
  const t = typeof v === "number" ? v : Date.parse(v);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}
function parseEventJson(text, source = "scriptable") {
  let obj;
  try {
    obj = JSON.parse(text.trim().replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("Kein gültiges JSON. Bitte den kompletten Export aus Scriptable einfügen.");
  }
  let list;
  if (Array.isArray(obj)) list = obj;
  else if (obj && typeof obj === "object" && Array.isArray(obj.events))
    list = obj.events;
  else throw new Error('Keine Termine gefunden (erwartet: {"events": [...]}).');
  const out = [];
  list.forEach((raw, i) => {
    if (!raw || typeof raw !== "object") return;
    const r = raw;
    const start = toIso(r.start ?? r.startDate);
    const title = typeof r.title === "string" ? r.title : "";
    if (!start || !title) return;
    const end = toIso(r.end ?? r.endDate) ?? void 0;
    out.push({
      id: typeof r.id === "string" && r.id ? r.id : `import-${i}-${start}`,
      title,
      start,
      ...end ? { end } : {},
      allDay: r.allDay === true || r.isAllDay === true,
      ...typeof r.location === "string" && r.location ? { location: r.location } : {},
      ...typeof r.notes === "string" && r.notes ? { notes: r.notes } : {},
      ...typeof r.calendar === "string" && r.calendar ? { calendar: r.calendar } : {},
      ...typeof r.url === "string" && r.url ? { url: r.url } : {},
      source
    });
  });
  return sortEvents(out);
}
function sortEvents(events) {
  return [...events].sort((a, b) => Date.parse(a.start) - Date.parse(b.start) || a.title.localeCompare(b.title));
}
function upcomingEvents(events, now, days) {
  const from = now.getTime();
  const to = from + days * 864e5;
  return sortEvents(
    events.filter((e) => {
      const s = Date.parse(e.start);
      const en = e.end ? Date.parse(e.end) : s + (e.allDay ? 864e5 : 36e5);
      return en > from && s < to;
    })
  );
}
function mergeEvents(...lists) {
  const map = /* @__PURE__ */ new Map();
  for (const list of lists)
    for (const e of list) {
      const k = `${e.title.trim().toLowerCase()}|${Date.parse(e.start)}`;
      if (!map.has(k)) map.set(k, e);
    }
  return sortEvents([...map.values()]);
}

// shared/src/tasks.ts
function normalizeText(s) {
  return s.toLowerCase().replace(/ß/g, "ss").replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");
}
function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function containsTerm(text, term) {
  const t = normalizeText(term).trim();
  if (!t) return false;
  const re = new RegExp(`(^|[^a-z0-9])${escapeRe(t)}`);
  return re.test(normalizeText(text));
}
function findKeywords(text, keywords) {
  const found = [];
  for (const k of keywords) if (k.trim() && containsTerm(text, k) && !found.includes(k)) found.push(k);
  return found;
}
function eventText(e, field = "titel+notizen") {
  return field === "titel" ? e.title : [e.title, e.location ?? "", e.notes ?? ""].join("\n");
}
var DATE_TRIGGER = "(?:bis\\s+spaetestens|spaetestens|bis\\s+zum|bis|frist(?:\\s+endet)?|anmeldeschluss|meldeschluss|deadline|rueckmeldung\\s+bis)";
function extractDeadline(text, ref) {
  const t = normalizeText(text);
  const time = "(?:\\s*,?\\s*(?:um\\s*)?(\\d{1,2})(?:[:.](\\d{2}))?\\s*(?:uhr|h)?)?";
  const de = new RegExp(`${DATE_TRIGGER}\\s*:?\\s*(?:zum|am|den)?\\s*(\\d{1,2})\\.\\s*(\\d{1,2})\\.(\\d{2,4})?${time}`);
  const iso = new RegExp(`${DATE_TRIGGER}\\s*:?\\s*(?:zum|am|den)?\\s*(\\d{4})-(\\d{2})-(\\d{2})(?:[t ](\\d{2}):(\\d{2}))?`);
  let y, mo, d, h, mi;
  let m = t.match(de);
  if (m) {
    d = +m[1];
    mo = +m[2];
    y = m[3] ? +m[3] : NaN;
    if (!Number.isNaN(y) && y < 100) y += 2e3;
    if (m[4] !== void 0) {
      h = +m[4];
      mi = m[5] !== void 0 ? +m[5] : 0;
    }
  } else if (m = t.match(iso)) {
    y = +m[1];
    mo = +m[2];
    d = +m[3];
    if (m[4] !== void 0) {
      h = +m[4];
      mi = +m[5];
    }
  } else return null;
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h !== void 0 && (h > 23 || (mi ?? 0) > 59)) return null;
  const make = (year) => new Date(year, mo - 1, d, h ?? 23, h !== void 0 ? mi ?? 0 : 59, 0, 0);
  if (Number.isNaN(y)) {
    y = ref.getFullYear();
    let c2 = make(y);
    if (c2.getTime() > ref.getTime() + 30 * 864e5) c2 = make(y - 1);
    else if (c2.getTime() < ref.getTime() - 300 * 864e5) c2 = make(y + 1);
    return c2.getMonth() === mo - 1 ? c2 : null;
  }
  const c = make(y);
  return c.getMonth() === mo - 1 ? c : null;
}
function ruleMatches(rule, e) {
  if (!rule.enabled) return false;
  const text = eventText(e, rule.matchIn);
  return rule.contains.some((c) => containsTerm(text, c));
}
function ruleDeadline(rule, eventStart) {
  const d = new Date(eventStart.getTime());
  d.setDate(d.getDate() - rule.daysBefore);
  d.setTime(d.getTime() - rule.hoursBefore * 36e5);
  if (rule.atTime) {
    const [h, m] = rule.atTime.split(":").map(Number);
    d.setHours(h, m, 0, 0);
  }
  return d;
}
function buildActionItems(events, config, opts) {
  const done = new Set(opts.doneIds ?? []);
  const now = opts.now.getTime();
  const items = [];
  for (const e of events) {
    const start = new Date(e.start);
    if (start.getTime() <= now) continue;
    const key = eventKey(e);
    const text = eventText(e, "titel+notizen");
    const explicit = extractDeadline(text, start);
    const capped = explicit && explicit.getTime() > start.getTime() ? start : explicit;
    const kws = findKeywords(text, config.keywords);
    let ruleHit = false;
    for (const r of config.rules) {
      if (!ruleMatches(r, e)) continue;
      ruleHit = true;
      const dl = capped ?? ruleDeadline(r, start);
      const id = `${key}|${r.id}`;
      items.push({
        id,
        kind: "regel",
        title: r.action || r.name,
        reason: `Regel „${r.name}“` + (kws.length ? ` · ${kws.join(", ")}` : ""),
        deadline: dl.toISOString(),
        eventKey: key,
        eventTitle: e.title,
        eventStart: e.start,
        done: done.has(id)
      });
    }
    if (!ruleHit && kws.length) {
      const dl = capped ?? new Date(start.getTime() - config.general.keywordLeadHours * 36e5);
      const id = `${key}|kw`;
      items.push({
        id,
        kind: "schluesselwort",
        title: e.title,
        reason: `Rückmeldung nötig · ${kws.join(", ")}`,
        deadline: dl.toISOString(),
        eventKey: key,
        eventTitle: e.title,
        eventStart: e.start,
        done: done.has(id)
      });
    }
  }
  for (const t of opts.manualTasks ?? []) {
    items.push({
      id: `manuell|${t.id}`,
      kind: "manuell",
      title: t.title,
      reason: t.notes ? t.notes : "Eigene Aufgabe",
      ...t.deadline ? { deadline: t.deadline } : {},
      done: t.done || done.has(`manuell|${t.id}`)
    });
  }
  return sortItems(items);
}
function sortItems(items) {
  const dl = (i) => i.deadline ? Date.parse(i.deadline) : Number.POSITIVE_INFINITY;
  return [...items].sort((a, b) => Number(a.done) - Number(b.done) || dl(a) - dl(b) || a.title.localeCompare(b.title));
}
function urgencyOf(deadline, now) {
  if (!deadline) return "ohne";
  const t = Date.parse(deadline);
  const n = now.getTime();
  if (t < n) return "ueberfaellig";
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  if (t <= endOfToday.getTime()) return "heute";
  if (t - n <= 3 * 864e5) return "bald";
  return "spaeter";
}
var URGENCY_LABEL = {
  ueberfaellig: "Überfällig",
  heute: "Heute",
  bald: "Bald",
  spaeter: "Später",
  ohne: "Ohne Frist"
};
function urgentItems(items, now) {
  return items.filter((i) => !i.done && ["ueberfaellig", "heute", "bald"].includes(urgencyOf(i.deadline, now)));
}
function formatOffset(min) {
  if (min === 0) return "zur Frist";
  if (min % 1440 === 0) return min === 1440 ? "1 Tag vorher" : `${min / 1440} Tage vorher`;
  if (min % 60 === 0) return min === 60 ? "1 Stunde vorher" : `${min / 60} Stunden vorher`;
  return `${min} Minuten vorher`;
}
function reminderTimes(deadline, offsetsMinutes, now) {
  const out = offsetsMinutes.map((o) => ({ offset: o, at: new Date(deadline.getTime() - o * 6e4) })).filter((x) => x.at.getTime() > now.getTime()).sort((a, b) => a.at.getTime() - b.at.getTime());
  const left = deadline.getTime() - now.getTime();
  if (out.length === 0 && left > 0 && left <= 864e5) out.push({ offset: -1, at: new Date(now.getTime() + 6e4) });
  return out;
}
function planReminders(items, offsetsMinutes, now, fmtDeadline) {
  const out = [];
  for (const it of items) {
    if (it.done || !it.deadline) continue;
    const dl = new Date(it.deadline);
    for (const r of reminderTimes(dl, offsetsMinutes, now)) {
      out.push({
        id: `${it.id}#${r.offset}`,
        itemId: it.id,
        at: r.at,
        title: it.title,
        body: `Frist ${fmtDeadline(dl)}` + (it.eventTitle && it.kind !== "schluesselwort" ? ` · ${it.eventTitle}` : "") + ` · ${it.reason}`
      });
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

// shared/src/format.ts
var DISCLAIMER = "Kurse können verzögert sein. Keine Anlageberatung.";
var WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
var WEEKDAYS_LONG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
var pad = (n) => String(n).padStart(2, "0");
function formatNumber(value, decimals = 2) {
  if (!Number.isFinite(value)) return "–";
  const neg = value < 0;
  const fixed = Math.abs(value).toFixed(decimals);
  const [int, frac] = fixed.split(".");
  const intDots = int.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const res = frac ? `${intDots},${frac}` : intDots;
  return neg && Number(fixed) !== 0 ? `-${res}` : res;
}
var CURRENCY_SYMBOL = { EUR: "€", USD: "$", GBP: "£", CHF: "CHF", JPY: "¥" };
function formatPrice(value, currency) {
  if (!Number.isFinite(value)) return "–";
  const decimals = Math.abs(value) > 0 && Math.abs(value) < 1 ? 4 : 2;
  const sym = currency ? CURRENCY_SYMBOL[currency.toUpperCase()] ?? currency.toUpperCase() : "";
  return sym ? `${formatNumber(value, decimals)} ${sym}` : formatNumber(value, decimals);
}
function formatMoney(value, currency = "EUR") {
  if (!Number.isFinite(value)) return "–";
  const sym = CURRENCY_SYMBOL[currency.toUpperCase()] ?? currency.toUpperCase();
  return `${formatNumber(value, 2)} ${sym}`;
}
function formatPercent(value, decimals = 2) {
  if (!Number.isFinite(value)) return "–";
  const s = formatNumber(value, decimals);
  const isZero = Number(Math.abs(value).toFixed(decimals)) === 0;
  return `${value > 0 && !isZero ? "+" : ""}${isZero ? formatNumber(0, decimals) : s} %`;
}
function formatChange(value, decimals = 2) {
  if (!Number.isFinite(value)) return "–";
  const isZero = Number(Math.abs(value).toFixed(decimals)) === 0;
  return `${value > 0 && !isZero ? "+" : ""}${isZero ? formatNumber(0, decimals) : formatNumber(value, decimals)}`;
}
function trendOf(changePercent) {
  if (!Number.isFinite(changePercent) || Math.abs(changePercent) < 5e-3) return "gleich";
  return changePercent > 0 ? "hoch" : "runter";
}
function trendArrow(changePercent) {
  const t = trendOf(changePercent);
  return t === "hoch" ? "▲" : t === "runter" ? "▼" : "■";
}
function formatTime(d) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function formatDate(d, withYear = false) {
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${withYear ? d.getFullYear() : ""}`;
}
function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
}
function dayDiff(a, b) {
  return Math.round((startOfDay(b) - startOfDay(a)) / 864e5);
}
function formatDayLabel(d, now, long = false) {
  const diff = dayDiff(now, d);
  if (diff === 0) return "Heute";
  if (diff === 1) return "Morgen";
  if (diff === 2) return "Übermorgen";
  if (diff === -1) return "Gestern";
  return `${long ? WEEKDAYS_LONG[d.getDay()] : WEEKDAYS[d.getDay()]}, ${formatDate(d)}`;
}
function formatEventWhen(start, allDay, now) {
  return `${formatDayLabel(start, now)} · ${allDay ? "ganztägig" : formatTime(start)}`;
}
function formatRelative(target, now) {
  const diffMs = target.getTime() - now.getTime();
  const abs = Math.abs(diffMs);
  const min = Math.round(abs / 6e4);
  let s;
  if (min < 1) s = "jetzt";
  else if (min < 60) s = `${min} Min.`;
  else if (min < 48 * 60) s = `${Math.round(min / 60)} Std.`;
  else s = `${Math.round(min / 1440)} Tagen`;
  if (s === "jetzt") return "jetzt";
  if (diffMs >= 0) return `in ${s}`;
  return `seit ${s} überfällig`;
}
function formatAgo(t, now) {
  const min = Math.floor((now.getTime() - t.getTime()) / 6e4);
  if (min < 1) return "gerade eben";
  if (min < 60) return `vor ${min} Min.`;
  if (min < 24 * 60 && dayDiff(t, now) === 0) return `vor ${Math.floor(min / 60)} Std.`;
  if (dayDiff(t, now) === 1) return "gestern";
  return formatDate(t);
}
function formatDeadline(d, now) {
  return `${formatDayLabel(d, now)} ${formatTime(d)}`;
}
function truncate(s, max) {
  return s.length <= max ? s : s.slice(0, Math.max(0, max - 1)).trimEnd() + "…";
}
function formatShortWhen(start, allDay, now) {
  const diff = dayDiff(now, start);
  const day = diff === 0 ? "" : diff === 1 ? "Morgen" : WEEKDAYS[start.getDay()];
  if (allDay) return diff === 0 ? "Heute" : day;
  return `${day ? day + " " : ""}${formatTime(start)}`;
}

// shared/src/ics.ts
function unfold(text) {
  return text.replace(/\r\n|\r/g, "\n").replace(/\n[ \t]/g, "").split("\n");
}
function parseLine(line) {
  let inQ = false;
  let colon = -1;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') inQ = !inQ;
    else if (line[i] === ":" && !inQ) {
      colon = i;
      break;
    }
  }
  if (colon < 0) return null;
  const head = line.slice(0, colon);
  const value = line.slice(colon + 1);
  const parts = head.split(";");
  const params = {};
  for (const p of parts.slice(1)) {
    const eq = p.indexOf("=");
    if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, "");
  }
  return { name: parts[0].toUpperCase(), params, value };
}
function unescapeText(v) {
  return v.replace(/\\n/gi, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\");
}
function tzOffset(utcMs, tz) {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
  const p = {};
  for (const x of dtf.formatToParts(new Date(utcMs))) if (x.type !== "literal") p[x.type] = +x.value;
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second);
  return asUtc - utcMs;
}
function zonedToUtc(y, mo, d, h, mi, s, tz) {
  if (!tz) return new Date(y, mo - 1, d, h, mi, s).getTime();
  try {
    const guess = Date.UTC(y, mo - 1, d, h, mi, s);
    let off = tzOffset(guess, tz);
    let t = guess - off;
    const off2 = tzOffset(t, tz);
    if (off2 !== off) t = guess - off2;
    return t;
  } catch {
    return new Date(y, mo - 1, d, h, mi, s).getTime();
  }
}
var WIN_TZ = {
  "W. Europe Standard Time": "Europe/Berlin",
  "Central Europe Standard Time": "Europe/Budapest",
  "Romance Standard Time": "Europe/Paris",
  "GMT Standard Time": "Europe/London",
  "Eastern Standard Time": "America/New_York",
  "Pacific Standard Time": "America/Los_Angeles",
  "Central Standard Time": "America/Chicago"
};
function parseIcsDate(p) {
  const v = p.value.trim();
  let m = /^(\d{4})(\d{2})(\d{2})$/.exec(v);
  if (m || p.params.VALUE === "DATE") {
    m = m ?? /^(\d{4})(\d{2})(\d{2})/.exec(v);
    if (!m) return null;
    return { ms: new Date(+m[1], +m[2] - 1, +m[3]).getTime(), allDay: true };
  }
  m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/.exec(v);
  if (!m) return null;
  const [y, mo, d, h, mi, s] = [+m[1], +m[2], +m[3], +m[4], +m[5], m[6] ? +m[6] : 0];
  if (m[7]) return { ms: Date.UTC(y, mo - 1, d, h, mi, s), allDay: false };
  const tzRaw = p.params.TZID;
  const tz = tzRaw ? WIN_TZ[tzRaw] ?? tzRaw.replace(/^\/+/, "") : void 0;
  return { ms: zonedToUtc(y, mo, d, h, mi, s, tz), allDay: false };
}
function parseDuration(v) {
  const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(v.trim());
  if (!m) return 0;
  const sign = m[1] === "-" ? -1 : 1;
  return sign * ((+(m[2] ?? 0) * 7 + +(m[3] ?? 0)) * 864e5 + +(m[4] ?? 0) * 36e5 + +(m[5] ?? 0) * 6e4 + +(m[6] ?? 0) * 1e3);
}
var DAY_CODES = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
function expandRule(ev, from, to, maxCount = 500) {
  const r = ev.rrule;
  const freq = r.FREQ;
  const interval = Math.max(1, parseInt(r.INTERVAL ?? "1", 10) || 1);
  const count = r.COUNT ? parseInt(r.COUNT, 10) : Infinity;
  let until = Infinity;
  if (r.UNTIL) {
    const u = parseIcsDate({ name: "UNTIL", params: {}, value: r.UNTIL });
    if (u) until = u.allDay ? u.ms + 864e5 - 1 : u.ms;
  }
  const byDay = r.BYDAY ? r.BYDAY.split(",").map((x) => x.trim().slice(-2)) : null;
  const start = new Date(ev.start.ms);
  const out = [];
  let n = 0;
  const push = (d) => {
    const t = d.getTime();
    if (t < ev.start.ms) return true;
    if (t > until || n >= count) return false;
    n++;
    if (t + ev.durationMs >= from && t <= to) out.push(t);
    return t <= to && out.length < maxCount;
  };
  const shift = (base, days) => {
    const d = new Date(base);
    d.setDate(d.getDate() + days);
    return d;
  };
  if (freq === "DAILY") {
    for (let i = 0; i < 5e3; i++) if (!push(shift(start, i * interval))) break;
  } else if (freq === "WEEKLY") {
    const days = byDay ? byDay.map((c) => DAY_CODES.indexOf(c)).filter((x) => x >= 0).sort() : [start.getDay()];
    const startDow = (start.getDay() + 6) % 7;
    const weekStart = shift(start, -startDow);
    const order = days.map((d) => (d + 6) % 7).sort((a, b) => a - b);
    outer: for (let w = 0; w < 2e3; w++) {
      for (const od of order) {
        const d = shift(weekStart, w * 7 * interval + od);
        if (!push(d)) break outer;
      }
    }
  } else if (freq === "MONTHLY") {
    for (let i = 0; i < 1200; i++) {
      const d = new Date(start);
      d.setDate(1);
      d.setMonth(start.getMonth() + i * interval);
      const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      if (start.getDate() > dim) continue;
      d.setDate(start.getDate());
      if (!push(d)) break;
    }
  } else if (freq === "YEARLY") {
    for (let i = 0; i < 200; i++) {
      const d = new Date(start);
      d.setFullYear(start.getFullYear() + i * interval);
      if (d.getMonth() !== start.getMonth()) continue;
      if (!push(d)) break;
    }
  } else {
    if (ev.start.ms + ev.durationMs >= from && ev.start.ms <= to) out.push(ev.start.ms);
  }
  return out;
}
function parseIcs(text, from, to, calendarLabel) {
  const lines = unfold(text);
  const raws = [];
  let cur = null;
  let calName;
  let depth = 0;
  for (const line of lines) {
    if (!line.trim()) continue;
    const p = parseLine(line);
    if (!p) continue;
    if (p.name === "BEGIN") {
      if (p.value.toUpperCase() === "VEVENT") {
        cur = { exdates: [], cancelled: false };
        depth = 0;
      } else if (cur) depth++;
      continue;
    }
    if (p.name === "END") {
      if (p.value.toUpperCase() === "VEVENT" && cur) {
        const start = cur.startProp ? parseIcsDate(cur.startProp) : null;
        if (start) {
          let dur = 0;
          if (cur.endProp) {
            const e = parseIcsDate(cur.endProp);
            if (e) dur = e.ms - start.ms;
          } else if (cur.durationMs) dur = cur.durationMs;
          else dur = start.allDay ? 864e5 : 0;
          raws.push({
            uid: cur.uid ?? `ics-${raws.length}`,
            summary: cur.summary ?? "(ohne Titel)",
            location: cur.location,
            description: cur.description,
            url: cur.url,
            start,
            durationMs: Math.max(0, dur),
            rrule: cur.rrule,
            exdates: cur.exdates ?? [],
            recurrenceId: cur.recurrenceId,
            cancelled: !!cur.cancelled
          });
        }
        cur = null;
      } else if (cur) depth--;
      continue;
    }
    if (!cur) {
      if (p.name === "X-WR-CALNAME") calName = unescapeText(p.value);
      continue;
    }
    if (depth > 0) continue;
    switch (p.name) {
      case "UID":
        cur.uid = p.value;
        break;
      case "SUMMARY":
        cur.summary = unescapeText(p.value);
        break;
      case "LOCATION":
        cur.location = unescapeText(p.value) || void 0;
        break;
      case "DESCRIPTION":
        cur.description = unescapeText(p.value) || void 0;
        break;
      case "URL":
        cur.url = p.value;
        break;
      case "DTSTART":
        cur.startProp = p;
        break;
      case "DTEND":
        cur.endProp = p;
        break;
      case "DURATION":
        cur.durationMs = parseDuration(p.value);
        break;
      case "STATUS":
        cur.cancelled = p.value.toUpperCase() === "CANCELLED";
        break;
      case "RRULE": {
        const r = {};
        for (const kv of p.value.split(";")) {
          const [k, v] = kv.split("=");
          if (k && v) r[k.toUpperCase()] = v.toUpperCase();
        }
        cur.rrule = r;
        break;
      }
      case "EXDATE":
        for (const v of p.value.split(",")) {
          const d = parseIcsDate({ ...p, value: v });
          if (d) cur.exdates.push(d.ms);
        }
        break;
      case "RECURRENCE-ID": {
        const d = parseIcsDate(p);
        if (d) cur.recurrenceId = d.ms;
        break;
      }
    }
  }
  const f = from.getTime();
  const t = to.getTime();
  const overrides = /* @__PURE__ */ new Map();
  for (const r of raws) if (r.recurrenceId !== void 0) {
    if (!overrides.has(r.uid)) overrides.set(r.uid, /* @__PURE__ */ new Set());
    overrides.get(r.uid).add(r.recurrenceId);
  }
  const label = calendarLabel ?? calName;
  const events = [];
  for (const r of raws) {
    if (r.cancelled) continue;
    const starts = r.rrule && r.recurrenceId === void 0 ? expandRule(r, f, t) : r.start.ms + r.durationMs >= f && r.start.ms <= t ? [r.start.ms] : [];
    const ex = new Set(r.exdates);
    const ov = overrides.get(r.uid);
    for (const s of starts) {
      if (ex.has(s)) continue;
      if (r.recurrenceId === void 0 && ov?.has(s)) continue;
      events.push({
        id: `ics:${r.uid}`,
        title: r.summary,
        start: new Date(s).toISOString(),
        end: new Date(s + r.durationMs).toISOString(),
        allDay: r.start.allDay,
        ...r.location ? { location: r.location } : {},
        ...r.description ? { notes: r.description } : {},
        ...label ? { calendar: label } : {},
        ...r.url ? { url: r.url } : {},
        source: "ics"
      });
    }
  }
  events.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  return { events, calendarName: calName };
}
function normalizeIcsUrl(url) {
  return url.trim().replace(/^webcals?:\/\//i, "https://");
}

// shared/src/stocks.ts
var CHART_RANGES = ["1T", "1W", "1M", "1J", "Max"];
var ProviderError = class extends Error {
  constructor(kind, message) {
    super(message);
    __publicField(this, "kind");
    this.kind = kind;
    this.name = "ProviderError";
  }
};
function friendlyError(e) {
  const kind = e instanceof ProviderError ? e.kind : e?.kind;
  switch (kind) {
    case "ratelimit":
      return "Abruflimit erreicht. Gespeicherte Werte werden angezeigt.";
    case "auth":
      return "API-Key ungültig. In den Einstellungen prüfen.";
    case "plan":
      return "Im kostenlosen Tarif der Datenquelle nicht enthalten.";
    case "network":
      return "Keine Verbindung. Erneut versuchen.";
    case "nodata":
      return "Keine Daten für dieses Kürzel.";
    case "nokey":
      return "Kein API-Key eingetragen.";
    default:
      return "Daten konnten nicht geladen werden. Erneut versuchen.";
  }
}
function ymd(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
async function safeGet(http2, url) {
  try {
    return await http2(url);
  } catch {
    throw new ProviderError("network", "Netzwerkfehler");
  }
}
var num2 = (v) => {
  const n = typeof v === "string" ? parseFloat(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : void 0;
};
function rangeStart(range, now) {
  const d = new Date(now);
  switch (range) {
    case "1T":
      d.setDate(d.getDate() - 4);
      return d;
    case "1W":
      d.setDate(d.getDate() - 7);
      return d;
    case "1M":
      d.setMonth(d.getMonth() - 1);
      return d;
    case "1J":
      d.setFullYear(d.getFullYear() - 1);
      return d;
    default:
      return /* @__PURE__ */ new Date(0);
  }
}
function trimCandles(c, range, now) {
  const sorted = [...c].filter((x) => Number.isFinite(x.c) && Number.isFinite(x.t)).sort((a, b) => a.t - b.t);
  if (range === "1T" && sorted.length) {
    const last = new Date(sorted[sorted.length - 1].t);
    const day = `${last.getUTCFullYear()}-${last.getUTCMonth()}-${last.getUTCDate()}`;
    return sorted.filter((x) => {
      const d = new Date(x.t);
      return `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}` === day;
    });
  }
  const from = rangeStart(range, now).getTime();
  return sorted.filter((x) => x.t >= from);
}
function createFinnhubProvider(apiKey, http2) {
  const base = "https://finnhub.io/api/v1";
  const tok = `token=${encodeURIComponent(apiKey)}`;
  const get = async (path, planOn403 = false) => {
    const r = await safeGet(http2, `${base}${path}${path.includes("?") ? "&" : "?"}${tok}`);
    if (r.status === 429) throw new ProviderError("ratelimit", "Rate-Limit");
    if (r.status === 403 && planOn403) throw new ProviderError("plan", "Nicht im Tarif");
    if (r.status === 401 || r.status === 403) throw new ProviderError("auth", "Kein Zugriff");
    if (r.status >= 400) throw new ProviderError("unknown", `HTTP ${r.status}`);
    const j = r.json;
    if (j && typeof j === "object" && !Array.isArray(j) && typeof j.error === "string") {
      const msg = j.error.toLowerCase();
      if (msg.includes("limit")) throw new ProviderError("ratelimit", j.error);
      if (msg.includes("access")) throw new ProviderError(planOn403 ? "plan" : "auth", j.error);
      throw new ProviderError(msg.includes("key") ? "auth" : "unknown", j.error);
    }
    return r.json;
  };
  return {
    name: "finnhub",
    label: "Finnhub",
    async quote(symbol) {
      const j = await get(`/quote?symbol=${encodeURIComponent(symbol)}`);
      if (!j || typeof j.c !== "number" || j.c === 0 && j.pc === 0) throw new ProviderError("nodata", symbol);
      return {
        symbol,
        price: j.c,
        change: typeof j.d === "number" ? j.d : j.c - j.pc,
        changePercent: typeof j.dp === "number" ? j.dp : j.pc ? (j.c - j.pc) / j.pc * 100 : 0,
        prevClose: j.pc,
        open: j.o,
        high: j.h,
        low: j.l,
        time: j.t ? j.t * 1e3 : Date.now()
      };
    },
    async news(symbol, from, to) {
      const j = await get(`/company-news?symbol=${encodeURIComponent(symbol)}&from=${ymd(from)}&to=${ymd(to)}`);
      if (!Array.isArray(j)) return [];
      return j.filter((n) => n && n.headline && n.url).map((n) => ({
        id: String(n.id ?? n.url),
        symbol,
        headline: String(n.headline),
        source: String(n.source ?? ""),
        url: String(n.url),
        datetime: Number(n.datetime) * 1e3,
        summary: n.summary ? String(n.summary) : void 0
      })).sort((a, b) => b.datetime - a.datetime);
    },
    async search(query) {
      const j = await get(`/search?q=${encodeURIComponent(query)}`);
      return (j?.result ?? []).map((r) => ({ symbol: r.symbol, description: r.description, type: r.type }));
    },
    async candles(symbol, range, now = /* @__PURE__ */ new Date()) {
      const res = { "1T": "5", "1W": "30", "1M": "D", "1J": "D", Max: "M" }[range];
      const from = Math.floor(rangeStart(range, now).getTime() / 1e3);
      const to = Math.floor(now.getTime() / 1e3);
      const j = await get(`/stock/candle?symbol=${encodeURIComponent(symbol)}&resolution=${res}&from=${from}&to=${to}`, true);
      if (!j || j.s !== "ok" || !j.c || !j.t) throw new ProviderError("nodata", symbol);
      return trimCandles(j.t.map((t, i) => ({ t: t * 1e3, c: j.c[i] })), range, now);
    },
    async stats(symbol) {
      const j = await get(`/stock/metric?symbol=${encodeURIComponent(symbol)}&metric=all`);
      const m = j?.metric ?? {};
      return {
        week52High: num2(m["52WeekHigh"]),
        week52Low: num2(m["52WeekLow"]),
        marketCapMio: num2(m.marketCapitalization),
        pe: num2(m.peTTM ?? m.peBasicExclExtraTTM),
        dividendYield: num2(m.dividendYieldIndicatedAnnual ?? m.currentDividendYieldTTM),
        beta: num2(m.beta)
      };
    }
  };
}
function createTwelveDataProvider(apiKey, http2) {
  const base = "https://api.twelvedata.com";
  const get = async (path) => {
    const r = await safeGet(http2, `${base}${path}&apikey=${encodeURIComponent(apiKey)}`);
    const j = r.json;
    const code = r.status !== 200 ? r.status : j && j.status === "error" ? Number(j.code) : 200;
    if (code === 429) throw new ProviderError("ratelimit", String(j?.message ?? "Limit"));
    if (code === 401) throw new ProviderError("auth", String(j?.message ?? "Key"));
    if (code === 403) throw new ProviderError("plan", String(j?.message ?? "Tarif"));
    if (code === 400 || code === 404) throw new ProviderError("nodata", String(j?.message ?? "Keine Daten"));
    if (code >= 400) throw new ProviderError("unknown", `HTTP ${code}`);
    return j ?? {};
  };
  const quoteRaw = (symbol) => get(`/quote?symbol=${encodeURIComponent(symbol)}`);
  return {
    name: "twelvedata",
    label: "Twelve Data",
    async quote(symbol) {
      const q = await quoteRaw(symbol);
      const price = num2(q.close);
      if (price === void 0) throw new ProviderError("nodata", symbol);
      const prev = num2(q.previous_close) ?? price;
      return {
        symbol,
        price,
        change: num2(q.change) ?? price - prev,
        changePercent: num2(q.percent_change) ?? (prev ? (price - prev) / prev * 100 : 0),
        prevClose: prev,
        open: num2(q.open),
        high: num2(q.high),
        low: num2(q.low),
        currency: typeof q.currency === "string" ? q.currency : void 0,
        time: num2(q.timestamp) ? num2(q.timestamp) * 1e3 : Date.now()
      };
    },
    async news() {
      return [];
    },
    async search(query) {
      const j = await get(`/symbol_search?symbol=${encodeURIComponent(query)}&outputsize=12`);
      return (j.data ?? []).map((r) => ({ symbol: r.symbol, description: `${r.instrument_name} (${r.exchange})`, type: r.instrument_type }));
    },
    async candles(symbol, range, now = /* @__PURE__ */ new Date()) {
      const p = { "1T": ["5min", 100], "1W": ["30min", 100], "1M": ["1day", 25], "1J": ["1day", 260], Max: ["1month", 5e3] }[range];
      const j = await get(`/time_series?symbol=${encodeURIComponent(symbol)}&interval=${p[0]}&outputsize=${p[1]}`);
      const tz = j.meta?.exchange_timezone;
      const list = (j.values ?? []).map((v) => {
        const m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}):(\d{2}))?$/.exec(v.datetime);
        const t = m ? zonedToUtc(+m[1], +m[2], +m[3], m[4] ? +m[4] : 16, m[5] ? +m[5] : 0, 0, tz) : NaN;
        return { t, c: parseFloat(v.close) };
      });
      if (!list.length) throw new ProviderError("nodata", symbol);
      return trimCandles(list, range, now);
    },
    async stats(symbol) {
      const q = await quoteRaw(symbol);
      const w = q.fifty_two_week ?? {};
      return {
        open: num2(q.open),
        high: num2(q.high),
        low: num2(q.low),
        prevClose: num2(q.previous_close),
        week52High: num2(w.high),
        week52Low: num2(w.low),
        volume: num2(q.volume),
        exchange: typeof q.exchange === "string" ? q.exchange : void 0,
        currency: typeof q.currency === "string" ? q.currency : void 0
      };
    }
  };
}
function createAlphaVantageProvider(apiKey, http2) {
  const base = "https://www.alphavantage.co/query";
  const get = async (params) => {
    const r = await safeGet(http2, `${base}?${params}&apikey=${encodeURIComponent(apiKey)}`);
    if (r.status === 429) throw new ProviderError("ratelimit", "Rate-Limit");
    if (r.status >= 400) throw new ProviderError("unknown", `HTTP ${r.status}`);
    const j = r.json;
    if (j && (typeof j.Note === "string" || typeof j.Information === "string")) {
      const info = String(j.Note ?? j.Information);
      if (/premium/i.test(info)) throw new ProviderError("plan", info);
      throw new ProviderError(/api key|apikey/i.test(info) && !/rate|limit|per day/i.test(info) ? "auth" : "ratelimit", info);
    }
    if (j && typeof j["Error Message"] === "string") throw new ProviderError("nodata", String(j["Error Message"]));
    return j;
  };
  const parseAvTime = (s) => {
    const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/.exec(s);
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : Date.now();
  };
  const series = (obj, tz) => Object.entries(obj ?? {}).map(([k, v]) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}):(\d{2}))?$/.exec(k);
    return { t: m ? zonedToUtc(+m[1], +m[2], +m[3], m[4] ? +m[4] : 16, m[5] ? +m[5] : 0, 0, tz) : NaN, c: parseFloat(v["4. close"]) };
  });
  return {
    name: "alphavantage",
    label: "Alpha Vantage",
    async quote(symbol) {
      const j = await get(`function=GLOBAL_QUOTE&symbol=${encodeURIComponent(symbol)}`);
      const q = j["Global Quote"] ?? {};
      const price = parseFloat(q["05. price"]);
      if (!Number.isFinite(price)) throw new ProviderError("nodata", symbol);
      return {
        symbol,
        price,
        change: parseFloat(q["09. change"]),
        changePercent: parseFloat(String(q["10. change percent"] ?? "0").replace("%", "")),
        prevClose: parseFloat(q["08. previous close"]),
        open: num2(q["02. open"]),
        high: num2(q["03. high"]),
        low: num2(q["04. low"]),
        time: q["07. latest trading day"] ? Date.parse(q["07. latest trading day"]) : Date.now()
      };
    },
    async news(symbol, from) {
      const t = `${ymd(from).replace(/-/g, "")}T0000`;
      const j = await get(`function=NEWS_SENTIMENT&tickers=${encodeURIComponent(symbol)}&time_from=${t}&sort=LATEST&limit=20`);
      const feed = j.feed ?? [];
      return feed.map((n) => ({ id: n.url, symbol, headline: n.title, source: n.source, url: n.url, datetime: parseAvTime(n.time_published), summary: n.summary }));
    },
    async search(query) {
      const j = await get(`function=SYMBOL_SEARCH&keywords=${encodeURIComponent(query)}`);
      const best = j.bestMatches ?? [];
      return best.map((b) => ({ symbol: b["1. symbol"], description: b["2. name"], type: b["3. type"] }));
    },
    async candles(symbol, range, now = /* @__PURE__ */ new Date()) {
      const tz = "America/New_York";
      if (range === "1T" || range === "1W") {
        const iv = range === "1T" ? "5min" : "60min";
        const j2 = await get(`function=TIME_SERIES_INTRADAY&symbol=${encodeURIComponent(symbol)}&interval=${iv}&outputsize=full`);
        return trimCandles(series(j2[`Time Series (${iv})`], tz), range, now);
      }
      if (range === "Max") {
        const j2 = await get(`function=TIME_SERIES_MONTHLY&symbol=${encodeURIComponent(symbol)}`);
        return trimCandles(series(j2["Monthly Time Series"], tz), range, now);
      }
      const j = await get(`function=TIME_SERIES_DAILY&symbol=${encodeURIComponent(symbol)}&outputsize=${range === "1J" ? "full" : "compact"}`);
      return trimCandles(series(j["Time Series (Daily)"], tz), range, now);
    },
    async stats(symbol) {
      const j = await get(`function=OVERVIEW&symbol=${encodeURIComponent(symbol)}`);
      const o = j;
      return {
        week52High: num2(o["52WeekHigh"]),
        week52Low: num2(o["52WeekLow"]),
        marketCapMio: num2(o.MarketCapitalization) !== void 0 ? num2(o.MarketCapitalization) / 1e6 : void 0,
        pe: num2(o.PERatio),
        dividendYield: num2(o.DividendYield) !== void 0 ? num2(o.DividendYield) * 100 : void 0,
        beta: num2(o.Beta),
        exchange: o.Exchange,
        currency: o.Currency
      };
    }
  };
}
function createProvider(name, apiKey, http2) {
  if (!apiKey) return null;
  if (name === "finnhub") return createFinnhubProvider(apiKey, http2);
  if (name === "twelvedata") return createTwelveDataProvider(apiKey, http2);
  if (name === "alphavantage") return createAlphaVantageProvider(apiKey, http2);
  return null;
}
function thresholdFor(item, config) {
  return item.thresholdPercent ?? config.stocks.defaultThresholdPercent;
}
function checkThresholds(watchlist, quotes, config, allItems = false) {
  const out = [];
  for (const w of watchlist) {
    if (!allItems && !w.important) continue;
    const q = quotes[w.symbol];
    if (!q || !Number.isFinite(q.changePercent)) continue;
    const th = thresholdFor(w, config);
    if (Math.abs(q.changePercent) >= th)
      out.push({ symbol: w.symbol, name: w.name, changePercent: q.changePercent, threshold: th, direction: q.changePercent > 0 ? "hoch" : "runter" });
  }
  return out.sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent));
}
function topNews(items, n) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const it of [...items].sort((a, b) => b.datetime - a.datetime)) {
    const k = it.headline.trim().toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(it);
    if (out.length >= n) break;
  }
  return out;
}
function guessTvSymbol(item) {
  if (item.tvSymbol) return item.tvSymbol;
  const s = item.symbol.toUpperCase();
  if (s.includes(":")) return s;
  const m = /^([A-Z0-9.-]+?)\.([A-Z]{1,3})$/.exec(s);
  if (m) {
    const ex = { DE: "XETR", F: "FWB", L: "LSE", PA: "EURONEXT", AS: "EURONEXT", SW: "SIX", MI: "MIL", TO: "TSX", VI: "VIE" };
    if (ex[m[2]]) return `${ex[m[2]]}:${m[1]}`;
  }
  return s;
}
function guessCurrency(item) {
  if (item.currency) return item.currency;
  const s = item.symbol.toUpperCase();
  if (/\.(DE|F|PA|AS|MI|VI|MC|BR)$/.test(s)) return "EUR";
  if (/\.L$/.test(s)) return "GBP";
  if (/\.SW$/.test(s)) return "CHF";
  return "USD";
}
function isValidIsin(isin) {
  const s = isin.trim().toUpperCase();
  if (!/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(s)) return false;
  const digits = s.split("").map((c) => /[A-Z]/.test(c) ? String(c.charCodeAt(0) - 55) : c).join("");
  let sum = 0;
  let dbl = true;
  for (let i = digits.length - 2; i >= 0; i--) {
    let d = +digits[i];
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return (10 - sum % 10) % 10 === +s[11];
}

// shared/src/market.ts
function emptyCache() {
  return { quotes: {}, news: {} };
}
async function loadMarket(provider, config, cacheIn, opts = {}) {
  const now = (opts.now ?? /* @__PURE__ */ new Date()).getTime();
  let cache = cacheIn && cacheIn.quotes ? cacheIn : emptyCache();
  if (cache.provider && cache.provider !== provider.name) cache = emptyCache();
  cache = { provider: provider.name, quotes: { ...cache.quotes }, news: { ...cache.news ?? {} } };
  const maxAge = config.general.refreshMinutes * 6e4;
  const items = opts.onlySymbols ? config.watchlist.filter((w) => opts.onlySymbols.includes(w.symbol)) : config.watchlist;
  const quotes = {};
  const news = {};
  const stale = /* @__PURE__ */ new Set();
  const messages = /* @__PURE__ */ new Set();
  let blocked = false;
  const fail = (e) => {
    messages.add(friendlyError(e));
    const kind = e instanceof ProviderError ? e.kind : "unknown";
    if (kind === "ratelimit" || kind === "network" || kind === "auth") blocked = true;
  };
  for (const w of items) {
    const c = cache.quotes[w.symbol];
    if (c && !opts.force && now - c.fetchedAt < maxAge) {
      quotes[w.symbol] = c.quote;
      continue;
    }
    if (!blocked) {
      try {
        const q = await provider.quote(w.symbol);
        if (!q.currency && w.currency) q.currency = w.currency;
        quotes[w.symbol] = q;
        cache.quotes[w.symbol] = { quote: q, fetchedAt: now };
        continue;
      } catch (e) {
        if (e instanceof ProviderError && e.kind === "nodata") messages.add(`${w.symbol}: ${friendlyError(e)}`);
        else fail(e);
      }
    }
    if (c) {
      quotes[w.symbol] = c.quote;
      stale.add(w.symbol);
    }
  }
  if (opts.withNews) {
    const from = new Date(now - config.stocks.newsDays * 864e5);
    const to = new Date(now);
    for (const w of items.filter((x) => x.important)) {
      const c = cache.news[w.symbol];
      if (c && !opts.force && now - c.fetchedAt < maxAge * 2) {
        news[w.symbol] = topNews(c.items, config.stocks.newsPerStock);
        continue;
      }
      if (!blocked) {
        try {
          const list = topNews(await provider.news(w.symbol, from, to), 10);
          cache.news[w.symbol] = { items: list, fetchedAt: now };
          news[w.symbol] = topNews(list, config.stocks.newsPerStock);
          continue;
        } catch (e) {
          if (!(e instanceof ProviderError && e.kind === "nodata")) fail(e);
        }
      }
      if (c) {
        news[w.symbol] = topNews(c.items, config.stocks.newsPerStock);
        stale.add(w.symbol);
      }
    }
  }
  const keep = new Set(config.watchlist.map((w) => w.symbol));
  for (const k of Object.keys(cache.quotes)) if (!keep.has(k)) delete cache.quotes[k];
  for (const k of Object.keys(cache.news)) if (!keep.has(k)) delete cache.news[k];
  const times = Object.keys(quotes).map((s) => cache.quotes[s]?.fetchedAt).filter((x) => !!x);
  return {
    quotes,
    news,
    stale: [...stale],
    messages: [...messages],
    cache,
    fetchedAt: times.length ? Math.min(...times) : null
  };
}
function emptyDetailCache() {
  return { candles: {}, stats: {} };
}
function candleTtl(range, refreshMinutes) {
  if (range === "1T") return refreshMinutes * 6e4;
  if (range === "1W") return Math.max(refreshMinutes, 60) * 6e4;
  return 12 * 36e5;
}
function prepDetail(cacheIn) {
  const c = cacheIn && cacheIn.candles ? cacheIn : emptyDetailCache();
  return { candles: { ...c.candles }, stats: { ...c.stats ?? {} } };
}
async function loadCandles(provider, symbol, range, cacheIn, opts = {}) {
  const now = opts.now ?? /* @__PURE__ */ new Date();
  const cache = prepDetail(cacheIn);
  const key = `${provider.name}|${symbol}|${range}`;
  const hit = cache.candles[key];
  if (hit && !opts.force && now.getTime() - hit.fetchedAt < candleTtl(range, opts.refreshMinutes ?? 30)) {
    return { value: hit.candles, stale: false, message: null, cache };
  }
  try {
    const candles = await provider.candles(symbol, range, now);
    cache.candles[key] = { candles, fetchedAt: now.getTime() };
    return { value: candles, stale: false, message: null, cache };
  } catch (e) {
    return { value: hit ? hit.candles : null, stale: !!hit, message: friendlyError(e), cache };
  }
}
async function loadStats(provider, symbol, cacheIn, opts = {}) {
  const now = opts.now ?? /* @__PURE__ */ new Date();
  const cache = prepDetail(cacheIn);
  const key = `${provider.name}|${symbol}`;
  const hit = cache.stats[key];
  if (hit && !opts.force && now.getTime() - hit.fetchedAt < 12 * 36e5) return { value: hit.stats, stale: false, message: null, cache };
  try {
    const stats = await provider.stats(symbol);
    cache.stats[key] = { stats, fetchedAt: now.getTime() };
    return { value: stats, stale: false, message: null, cache };
  } catch (e) {
    return { value: hit ? hit.stats : null, stale: !!hit, message: friendlyError(e), cache };
  }
}
function seriesChange(candles, basis) {
  if (!candles.length) return null;
  const first = basis ?? candles[0].c;
  const last = candles[candles.length - 1].c;
  if (!first) return null;
  return { abs: last - first, pct: (last - first) / first * 100 };
}

// shared/src/csv.ts
function detectDelimiter(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim()).slice(0, 10);
  const cands = [";", "	", ",", "|"];
  let best = ",";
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
function splitLine(line, d) {
  return parseRows(line, d)[0] ?? [];
}
function parseRows(text, d) {
  const rows = [];
  let row = [];
  let field = "";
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
    } else if (ch === '"' && field.trim() === "") {
      inQ = true;
      field = "";
    } else if (ch === d) {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c !== ""));
}
function parseCsv(text, delimiter) {
  const clean = text.replace(/^\uFEFF/, "");
  const d = delimiter ?? detectDelimiter(clean);
  let rows = parseRows(clean, d);
  if (rows.length && /^sep=/i.test(rows[0][0] ?? "")) rows = rows.slice(1);
  let h = 0;
  while (h < rows.length - 1 && rows[h].filter((c) => c && !/^[-+\d.,\s%€$]+$/.test(c)).length < 2) h++;
  const headers = (rows[h] ?? []).map((x, i) => x || `Spalte ${i + 1}`);
  const width = headers.length;
  const body = rows.slice(h + 1).map((r) => {
    const x = r.slice(0, width);
    while (x.length < width) x.push("");
    return x;
  });
  return { delimiter: d, headers, rows: body };
}
function parseNumber(raw, style) {
  if (raw === void 0 || raw === null) return null;
  let s = String(raw).trim();
  if (!s) return null;
  let neg = false;
  if (/^\(.*\)$/.test(s)) {
    neg = true;
    s = s.slice(1, -1);
  }
  s = s.replace(/[€$£%]|EUR|USD|CHF|GBP|Stk\.?|St\.?/gi, "").replace(/[\s\u00a0']/g, "");
  if (s.startsWith("-")) {
    neg = !neg;
    s = s.slice(1);
  } else if (s.startsWith("+")) s = s.slice(1);
  if (!/^[\d.,]+$/.test(s)) return null;
  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  let st = style;
  if (lastComma >= 0 && lastDot >= 0) st = lastComma > lastDot ? "komma" : "punkt";
  else if (!st) {
    if (lastComma >= 0) st = /^\d{1,3}(,\d{3})+$/.test(s) ? "punkt" : "komma";
    else if (lastDot >= 0) st = /^\d{1,3}(\.\d{3})+$/.test(s) && s.split(".").length > 2 ? "komma" : "punkt";
    else st = "punkt";
  }
  const norm = st === "komma" ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  if ((norm.match(/\./g) ?? []).length > 1) return null;
  const n = Number(norm);
  return Number.isFinite(n) ? neg ? -n : n : null;
}
function detectDecimalStyle(table) {
  let komma = 0;
  let punkt = 0;
  for (const r of table.rows.slice(0, 50))
    for (const c of r) {
      if (/^-?[\d.]*\d,\d{1,4}$/.test(c.replace(/[\s€$%]|EUR|USD/g, ""))) komma++;
      else if (/^-?[\d,]*\d\.\d{1,4}$/.test(c.replace(/[\s€$%]|EUR|USD/g, ""))) punkt++;
    }
  if (komma === punkt) return table.delimiter === ";" ? "komma" : "punkt";
  return komma > punkt ? "komma" : "punkt";
}
var FIELD_LABEL = {
  name: "Name",
  isin: "ISIN",
  ticker: "Ticker/Kürzel",
  quantity: "Stückzahl",
  avgPrice: "Einstandskurs (pro Stück)",
  totalCost: "Einstandswert (gesamt)",
  currency: "Währung",
  type: "Art (Kauf/Verkauf)"
};
var SYNONYMS = {
  name: ["name", "wertpapier", "bezeichnung", "titel", "instrument", "security", "asset", "produkt", "description", "wertpapiername"],
  isin: ["isin"],
  ticker: ["ticker", "symbol", "kuerzel", "kürzel", "wkn/ticker"],
  quantity: ["stueck", "stück", "stk", "anzahl", "menge", "quantity", "shares", "bestand", "nominale", "units", "qty", "stückzahl"],
  avgPrice: ["einstandskurs", "kaufkurs", "durchschnittskurs", "avg", "average", "kurs", "preis", "price", "einstandspreis", "buy in", "buyin", "cost basis per share", "einstand/stk"],
  totalCost: ["einstandswert", "kaufwert", "investiert", "betrag", "amount", "cost basis", "total cost", "gesamtkosten", "einstand"],
  currency: ["waehrung", "währung", "currency", "whg"],
  type: ["typ", "type", "art", "transaktion", "transaction", "vorgang", "buchungsart"]
};
function normHeader(h) {
  return h.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/[_\-()]/g, " ").replace(/\s+/g, " ").trim();
}
function guessMapping(table) {
  const m = {};
  const used = /* @__PURE__ */ new Set();
  const headers = table.headers.map(normHeader);
  const order = ["isin", "ticker", "currency", "type", "quantity", "avgPrice", "totalCost", "name"];
  for (const f of order) {
    const syns = SYNONYMS[f].map(normHeader);
    const tests = [
      (h, s) => h === s,
      (h, s) => h.startsWith(s + " ") || h.startsWith(s),
      (h, s) => h.includes(s)
    ];
    outer: for (const t of tests)
      for (const s of syns)
        for (let i = 0; i < headers.length; i++) {
          if (used.has(i)) continue;
          if ((f === "avgPrice" || f === "quantity") && /wert|value|aktuell|current|markt|letzt|last/.test(headers[i])) continue;
          if (f === "totalCost" && /aktuell|current|markt/.test(headers[i])) continue;
          if (t(headers[i], s)) {
            m[f] = i;
            used.add(i);
            break outer;
          }
        }
  }
  if (m.isin === void 0) {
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
var BUY = /kauf|buy|sparplan|savings|einbuchung|zugang|purchase/i;
var SELL = /verkauf|sell|ausbuchung|abgang|sale/i;
function toHoldings(table, mapping, style) {
  const ds = style ?? detectDecimalStyle(table);
  const errors = [];
  if (mapping.quantity === void 0) {
    return { holdings: [], errors: [{ row: 0, message: "Bitte die Spalte „Stückzahl“ zuordnen." }], mode: "bestand" };
  }
  if (mapping.name === void 0 && mapping.isin === void 0 && mapping.ticker === void 0) {
    return { holdings: [], errors: [{ row: 0, message: "Bitte Name, ISIN oder Ticker zuordnen." }], mode: "bestand" };
  }
  const get = (r, f) => mapping[f] !== void 0 ? (r[mapping[f]] ?? "").trim() : "";
  const isTx = mapping.type !== void 0 && table.rows.some((r) => BUY.test(get(r, "type")) || SELL.test(get(r, "type")));
  const map = /* @__PURE__ */ new Map();
  const list = [];
  table.rows.forEach((r, idx) => {
    const rowNo = idx + 1;
    const name = get(r, "name");
    const isinRaw = get(r, "isin").toUpperCase().replace(/\s/g, "");
    const isin = /^[A-Z]{2}[A-Z0-9]{9}\d$/.test(isinRaw) ? isinRaw : void 0;
    const ticker = get(r, "ticker").toUpperCase() || void 0;
    if (!name && !isin && !ticker) {
      return;
    }
    if (/^(summe|gesamt|total)\b/i.test(name)) return;
    let qty = parseNumber(get(r, "quantity"), ds);
    if (qty === null) {
      errors.push({ row: rowNo, message: `Stückzahl „${get(r, "quantity")}“ ist keine Zahl` });
      return;
    }
    let avg = parseNumber(get(r, "avgPrice"), ds) ?? void 0;
    const total = parseNumber(get(r, "totalCost"), ds);
    if (avg === void 0 && total !== null && qty !== 0) avg = Math.abs(total) / Math.abs(qty);
    const currency = get(r, "currency").toUpperCase() || void 0;
    const label = name || ticker || isin;
    if (isTx) {
      const t = get(r, "type");
      const sell = SELL.test(t);
      const buy = !sell && BUY.test(t);
      if (!buy && !sell) return;
      qty = Math.abs(qty);
      const key = isin ?? ticker ?? name.toLowerCase();
      const h = map.get(key) ?? { rows: [], name: label, isin, ticker, quantity: 0, currency, cost: 0, boughtQty: 0 };
      h.rows.push(rowNo);
      if (buy) {
        h.quantity += qty;
        if (avg !== void 0) {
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
    list.push({ rows: [rowNo], name: label, isin, ticker, quantity: qty, ...avg !== void 0 ? { avgPrice: avg } : {}, ...currency ? { currency } : {} });
  });
  if (isTx) {
    for (const h of map.values()) {
      const q = Math.round(h.quantity * 1e6) / 1e6;
      if (q <= 0) continue;
      const { cost, boughtQty, ...rest } = h;
      list.push({ ...rest, quantity: q, ...boughtQty > 0 ? { avgPrice: cost / boughtQty } : {} });
    }
  }
  return { holdings: list, errors, mode: isTx ? "transaktionen" : "bestand" };
}
function computePortfolio(holdings, prices, opts = {}) {
  const base = (opts.baseCurrency ?? "EUR").toUpperCase();
  const fx = (amount, from) => {
    const f = from.toUpperCase();
    if (f === base) return amount;
    if (f === "USD" && base === "EUR" && opts.usdToEur) return amount * opts.usdToEur;
    if (f === "EUR" && base === "USD" && opts.usdToEur) return amount / opts.usdToEur;
    return void 0;
  };
  const positions = holdings.map((h) => {
    const p = h.symbol ? prices[h.symbol] : void 0;
    const pv = { holding: h };
    if (p && Number.isFinite(p.price)) {
      pv.price = p.price;
      pv.priceCurrency = p.currency ?? "USD";
      pv.value = fx(p.price * h.quantity, pv.priceCurrency);
    }
    if (h.avgPrice !== void 0) pv.cost = fx(h.avgPrice * h.quantity, h.currency || base);
    if (pv.value !== void 0 && pv.cost !== void 0) {
      pv.pl = pv.value - pv.cost;
      pv.plPercent = pv.cost ? pv.pl / pv.cost * 100 : void 0;
    }
    return pv;
  });
  const totalValue = positions.reduce((s, p) => s + (p.value ?? 0), 0);
  for (const p of positions) if (p.value !== void 0 && totalValue > 0) p.share = p.value / totalValue * 100;
  const withBoth = positions.filter((p) => p.value !== void 0 && p.cost !== void 0);
  const totalCost = withBoth.reduce((s, p) => s + p.cost, 0);
  const totalPl = withBoth.reduce((s, p) => s + p.pl, 0);
  return {
    positions: positions.sort((a, b) => (b.value ?? -1) - (a.value ?? -1)),
    totalValue,
    totalCost,
    totalPl,
    totalPlPercent: totalCost ? totalPl / totalCost * 100 : null,
    missingPrices: positions.filter((p) => p.value === void 0).length
  };
}

// scriptable/src/lib.entry.js
var VERSION = "1.0.0";
var DIR_NAME = "Cockpit";
var KEYCHAIN_KEY = "cockpit.aktien.apikey";
var NOTIFY_THREAD = "cockpit-aufgaben";
function fm() {
  try {
    return FileManager.iCloud();
  } catch (e) {
    return FileManager.local();
  }
}
function dirPath() {
  const f = fm();
  const d = f.joinPath(f.documentsDirectory(), DIR_NAME);
  if (!f.fileExists(d)) f.createDirectory(d, true);
  return d;
}
async function readJson(name, fallback) {
  const f = fm();
  const p = f.joinPath(dirPath(), name);
  if (!f.fileExists(p)) return fallback;
  try {
    if (typeof f.isFileStoredIniCloud === "function" && f.isFileStoredIniCloud(p) && !f.isFileDownloaded(p)) {
      await f.downloadFileFromiCloud(p);
    }
    return JSON.parse(f.readString(p));
  } catch (e) {
    return fallback;
  }
}
function writeJson(name, obj) {
  const f = fm();
  f.writeString(f.joinPath(dirPath(), name), JSON.stringify(obj, null, 2));
}
function configExists() {
  const f = fm();
  return f.fileExists(f.joinPath(dirPath(), "config.json"));
}
async function loadConfig() {
  const raw = await readJson("config.json", null);
  if (!raw) return { config: defaultConfig(), warnings: [], isDefault: true };
  const r = validateConfig(raw);
  return { config: r.config, warnings: r.warnings, isDefault: false };
}
function saveConfig(config) {
  writeJson("config.json", config);
}
function importConfigText(text) {
  const r = parseConfigText(text);
  saveConfig(r.config);
  return r;
}
async function loadState() {
  const s = await readJson("status.json", null);
  return { doneIds: Array.isArray(s && s.doneIds) ? s.doneIds : [] };
}
function saveState(state) {
  writeJson("status.json", { doneIds: state.doneIds.slice(-500) });
}
function getApiKey() {
  try {
    return Keychain.contains(KEYCHAIN_KEY) ? Keychain.get(KEYCHAIN_KEY) : null;
  } catch (e) {
    return null;
  }
}
function setApiKey(v) {
  if (v && v.trim()) Keychain.set(KEYCHAIN_KEY, v.trim());
  else if (Keychain.contains(KEYCHAIN_KEY)) Keychain.remove(KEYCHAIN_KEY);
}
async function http(url) {
  const req = new Request(url);
  req.timeoutInterval = 15;
  let json = null;
  try {
    json = await req.loadJSON();
  } catch (e) {
    if (!req.response || !req.response.statusCode) throw e;
  }
  return { status: req.response && req.response.statusCode || 0, json };
}
function makeProvider(config) {
  return createProvider(config.stocks.provider, getApiKey(), http);
}
async function loadMarketCached(config, opts) {
  const provider = makeProvider(config);
  if (!provider) return { quotes: {}, news: {}, stale: [], messages: [], noKey: true, fetchedAt: null };
  const cache = await readJson("aktien-cache.json", null);
  const res = await loadMarket(provider, config, cache, opts || {});
  try {
    writeJson("aktien-cache.json", res.cache);
  } catch (e) {
  }
  res.noKey = false;
  return res;
}
function toCalEvent(e) {
  return {
    id: e.identifier,
    title: e.title || "(ohne Titel)",
    start: e.startDate.toISOString(),
    end: e.endDate ? e.endDate.toISOString() : void 0,
    allDay: !!e.isAllDay,
    location: e.location || void 0,
    notes: e.notes || void 0,
    calendar: e.calendar ? e.calendar.title : void 0,
    source: "scriptable"
  };
}
async function getEvents(config, now, days) {
  now = now || /* @__PURE__ */ new Date();
  const span = days || config.general.daysAhead;
  const end = new Date(now.getTime() + span * 864e5);
  try {
    let cals = await Calendar.forEvents();
    const wanted = (config.calendars.include || []).map((s) => s.toLowerCase());
    if (wanted.length) cals = cals.filter((c) => wanted.includes(String(c.title).toLowerCase()));
    const start = new Date(now.getTime() - 12 * 36e5);
    const raw = await CalendarEvent.between(start, end, cals);
    const events = upcomingEvents(raw.map(toCalEvent), now, span);
    return { events, denied: false, hint: wanted.length && !cals.length ? "Keiner der gewählten Kalender gefunden." : null };
  } catch (e) {
    return { events: [], denied: true, hint: "Kein Zugriff auf den Kalender. In den iPhone-Einstellungen unter Scriptable erlauben." };
  }
}
async function getActionItems(config, now) {
  now = now || /* @__PURE__ */ new Date();
  const { events, denied, hint } = await getEvents(config, now);
  const state = await loadState();
  const manual = (config.tasks || []).map((t) => ({
    id: t.id,
    title: t.title,
    deadline: t.deadline,
    done: false,
    createdAt: ""
  }));
  const items = buildActionItems(events, config, { now, doneIds: state.doneIds, manualTasks: manual });
  return { items, events, denied, hint, state };
}
function deadlineText(iso, now) {
  return formatDeadline(new Date(iso), now || /* @__PURE__ */ new Date());
}
var LERN_ID = "cockpit-lernen";
async function lernErinnerungPlanen(config) {
  const zeit = config.lernen && config.lernen.erinnerung;
  Notification.removePending([LERN_ID]);
  if (!zeit) return false;
  const [h, m] = zeit.split(":").map(Number);
  const n = new Notification();
  n.identifier = LERN_ID;
  n.threadIdentifier = LERN_ID;
  n.title = "Serbisch üben";
  n.body = "Eine Lektion oder kurz wiederholen.";
  n.sound = "default";
  n.openURL = config.lernen.url || void 0;
  n.setDailyTrigger(h, m, true);
  await n.schedule();
  return true;
}
function palette(config) {
  const theme = config && config.general && config.general.theme || "auto";
  const pick = (light, dark) => {
    if (theme === "hell") return new Color(light);
    if (theme === "dunkel") return new Color(dark);
    return Color.dynamic(new Color(light), new Color(dark));
  };
  return {
    bg: pick("#FFFFFF", "#16181D"),
    text: pick("#14161B", "#ECEEF2"),
    sub: pick("#636B78", "#9198A5"),
    accent: pick("#2F5BD8", "#7C9BFF"),
    red: pick("#C42B2B", "#FF6961"),
    redBg: pick("#FBEDED", "#3A2224"),
    green: pick("#1E7F4F", "#4CC38A"),
    line: pick("#E3E6EB", "#2B2F37")
  };
}
function fonts() {
  return {
    title: Font.boldSystemFont(15),
    big: Font.boldSystemFont(17),
    body: Font.systemFont(14),
    bodyBold: Font.semiboldSystemFont(14),
    small: Font.systemFont(11),
    tiny: Font.systemFont(9)
  };
}
function familyOf(cfg) {
  return cfg && cfg.widgetFamily || "medium";
}
function SFSymbolImage(name, size) {
  const s = SFSymbol.named(name);
  s.applyFont(Font.systemFont(size || 20));
  return s.image;
}
function addSymbol(stack, name, size, color) {
  const s = SFSymbol.named(name);
  if (!s) return null;
  s.applyFont(Font.systemFont(size));
  const img = stack.addImage(s.image);
  img.imageSize = new Size(size, size);
  if (color) img.tintColor = color;
  return img;
}
function addDisclaimer(widget, pal) {
  const t = widget.addText(DISCLAIMER);
  t.font = Font.systemFont(8);
  t.textColor = pal.sub;
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.6;
}
async function showAlert(title, message, buttons) {
  const a = new Alert();
  a.title = title;
  a.message = message || "";
  (buttons || ["OK"]).forEach((b) => a.addAction(b));
  return a.presentAlert();
}
