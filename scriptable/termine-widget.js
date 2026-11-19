// Variables used by Scriptable.
// These must be at the top of the file. Do not edit.
// icon-color: blue; icon-glyph: calendar-alt;
/* global importModule, ListWidget, Script, config, args, UITable, UITableRow, Font, Safari */
// ---------------------------------------------------------------
// iPhone-Cockpit – Termine-Widget
// Größen: klein, mittel, groß, Sperrbildschirm (rechteckig, rund, Zeile).
// Rote Zeile oben = Termine, bei denen du noch handeln musst.
// Im App-Modus: Liste aller kommenden Termine.
// ---------------------------------------------------------------
const lib = importModule('lib');

const now = new Date();
const { config: cfg } = await lib.loadConfig();
const { items, events, demo, hint } = await lib.getActionItems(cfg, now);
const urgent = lib.urgentItems(items, now);
const pal = lib.palette(cfg);
const f = lib.fonts();

function eventLine(stack, e, opts) {
  const start = new Date(e.start);
  const flagged = items.some((i) => !i.done && i.eventKey === lib.eventKey(e));
  const row = stack.addStack();
  row.layoutHorizontally();
  row.centerAlignContent();
  const when = row.addText(
    opts.compact ? lib.formatShortWhen(start, e.allDay, now) : lib.formatEventWhen(start, e.allDay, now),
  );
  when.font = f.small;
  when.textColor = flagged ? pal.red : pal.sub;
  when.lineLimit = 1;
  if (!opts.compact) {
    row.addSpacer(6);
  }
  const box = opts.compact ? stack : row;
  const t = box.addText((flagged ? '⚠︎ ' : '') + e.title);
  t.font = opts.bold ? f.bodyBold : f.body;
  t.textColor = flagged ? pal.red : pal.text;
  t.lineLimit = 1;
  stack.addSpacer(opts.gap);
}

function header(w, title) {
  const h = w.addStack();
  h.centerAlignContent();
  const t = h.addText(title);
  t.font = f.title;
  t.textColor = pal.accent;
  h.addSpacer();
  if (demo) {
    const d = h.addText('Demo');
    d.font = f.tiny;
    d.textColor = pal.sub;
  }
  w.addSpacer(4);
}

function urgentBanner(w, max) {
  if (!urgent.length) return;
  const b = w.addStack();
  b.layoutVertically();
  b.backgroundColor = pal.redBg;
  b.cornerRadius = 8;
  b.setPadding(4, 6, 4, 6);
  const t = b.addText(`⚠️ ${urgent.length} offen`);
  t.font = f.bodyBold;
  t.textColor = pal.red;
  for (const it of urgent.slice(0, max)) {
    const x = b.addText(`${it.title} · ${lib.formatRelative(new Date(it.deadline), now)}`);
    x.font = f.small;
    x.textColor = pal.red;
    x.lineLimit = 1;
  }
  w.addSpacer(6);
}

function buildWidget(family) {
  const w = new ListWidget();
  w.backgroundColor = pal.bg;
  w.refreshAfterDate = new Date(now.getTime() + cfg.general.refreshMinutes * 60000);

  if (family === 'accessoryInline') {
    const next = events[0];
    w.addText(
      (urgent.length ? `⚠️${urgent.length} · ` : '') + (next ? `${lib.formatTime(new Date(next.start))} ${next.title}` : 'Keine Termine'),
    );
    return w;
  }
  if (family === 'accessoryCircular') {
    w.addSpacer();
    const n = w.addText(urgent.length ? `⚠️${urgent.length}` : `${events.length}`);
    n.font = Font.boldSystemFont(16);
    n.centerAlignText();
    const l = w.addText(urgent.length ? 'offen' : 'Termine');
    l.font = Font.systemFont(9);
    l.centerAlignText();
    w.addSpacer();
    return w;
  }
  if (family === 'accessoryRectangular') {
    if (urgent.length) {
      const u = w.addText(`⚠️ ${lib.truncate(urgent[0].title, 28)}`);
      u.font = Font.boldSystemFont(12);
      u.lineLimit = 1;
    }
    for (const e of events.slice(0, urgent.length ? 2 : 3)) {
      const s = new Date(e.start);
      const t = w.addText(`${lib.formatShortWhen(s, e.allDay, now)} ${e.title}`);
      t.font = Font.systemFont(12);
      t.lineLimit = 1;
    }
    if (!events.length && !urgent.length) w.addText('Keine Termine');
    return w;
  }

  w.setPadding(12, 12, 12, 12);
  const limits = { small: [2, 1, 3], medium: [2, 1, 4], large: [3, 3, 9], extraLarge: [3, 3, 9] }[family] || [2, 1, 4];
  header(w, family === 'small' ? 'Termine' : 'Nächste Termine');
  if (family !== 'small') urgentBanner(w, limits[1]);
  else if (urgent.length) {
    const u = w.addText(`⚠️ ${urgent.length} offen`);
    u.font = f.bodyBold;
    u.textColor = pal.red;
    w.addSpacer(4);
  }
  const room = Math.max(1, limits[2] - (urgent.length && family !== 'small' ? Math.min(urgent.length, limits[1]) + 1 : 0));
  if (!events.length) {
    const t = w.addText('Keine Termine 🎉');
    t.font = f.body;
    t.textColor = pal.sub;
  }
  for (const e of events.slice(0, room)) eventLine(w, e, { compact: family === 'small', bold: false, gap: family === 'small' ? 3 : 4 });
  w.addSpacer();
  if (hint && family === 'large') {
    const h = w.addText(hint);
    h.font = f.tiny;
    h.textColor = pal.sub;
  }
  return w;
}

async function showTable() {
  const table = new UITable();
  table.showSeparators = true;
  const head = new UITableRow();
  head.isHeader = true;
  head.addText(`Termine (nächste ${cfg.general.daysAhead} Tage)`, hint || (demo ? 'Demo-Daten' : ''));
  table.addRow(head);
  if (urgent.length) {
    const r = new UITableRow();
    r.backgroundColor = pal.redBg;
    r.addText(`⚠️ ${urgent.length} Aufgabe(n) offen`, 'Tippen für Details (Skript „aufgaben“)');
    r.onSelect = () => Safari.open('scriptable:///run/' + encodeURIComponent('aufgaben'));
    r.dismissOnSelect = false;
    table.addRow(r);
  }
  for (const e of events) {
    const r = new UITableRow();
    r.height = 60;
    const flagged = items.some((i) => !i.done && i.eventKey === lib.eventKey(e));
    const c = r.addText((flagged ? '⚠️ ' : '') + e.title, `${lib.formatEventWhen(new Date(e.start), e.allDay, now)}${e.location ? ' · ' + e.location : ''}`);
    c.titleFont = f.bodyBold;
    if (flagged) c.titleColor = pal.red;
    table.addRow(r);
  }
  await table.present(false);
}

if (config.runsInWidget || config.runsInAccessoryWidget) {
  Script.setWidget(buildWidget(lib.familyOf(config)));
} else if (config.runsInApp) {
  // In der App: Liste aller Termine (Widget-Vorschau mit Parameter ?vorschau=1)
  if (args.queryParameters && args.queryParameters.vorschau) await buildWidget('medium').presentMedium();
  await showTable();
} else {
  Script.setWidget(buildWidget('medium'));
}
Script.complete();
