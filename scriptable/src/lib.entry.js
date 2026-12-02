/* global FileManager, Keychain, Request, Calendar, CalendarEvent, Color, Font, Alert, SFSymbol, Size, Notification */
/**
 * Scriptable-spezifische Hilfen + die geteilte Logik aus shared/src.
 * Wird von tools/build-scriptable.mjs zu scriptable/lib.js gebündelt.
 */
export * from '../../shared/src/index';
import {
  createProvider,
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

/** Datenquelle gemäß Konfiguration; ohne Key null. */
export function makeProvider(config) {
  return createProvider(config.stocks.provider, getApiKey(), http);
}

/** Kurse laden. Ohne Key: { noKey: true } und leere Werte. */
export async function loadMarketCached(config, opts) {
  const provider = makeProvider(config);
  if (!provider) return { quotes: {}, news: {}, stale: [], messages: [], noKey: true, fetchedAt: null };
  const cache = await readJson('aktien-cache.json', null);
  const res = await loadMarket(provider, config, cache, opts || {});
  try {
    writeJson('aktien-cache.json', res.cache);
  } catch (e) {
    /* Cache optional */
  }
  res.noKey = false;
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
 * Termine vom iPhone-Kalender.
 * Rückgabe: { events, denied, hint } – ohne Zugriff ist die Liste leer und denied = true.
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
    return { events, denied: false, hint: wanted.length && !cals.length ? 'Keiner der gewählten Kalender gefunden.' : null };
  } catch (e) {
    return { events: [], denied: true, hint: 'Kein Zugriff auf den Kalender. In den iPhone-Einstellungen unter Scriptable erlauben.' };
  }
}

/** Aufgaben aus Kalender + exportierten manuellen Aufgaben. */
export async function getActionItems(config, now) {
  now = now || new Date();
  const { events, denied, hint } = await getEvents(config, now);
  const state = await loadState();
  const manual = (config.tasks || []).map((t) => ({
    id: t.id,
    title: t.title,
    deadline: t.deadline,
    done: false,
    createdAt: '',
  }));
  const items = buildActionItems(events, config, { now, doneIds: state.doneIds, manualTasks: manual });
  return { items, events, denied, hint, state };
}

export function deadlineText(iso, now) {
  return formatDeadline(new Date(iso), now || new Date());
}

// ---------- Lern-Erinnerung (Serbisch) ----------

export const LERN_ID = 'cockpit-lernen';

/** Tägliche Erinnerung zur gewählten Uhrzeit planen bzw. entfernen. Rückgabe: geplant ja/nein */
export async function lernErinnerungPlanen(config) {
  const zeit = config.lernen && config.lernen.erinnerung;
  Notification.removePending([LERN_ID]);
  if (!zeit) return false;
  const [h, m] = zeit.split(':').map(Number);
  const n = new Notification();
  n.identifier = LERN_ID;
  n.threadIdentifier = LERN_ID;
  n.title = 'Serbisch üben';
  n.body = 'Eine Lektion oder kurz wiederholen.';
  n.sound = 'default';
  n.openURL = config.lernen.url || undefined;
  n.setDailyTrigger(h, m, true);
  await n.schedule();
  return true;
}

// ---------- Widget-Optik ----------

export function palette(config) {
  const theme = (config && config.general && config.general.theme) || 'auto';
  const pick = (light, dark) => {
    if (theme === 'hell') return new Color(light);
    if (theme === 'dunkel') return new Color(dark);
    return Color.dynamic(new Color(light), new Color(dark));
  };
  // gleiche Werte wie web/src/theme.css
  return {
    bg: pick('#FFFFFF', '#16181D'),
    text: pick('#14161B', '#ECEEF2'),
    sub: pick('#636B78', '#9198A5'),
    accent: pick('#2F5BD8', '#7C9BFF'),
    red: pick('#C42B2B', '#FF6961'),
    redBg: pick('#FBEDED', '#3A2224'),
    green: pick('#1E7F4F', '#4CC38A'),
    line: pick('#E3E6EB', '#2B2F37'),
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

/** SF-Symbol als Bild (z. B. für Tabellenzeilen). */
export function SFSymbolImage(name, size) {
  const s = SFSymbol.named(name);
  s.applyFont(Font.systemFont(size || 20));
  return s.image;
}

/** SF-Symbol als Bild einfügen (einheitliche Icons statt Emojis). */
export function addSymbol(stack, name, size, color) {
  const s = SFSymbol.named(name);
  if (!s) return null;
  s.applyFont(Font.systemFont(size));
  const img = stack.addImage(s.image);
  img.imageSize = new Size(size, size);
  if (color) img.tintColor = color;
  return img;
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
