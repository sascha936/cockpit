// Variables used by Scriptable.
// These must be at the top of the file. Do not edit.
// icon-color: blue; icon-glyph: calendar-alt;
/* global importModule, ListWidget, Script, config, args, UITable, UITableRow, Font, Safari */
// ---------------------------------------------------------------
// Cockpit – Termine (Widget)
// Größen: klein, mittel, groß, Sperrbildschirm (rechteckig, rund, Zeile).
// Rot markiert: Termine, bei denen noch etwas zu tun ist.
// In der App: Liste aller kommenden Termine.
// ---------------------------------------------------------------
const lib = importModule('lib');

const now = new Date();
const { config: cfg } = await lib.loadConfig();
const { items, events, denied, hint } = await lib.getActionItems(cfg, now);
const urgent = lib.urgentItems(items, now);
const openKeys = new Set(items.filter((i) => !i.done && i.eventKey).map((i) => i.eventKey));
const pal = lib.palette(cfg);
const f = lib.fonts();

function eventRow(w, e, compact) {
  const start = new Date(e.start);
  const flagged = openKeys.has(lib.eventKey(e));
  const row = w.addStack();
  row.layoutHorizontally();
  row.centerAlignContent();
  if (flagged) {
    lib.addSymbol(row, 'circle.fill', 6, pal.red);
    row.addSpacer(5);
  }
  const when = row.addText(compact ? lib.formatShortWhen(start, e.allDay, now) : lib.formatEventWhen(start, e.allDay, now));
  when.font = f.small;
  when.textColor = flagged ? pal.red : pal.sub;
  when.lineLimit = 1;
  const t = w.addText(e.title);
  t.font = f.bodyBold;
  t.textColor = pal.text;
  t.lineLimit = 1;
  w.addSpacer(compact ? 4 : 6);
}

function header(w, title) {
  const h = w.addStack();
  h.centerAlignContent();
  const t = h.addText(title);
  t.font = f.title;
  t.textColor = pal.text;
  h.addSpacer();
  if (urgent.length) {
    lib.addSymbol(h, 'exclamationmark.circle.fill', 13, pal.red);
    h.addSpacer(3);
    const n = h.addText(String(urgent.length));
    n.font = f.bodyBold;
    n.textColor = pal.red;
  }
  w.addSpacer(8);
}

function message(w, text) {
  const t = w.addText(text);
  t.font = f.small;
  t.textColor = pal.sub;
}

function buildWidget(family) {
  const w = new ListWidget();
  w.backgroundColor = pal.bg;
  w.refreshAfterDate = new Date(now.getTime() + cfg.general.refreshMinutes * 60000);
  const next = events[0];

  if (family === 'accessoryInline') {
    w.addText(next ? `${lib.formatShortWhen(new Date(next.start), next.allDay, now)} ${next.title}` : 'Keine Termine');
    return w;
  }
  if (family === 'accessoryCircular') {
    w.addSpacer();
    const n = w.addText(String(urgent.length || events.length));
    n.font = Font.boldSystemFont(18);
    n.centerAlignText();
    const l = w.addText(urgent.length ? 'offen' : 'Termine');
    l.font = Font.systemFont(9);
    l.centerAlignText();
    w.addSpacer();
    return w;
  }
  if (family === 'accessoryRectangular') {
    if (urgent.length) {
      const u = w.addText(`${urgent.length} offen · ${lib.truncate(urgent[0].title, 22)}`);
      u.font = Font.boldSystemFont(12);
      u.lineLimit = 1;
    }
    for (const e of events.slice(0, urgent.length ? 2 : 3)) {
      const t = w.addText(`${lib.formatShortWhen(new Date(e.start), e.allDay, now)}  ${e.title}`);
      t.font = Font.systemFont(12);
      t.lineLimit = 1;
    }
    if (!events.length && !urgent.length) w.addText(denied ? 'Kein Kalenderzugriff' : 'Keine Termine');
    return w;
  }

  w.setPadding(14, 14, 14, 14);
  const max = { small: 3, medium: 3, large: 8, extraLarge: 8 }[family] || 3;
  header(w, 'Termine');
  if (denied) message(w, hint);
  else if (!events.length) message(w, `Keine Termine in den nächsten ${cfg.general.daysAhead} Tagen.`);
  for (const e of events.slice(0, max)) eventRow(w, e, family === 'small');
  w.addSpacer();
  return w;
}

async function showTable() {
  const table = new UITable();
  table.showSeparators = true;
  const head = new UITableRow();
  head.isHeader = true;
  head.height = 52;
  head.addText('Termine', hint || `Nächste ${cfg.general.daysAhead} Tage`).titleFont = Font.boldSystemFont(22);
  table.addRow(head);
  if (urgent.length) {
    const r = new UITableRow();
    r.height = 52;
    const c = r.addText(`${urgent.length} offene Aufgabe${urgent.length === 1 ? '' : 'n'}`, 'Öffnet „aufgaben“');
    c.titleColor = pal.red;
    r.onSelect = () => Safari.open('scriptable:///run/' + encodeURIComponent('aufgaben'));
    r.dismissOnSelect = false;
    table.addRow(r);
  }
  if (!events.length) {
    const r = new UITableRow();
    r.addText(denied ? 'Kein Kalenderzugriff' : 'Keine Termine', denied ? hint : '');
    table.addRow(r);
  }
  for (const e of events) {
    const r = new UITableRow();
    r.height = 60;
    const flagged = openKeys.has(lib.eventKey(e));
    const c = r.addText(e.title, `${lib.formatEventWhen(new Date(e.start), e.allDay, now)}${e.location ? ' · ' + e.location : ''}`);
    c.titleFont = f.bodyBold;
    c.subtitleColor = flagged ? pal.red : pal.sub;
    table.addRow(r);
  }
  await table.present(false);
}

if (config.runsInWidget || config.runsInAccessoryWidget) {
  Script.setWidget(buildWidget(lib.familyOf(config)));
} else if (config.runsInApp) {
  if (args.queryParameters && args.queryParameters.vorschau) await buildWidget('medium').presentMedium();
  await showTable();
} else {
  Script.setWidget(buildWidget('medium'));
}
Script.complete();
