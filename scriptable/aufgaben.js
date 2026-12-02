// Variables used by Scriptable.
// These must be at the top of the file. Do not edit.
// icon-color: red; icon-glyph: exclamation-triangle;
/* global importModule, ListWidget, Script, config, UITable, UITableRow, Notification, Font */
// ---------------------------------------------------------------
// Cockpit – Aufgaben und Erinnerungen
// - Findet Termine, bei denen etwas zu tun ist (Schlüsselwörter und Regeln)
// - Plant lokale Erinnerungen vor der Frist (Standard: 2 Tage, 1 Tag, 3 Stunden)
// - App: Liste zum Abhaken. Widget: offene Aufgaben. Kurzbefehle: täglich ausführen.
// ---------------------------------------------------------------
const lib = importModule('lib');

const MAX_PENDING = 60; // iOS erlaubt höchstens 64 geplante Mitteilungen pro App

const now = new Date();
const { config: cfg } = await lib.loadConfig();
let { items, denied, hint, state } = await lib.getActionItems(cfg, now);
const pal = lib.palette(cfg);
const f = lib.fonts();
const isRed = (u) => u === 'ueberfaellig' || u === 'heute' || u === 'bald';

/** Eigene Erinnerungen entfernen und neu planen. Rückgabe: Anzahl geplant. */
async function scheduleReminders() {
  await lib.lernErinnerungPlanen(cfg);
  const pending = await Notification.allPending();
  const ours = pending.filter((n) => n.threadIdentifier === lib.NOTIFY_THREAD).map((n) => n.identifier);
  if (ours.length) Notification.removePending(ours);
  const plan = lib
    .planReminders(items, cfg.reminders.offsetsMinutes, now, (d) => lib.formatDeadline(d, now))
    .slice(0, MAX_PENDING);
  for (const p of plan) {
    const n = new Notification();
    n.identifier = p.id;
    n.threadIdentifier = lib.NOTIFY_THREAD;
    n.title = p.title;
    n.body = p.body;
    n.sound = 'default';
    n.scriptName = Script.name();
    n.setTriggerDate(p.at);
    await n.schedule();
  }
  return plan.length;
}

/** Zusammenfassung für die tägliche Automation (nur wenn etwas dringend ist). */
async function notifySummary() {
  const urgent = lib.urgentItems(items, now);
  if (!urgent.length) return;
  const n = new Notification();
  n.identifier = 'cockpit-zusammenfassung';
  n.threadIdentifier = lib.NOTIFY_THREAD + '-summary';
  n.title = urgent.length === 1 ? '1 Aufgabe mit Frist' : `${urgent.length} Aufgaben mit Frist`;
  n.body = urgent
    .slice(0, 4)
    .map((i) => `${i.title} – ${lib.formatRelative(new Date(i.deadline), now)}`)
    .join('\n');
  n.scriptName = Script.name();
  await n.schedule();
}

function toggleDone(id) {
  const set = new Set(state.doneIds);
  if (set.has(id)) set.delete(id);
  else set.add(id);
  state.doneIds = [...set];
  lib.saveState(state);
  items = lib.sortItems(items.map((i) => (i.id === id ? { ...i, done: set.has(id) } : i)));
}

async function showTable(scheduled) {
  const table = new UITable();
  table.showSeparators = true;
  const render = () => {
    table.removeAllRows();
    const open = items.filter((i) => !i.done);
    const head = new UITableRow();
    head.isHeader = true;
    head.height = 52;
    head.addText('Aufgaben', denied ? hint : `${open.length} offen · ${scheduled} Erinnerungen geplant`).titleFont = Font.boldSystemFont(22);
    table.addRow(head);
    if (!items.length) {
      const r = new UITableRow();
      r.addText('Keine offenen Aufgaben', 'Termine mit Schlüsselwörtern oder Regeln erscheinen hier.');
      table.addRow(r);
    }
    for (const it of items) {
      const u = lib.urgencyOf(it.deadline, now);
      const r = new UITableRow();
      r.height = 68;
      const check = r.addImage(lib.SFSymbolImage(it.done ? 'checkmark.circle.fill' : 'circle'));
      check.widthWeight = 10;
      const sub = [
        it.deadline ? `${lib.formatDeadline(new Date(it.deadline), now)} · ${lib.formatRelative(new Date(it.deadline), now)}` : 'Ohne Frist',
        it.eventTitle && it.kind !== 'schluesselwort' ? it.eventTitle : it.reason,
      ].join('\n');
      const c = r.addText(it.title, sub);
      c.widthWeight = 90;
      c.titleFont = f.bodyBold;
      c.subtitleFont = f.small;
      c.titleColor = it.done ? pal.sub : pal.text;
      c.subtitleColor = !it.done && isRed(u) ? pal.red : pal.sub;
      r.dismissOnSelect = false;
      r.onSelect = () => {
        toggleDone(it.id);
        render();
        table.reload();
      };
      table.addRow(r);
    }
  };
  render();
  await table.present(false);
  await scheduleReminders();
}

