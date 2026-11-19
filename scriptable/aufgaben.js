// Variables used by Scriptable.
// These must be at the top of the file. Do not edit.
// icon-color: red; icon-glyph: exclamation-triangle;
/* global importModule, ListWidget, Script, config, UITable, UITableRow, Notification, Font */
// ---------------------------------------------------------------
// iPhone-Cockpit – Aufgaben & Erinnerungen
// • Findet Termine, bei denen du handeln musst (Schlüsselwörter + Regeln)
// • Plant lokale Erinnerungen vor der Frist (Standard: 2 Tage, 1 Tag, 3 Stunden)
// • App: Liste mit Abhaken · Widget: rote Liste · Kurzbefehle: täglich ausführen
// ---------------------------------------------------------------
const lib = importModule('lib');

const MAX_PENDING = 60; // iOS erlaubt max. 64 geplante Mitteilungen pro App

const now = new Date();
const { config: cfg } = await lib.loadConfig();
let { items, demo, hint, state } = await lib.getActionItems(cfg, now);
const pal = lib.palette(cfg);
const f = lib.fonts();

/** Alte Erinnerungen dieses Skripts entfernen und neu planen. Rückgabe: Anzahl geplant. */
async function scheduleReminders() {
  const pending = await Notification.allPending();
  const ours = pending.filter((n) => n.threadIdentifier === lib.NOTIFY_THREAD).map((n) => n.identifier);
  if (ours.length) Notification.removePending(ours);
  if (demo) return 0; // keine Erinnerungen für Demo-Termine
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

/** Sofortige Zusammenfassung (für die tägliche Automation). */
async function notifySummary() {
  const urgent = lib.urgentItems(items, now);
  if (!urgent.length) return;
  const n = new Notification();
  n.identifier = 'cockpit-zusammenfassung';
  n.threadIdentifier = lib.NOTIFY_THREAD + '-summary';
  n.title = `⚠️ ${urgent.length} Aufgabe(n) mit Frist`;
  n.body = urgent
    .slice(0, 4)
    .map((i) => `• ${i.title} – ${lib.formatRelative(new Date(i.deadline), now)}`)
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
  items = items.map((i) => (i.id === id ? { ...i, done: set.has(id) } : i));
  items = lib.sortItems(items);
}

function urgencyColor(u) {
  return u === 'ueberfaellig' || u === 'heute' || u === 'bald' ? pal.red : pal.text;
}

async function showTable(scheduled) {
  const table = new UITable();
  table.showSeparators = true;
  const render = () => {
    table.removeAllRows();
    const head = new UITableRow();
    head.isHeader = true;
    const open = items.filter((i) => !i.done).length;
    head.addText(`Noch zu erledigen (${open})`, demo ? hint : `${scheduled} Erinnerung(en) geplant · Tippen = abhaken`);
    table.addRow(head);
    if (!items.length) {
      const r = new UITableRow();
      r.addText('Alles erledigt 🎉', 'Keine Termine mit Handlungsbedarf gefunden.');
      table.addRow(r);
    }
    for (const it of items) {
      const u = lib.urgencyOf(it.deadline, now);
      const r = new UITableRow();
      r.height = 72;
      if (!it.done && (u === 'ueberfaellig' || u === 'heute' || u === 'bald')) r.backgroundColor = pal.redBg;
      const check = r.addText(it.done ? '✅' : '⬜️');
      check.widthWeight = 10;
      const sub = [
        it.deadline ? `${lib.URGENCY_LABEL[u]}: ${lib.formatDeadline(new Date(it.deadline), now)} (${lib.formatRelative(new Date(it.deadline), now)})` : 'ohne Frist',
        it.eventTitle && it.kind !== 'schluesselwort' ? it.eventTitle : null,
        it.reason,
      ]
        .filter(Boolean)
        .join('\n');
      const c = r.addText(it.title, sub);
      c.widthWeight = 90;
      c.titleFont = f.bodyBold;
      c.subtitleFont = f.small;
      c.titleColor = it.done ? pal.sub : urgencyColor(u);
      r.dismissOnSelect = false;
      r.onSelect = () => {
        toggleDone(it.id);
        render();
        table.reload();
      };
      table.addRow(r);
    }
    const foot = new UITableRow();
    foot.addText('Hinweis', 'Abhaken gilt nur in Scriptable. Regeln und Schlüsselwörter änderst du in der Web-App.').subtitleFont = f.small;
    table.addRow(foot);
  };
  render();
  await table.present(false);
  // nach dem Abhaken neu planen (erledigte bekommen keine Erinnerung mehr)
  await scheduleReminders();
}

function buildWidget(family) {
  const urgent = lib.urgentItems(items, now);
  const open = items.filter((i) => !i.done);
  const w = new ListWidget();
  w.backgroundColor = pal.bg;
  w.refreshAfterDate = new Date(now.getTime() + cfg.general.refreshMinutes * 60000);
  if (family === 'accessoryInline') {
    w.addText(urgent.length ? `⚠️ ${urgent.length}: ${urgent[0].title}` : `✓ ${open.length} offen`);
    return w;
  }
  if (family === 'accessoryCircular') {
    w.addSpacer();
    const t = w.addText(`${urgent.length || open.length}`);
    t.font = Font.boldSystemFont(20);
    t.centerAlignText();
    const l = w.addText(urgent.length ? 'dringend' : 'offen');
    l.font = Font.systemFont(9);
    l.centerAlignText();
    w.addSpacer();
    return w;
  }
  if (family === 'accessoryRectangular') {
    const h = w.addText(urgent.length ? `⚠️ ${urgent.length} dringend` : `${open.length} offen`);
    h.font = Font.boldSystemFont(12);
    for (const it of (urgent.length ? urgent : open).slice(0, 2)) {
      const t = w.addText(`${lib.truncate(it.title, 22)} · ${it.deadline ? lib.formatShortWhen(new Date(it.deadline), false, now) : ''}`);
      t.font = Font.systemFont(11);
      t.lineLimit = 1;
    }
    return w;
  }
  w.setPadding(12, 12, 12, 12);
  const h = w.addText(urgent.length ? `⚠️ ${urgent.length} dringend` : 'Noch zu erledigen');
  h.font = f.title;
  h.textColor = urgent.length ? pal.red : pal.accent;
  w.addSpacer(6);
  const max = { small: 3, medium: 3, large: 8 }[family] || 3;
  if (!open.length) {
    const t = w.addText('Alles erledigt 🎉');
    t.font = f.body;
    t.textColor = pal.sub;
  }
  for (const it of open.slice(0, max)) {
    const u = lib.urgencyOf(it.deadline, now);
    const t = w.addText(it.title);
    t.font = f.bodyBold;
    t.textColor = urgencyColor(u);
    t.lineLimit = 1;
    if (it.deadline) {
      const d = w.addText(`${family === 'small' ? '' : lib.formatDeadline(new Date(it.deadline), now) + ' · '}${lib.formatRelative(new Date(it.deadline), now)}`);
      d.font = f.small;
      d.textColor = u === 'spaeter' ? pal.sub : pal.red;
    }
    w.addSpacer(4);
  }
  w.addSpacer();
  if (demo && family !== 'small') {
    const d = w.addText('Demo-Daten');
    d.font = f.tiny;
    d.textColor = pal.sub;
  }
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
    urgent.length
      ? `${urgent.length} dringend: ${urgent.map((i) => i.title).join(', ')}. ${n} Erinnerungen geplant.`
      : `Nichts dringend. ${n} Erinnerungen geplant.`,
  );
} else {
  const n = await scheduleReminders();
  await showTable(n);
}
Script.complete();
