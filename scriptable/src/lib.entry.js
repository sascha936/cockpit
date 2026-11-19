/* global FileManager, Keychain, Request, Calendar, CalendarEvent, Color, Font, Alert, Device, config */
/**
 * Scriptable-spezifische Hilfen + die geteilte Logik aus shared/src.
 * Wird von tools/build-scriptable.mjs zu scriptable/lib.js gebündelt.
 */
export * from '../../shared/src/index';
import {
  createProvider,
  demoEvents,
  loadMarket,
  parseConfigText,
  validateConfig,
  defaultConfig,
  configToText,
  formatDeadline,
  buildActionItems,
  upcomingEvents,
  DISCLAIMER,
} from '../../shared/src/index';

export const VERSION = '1.0.0';
export const DIR_NAME = 'Cockpit';
export const KEYCHAIN_KEY = 'cockpit.aktien.apikey';
export const NOTIFY_THREAD = 'cockpit-aufgaben';

// ---------- Dateien (iCloud-Ordner von Scriptable, sonst lokal) ----------

export function fm() {
  try {
    return FileManager.iCloud();
  } catch (e) {
    return FileManager.local();
  }
}

export function dirPath() {
  const f = fm();
  const d = f.joinPath(f.documentsDirectory(), DIR_NAME);
  if (!f.fileExists(d)) f.createDirectory(d, true);
  return d;
}

export async function readJson(name, fallback) {
  const f = fm();
  const p = f.joinPath(dirPath(), name);
  if (!f.fileExists(p)) return fallback;
  try {
    if (typeof f.isFileStoredIniCloud === 'function' && f.isFileStoredIniCloud(p) && !f.isFileDownloaded(p)) {
      await f.downloadFileFromiCloud(p);
    }
    return JSON.parse(f.readString(p));
  } catch (e) {
    return fallback;
  }
}

export function writeJson(name, obj) {
  const f = fm();
  f.writeString(f.joinPath(dirPath(), name), JSON.stringify(obj, null, 2));
}

export function configExists() {
  const f = fm();
  return f.fileExists(f.joinPath(dirPath(), 'config.json'));
}

/** Konfiguration laden; ohne Datei → Beispielwerte (isDefault = true). */
export async function loadConfig() {
  const raw = await readJson('config.json', null);
  if (!raw) return { config: defaultConfig(), warnings: [], isDefault: true };
  const r = validateConfig(raw);
  return { config: r.config, warnings: r.warnings, isDefault: false };
}

export function saveConfig(config) {
  writeJson('config.json', config);
}

export function importConfigText(text) {
  const r = parseConfigText(text);
  saveConfig(r.config);
  return r;
}

export { configToText };

// ---------- Zustand (abgehakte Aufgaben) ----------

export async function loadState() {
  const s = await readJson('status.json', null);
  return { doneIds: Array.isArray(s && s.doneIds) ? s.doneIds : [] };
}

export function saveState(state) {
  // nur die letzten 500 IDs behalten
  writeJson('status.json', { doneIds: state.doneIds.slice(-500) });
}

// ---------- API-Key (Keychain, nie in Dateien) ----------

export function getApiKey() {
  try {
    return Keychain.contains(KEYCHAIN_KEY) ? Keychain.get(KEYCHAIN_KEY) : null;
  } catch (e) {
    return null;
  }
}
export function setApiKey(v) {
  if (v && v.trim()) Keychain.set(KEYCHAIN_KEY, v.trim());
  else if (Keychain.contains(KEYCHAIN_KEY)) Keychain.remove(KEYCHAIN_KEY);
}

// ---------- HTTP & Aktien ----------

export async function http(url) {
  const req = new Request(url);
  req.timeoutInterval = 15;
  let json = null;
  try {
    json = await req.loadJSON();
  } catch (e) {
    if (!req.response || !req.response.statusCode) throw e;
  }
  return { status: (req.response && req.response.statusCode) || 0, json };
}

/** Provider gemäß Konfiguration; ohne Key automatisch Demo-Daten. */
export function makeProvider(config) {
  return createProvider(config.stocks.provider, getApiKey(), http);
}

export function isDemo(config) {
  return makeProvider(config).name === 'mock';
}

