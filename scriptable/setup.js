// Variables used by Scriptable.
// These must be at the top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: magic;
/* global importModule, Pasteboard, Alert, Script, config, QuickLook */
// ---------------------------------------------------------------
// Cockpit – Einrichtung
// - Konfiguration aus der Zwischenablage übernehmen (Export der Web-App)
// - API-Key für Aktienkurse in der Keychain speichern
// ---------------------------------------------------------------
const lib = importModule('lib');

async function menu() {
  const { config: cfg, isDefault, warnings } = await lib.loadConfig();
  const key = lib.getApiKey();
  const a = new Alert();
  a.title = 'Cockpit einrichten';
  a.message =
    (isDefault ? 'Noch keine Konfiguration übernommen.\n' : '') +
    `Watchlist: ${cfg.watchlist.length} · Regeln: ${cfg.rules.length}\n` +
    `Datenquelle: ${cfg.stocks.provider}, API-Key ${key ? 'vorhanden' : 'fehlt'}` +
    (warnings.length ? `\n\nHinweise: ${warnings.join('; ')}` : '');
  a.addAction('Aus Zwischenablage übernehmen');
  a.addAction('Konfiguration zurücksetzen');
  a.addAction(key ? 'API-Key ändern' : 'API-Key eintragen');
  if (key) a.addDestructiveAction('API-Key löschen');
  a.addAction('Konfiguration anzeigen');
  a.addCancelAction('Fertig');
  const i = await a.presentAlert();
  const actions = ['import', 'default', 'key'].concat(key ? ['delkey'] : []).concat(['show']);
  return actions[i] || 'cancel';
}

async function importFromClipboard() {
  const text = Pasteboard.paste();
  if (!text) {
    await lib.showAlert('Zwischenablage leer', 'In der Web-App unter Einstellungen „Für Scriptable kopieren“ wählen und dieses Skript erneut starten.');
    return;
  }
  try {
    const r = lib.importConfigText(text);
    await lib.showAlert(
      'Übernommen',
      `${r.config.watchlist.length} Aktien, ${r.config.rules.length} Regeln, ${r.config.keywords.length} Schlüsselwörter.` +
        (r.warnings.length ? `\n\nHinweise:\n- ${r.warnings.join('\n- ')}` : ''),
    );
    if (r.config.watchlist.length && !lib.getApiKey()) {
      const ask = await lib.showAlert('API-Key fehlt', 'Für Kurse wird ein kostenloser API-Key benötigt.', ['Jetzt eintragen', 'Später']);
      if (ask === 0) await askKey();
    }
  } catch (e) {
    await lib.showAlert('Nicht übernommen', String(e.message || e));
  }
}

async function askKey() {
  const a = new Alert();
  a.title = 'API-Key für Aktienkurse';
  a.message = 'Kostenloser Key, z. B. von finnhub.io. Er wird nur in der Keychain dieses iPhones gespeichert.';
  a.addSecureTextField('API-Key', '');
  a.addAction('Speichern');
  a.addCancelAction('Abbrechen');
  if ((await a.presentAlert()) === -1) return;
  const v = a.textFieldValue(0);
  if (v && v.trim()) {
    lib.setApiKey(v);
    await lib.showAlert('Gespeichert', 'Der Key liegt in der Keychain.');
  }
}

async function run() {
  if (config.runsInWidget) {
    Script.complete();
    return;
  }
  if (!lib.configExists()) {
    lib.saveConfig(lib.defaultConfig());
    await lib.showAlert('Einrichtung', 'Eine leere Konfiguration wurde angelegt: Scriptable/Cockpit/config.json. Als Nächstes die Konfiguration aus der Web-App übernehmen.');
  }
  for (;;) {
    const choice = await menu();
    if (choice === 'import') await importFromClipboard();
    else if (choice === 'default') {
      const ok = await lib.showAlert('Konfiguration zurücksetzen?', 'Watchlist, Regeln und Schlüsselwörter werden auf den Ausgangszustand gesetzt.', ['Zurücksetzen', 'Abbrechen']);
      if (ok === 0) lib.saveConfig(lib.defaultConfig());
    } else if (choice === 'key') await askKey();
    else if (choice === 'delkey') {
      lib.setApiKey('');
      await lib.showAlert('Gelöscht', 'Der API-Key wurde aus der Keychain entfernt.');
    } else if (choice === 'show') {
      const { config: c } = await lib.loadConfig();
      await QuickLook.present(lib.configToText(c), true);
    } else break;
  }
  Script.complete();
}

await run();
