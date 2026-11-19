// Variables used by Scriptable.
// These must be at the top of the file. Do not edit.
// icon-color: purple; icon-glyph: file-export;
/* global importModule, Script, Pasteboard, Alert, config */
// ---------------------------------------------------------------
// iPhone-Cockpit – Termine für die Web-App exportieren
// Kopiert deine nächsten Termine als JSON in die Zwischenablage.
// Danach in der Web-App: Termine → „Aus Scriptable einfügen“.
// Die Daten bleiben auf deinem Gerät (nur Zwischenablage).
// ---------------------------------------------------------------
const lib = importModule('lib');

async function main() {
  const now = new Date();
  const { config: cfg } = await lib.loadConfig();

  let days = cfg.general.daysAhead;
  let withNotes = true;
  const interactive = config.runsInApp && !config.runsFromShortcut;
  if (interactive) {
    const a = new Alert();
    a.title = 'Termine exportieren';
    a.message = 'Wie viele Tage im Voraus? Notizen werden für die Schlüsselwort-Erkennung gebraucht.';
    a.addTextField('Tage', String(days));
    a.addAction('Mit Notizen');
    a.addAction('Ohne Notizen');
    a.addCancelAction('Abbrechen');
    const i = await a.presentAlert();
    if (i === -1) {
      return;
    }
    withNotes = i === 0;
    const d = parseInt(a.textFieldValue(0), 10);
    if (d > 0 && d <= 365) days = d;
  }

  const { events, demo, hint } = await lib.getEvents(cfg, now, days);
  const list = events.map((e) => (withNotes ? e : { ...e, notes: undefined }));
  const json = JSON.stringify(lib.makeEventExport(list, now));
  Pasteboard.copy(json);

  const msg = `${list.length} Termine (nächste ${days} Tage) sind in der Zwischenablage.\n\nJetzt die Web-App öffnen → Termine → „Aus Scriptable einfügen“.` + (demo ? `\n\n${hint}` : '');
  if (interactive) await lib.showAlert('Kopiert ✅', msg);
  Script.setShortcutOutput(json);
}

await main();
Script.complete();