export async function loadMarketCached(config, opts) {
  const provider = makeProvider(config);
  const cache = await readJson('aktien-cache.json', null);
  const res = await loadMarket(provider, config, cache, opts || {});
  try {
    writeJson('aktien-cache.json', res.cache);
  } catch (e) {
    /* Cache optional */
  }
  res.demo = provider.name === 'mock';
  return res;
}

// ---------- Kalender ----------

export function toCalEvent(e) {
  return {
    id: e.identifier,
    title: e.title || '(ohne Titel)',
    start: e.startDate.toISOString(),
    end: e.endDate ? e.endDate.toISOString() : undefined,
    allDay: !!e.isAllDay,
    location: e.location || undefined,
    notes: e.notes || undefined,
    calendar: e.calendar ? e.calendar.title : undefined,
    source: 'scriptable',
  };
}

/**
 * Termine vom iPhone-Kalender. Fällt auf Demo-Termine zurück, wenn kein Zugriff besteht.
 * Rückgabe: { events, demo, hint }
 */
export async function getEvents(config, now, days) {
  now = now || new Date();
  const span = days || config.general.daysAhead;
  const end = new Date(now.getTime() + span * 86400000);
  try {
    let cals = await Calendar.forEvents();
    const wanted = (config.calendars.include || []).map((s) => s.toLowerCase());
    if (wanted.length) cals = cals.filter((c) => wanted.includes(String(c.title).toLowerCase()));
    const start = new Date(now.getTime() - 12 * 3600000);
    const raw = await CalendarEvent.between(start, end, cals);
    const events = upcomingEvents(raw.map(toCalEvent), now, span);
    return { events, demo: false, hint: wanted.length && !cals.length ? 'Keiner der gewählten Kalender gefunden.' : null };
  } catch (e) {
    return {
      events: upcomingEvents(demoEvents(now), now, span),
      demo: true,
      hint: 'Kein Kalenderzugriff – Demo-Termine. Erlaube Scriptable den Kalender in den iPhone-Einstellungen.',
    };
  }
}

/** Aufgaben aus Kalender + exportierten manuellen Aufgaben. */
export async function getActionItems(config, now) {
  now = now || new Date();
  const { events, demo, hint } = await getEvents(config, now);
  const state = await loadState();
  const manual = (config.tasks || []).map((t) => ({
    id: t.id,
    title: t.title,
    deadline: t.deadline,
    done: false,
    createdAt: '',
  }));
  const items = buildActionItems(events, config, { now, doneIds: state.doneIds, manualTasks: manual });
  return { items, events, demo, hint, state };
}

export function deadlineText(iso, now) {
  return formatDeadline(new Date(iso), now || new Date());
}

// ---------- Widget-Optik ----------

export function palette(config) {
  const theme = (config && config.general && config.general.theme) || 'auto';
  const pick = (light, dark) => {
    if (theme === 'hell') return new Color(light);
    if (theme === 'dunkel') return new Color(dark);
    return Color.dynamic(new Color(light), new Color(dark));
  };
  return {
    bg: pick('#FFFFFF', '#1C1C1E'),
    text: pick('#111111', '#F2F2F7'),
    sub: pick('#5C5C66', '#AEAEB2'),
    accent: pick('#0A64D2', '#4DA3FF'),
    red: pick('#C8102E', '#FF5A5F'),
    redBg: pick('#FDE7EA', '#3A1C20'),
    green: pick('#0F7B3F', '#34C759'),
    line: pick('#E5E5EA', '#3A3A3C'),
  };
}

export function fonts() {
  return {
    title: Font.boldSystemFont(15),
    big: Font.boldSystemFont(17),
    body: Font.systemFont(14),
    bodyBold: Font.semiboldSystemFont(14),
    small: Font.systemFont(11),
    tiny: Font.systemFont(9),
  };
}

export function familyOf(cfg) {
  // config ist die globale Scriptable-Variable
  return (cfg && cfg.widgetFamily) || 'medium';
}

export function addDisclaimer(widget, pal) {
  const t = widget.addText(DISCLAIMER);
  t.font = Font.systemFont(8);
  t.textColor = pal.sub;
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.6;
}

export async function showAlert(title, message, buttons) {
  const a = new Alert();
  a.title = title;
  a.message = message || '';
  (buttons || ['OK']).forEach((b) => a.addAction(b));
  return a.presentAlert();
}

export { DISCLAIMER };