function buildWidget(family) {
  const urgent = lib.urgentItems(items, now);
  const open = items.filter((i) => !i.done);
  const w = new ListWidget();
  w.backgroundColor = pal.bg;
  w.refreshAfterDate = new Date(now.getTime() + cfg.general.refreshMinutes * 60000);
  if (family === 'accessoryInline') {
    w.addText(open.length ? `${open.length} offen · ${open[0].title}` : 'Keine offenen Aufgaben');
    return w;
  }
  if (family === 'accessoryCircular') {
    w.addSpacer();
    const t = w.addText(String(open.length));
    t.font = Font.boldSystemFont(20);
    t.centerAlignText();
    const l = w.addText('offen');
    l.font = Font.systemFont(9);
    l.centerAlignText();
    w.addSpacer();
    return w;
  }
  if (family === 'accessoryRectangular') {
    const h = w.addText(`${open.length} offen`);
    h.font = Font.boldSystemFont(12);
    for (const it of open.slice(0, 2)) {
      const t = w.addText(`${lib.truncate(it.title, 22)}${it.deadline ? ' · ' + lib.formatShortWhen(new Date(it.deadline), false, now) : ''}`);
      t.font = Font.systemFont(11);
      t.lineLimit = 1;
    }
    return w;
  }
  w.setPadding(14, 14, 14, 14);
  const head = w.addStack();
  head.centerAlignContent();
  const h = head.addText('Aufgaben');
  h.font = f.title;
  h.textColor = pal.text;
  head.addSpacer();
  const c = head.addText(String(open.length));
  c.font = f.bodyBold;
  c.textColor = urgent.length ? pal.red : pal.sub;
  w.addSpacer(8);
  const max = { small: 3, medium: 3, large: 7 }[family] || 3;
  if (!open.length) {
    const t = w.addText(denied ? 'Kein Kalenderzugriff' : 'Keine offenen Aufgaben');
    t.font = f.small;
    t.textColor = pal.sub;
  }
  for (const it of open.slice(0, max)) {
    const u = lib.urgencyOf(it.deadline, now);
    const t = w.addText(it.title);
    t.font = f.bodyBold;
    t.textColor = pal.text;
    t.lineLimit = 1;
    if (it.deadline) {
      const d = w.addText(family === 'small' ? lib.formatRelative(new Date(it.deadline), now) : `${lib.formatDeadline(new Date(it.deadline), now)} · ${lib.formatRelative(new Date(it.deadline), now)}`);
      d.font = f.small;
      d.textColor = isRed(u) ? pal.red : pal.sub;
      d.lineLimit = 1;
    }
    w.addSpacer(6);
  }
  w.addSpacer();
  return w;
}

if (config.runsInWidget || config.runsInAccessoryWidget) {
  // Widgets planen die Erinnerungen ebenfalls neu – so bleiben sie aktuell.
  await scheduleReminders();
  Script.setWidget(buildWidget(lib.familyOf(config)));
} else if (config.runsFromShortcut || config.runsWithSiri || !config.runsInApp) {
  // Kurzbefehle / Automation: ohne Oberfläche
  const n = await scheduleReminders();
  await notifySummary();
  const urgent = lib.urgentItems(items, now);
  Script.setShortcutOutput(
    urgent.length ? `${urgent.length} dringend: ${urgent.map((i) => i.title).join(', ')}. ${n} Erinnerungen geplant.` : `Nichts dringend. ${n} Erinnerungen geplant.`,
  );
} else {
  const n = await scheduleReminders();
  await showTable(n);
}
Script.complete();
