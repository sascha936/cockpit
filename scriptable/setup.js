// Variables used by Scriptable.
// These must be at the top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: magic;
/* global importModule, Pasteboard, Alert, Script, config, QuickLook */
// ---------------------------------------------------------------
// iPhone-Cockpit – Einrichtung
// • Konfiguration aus der Zwischenablage übernehmen (Export der Web-App)
// • Beispielwerte verwenden
// • API-Key für Aktienkurse in der Keychain speichern
// ---------------------------------------------------------------
const lib = importModule('lib');

async function menu() {
  const { config: cfg, isDefault, warnings } = await lib.loadConfig();
  const key = lib.getApiKey();
  const a = new Alert();
  a.title = 'iPhone-Cockpit einrichten';
  a.message =
    (isDefault ? 'Noch keine Konfiguration gespeichert – es gelten Beispielwerte.\n' : 'Konfiguration ist gespeichert.\n') +
    `Watchlist: ${cfg.watchlist.length} Aktien · Regeln: ${cfg.rules.length}\n` +
    `Datenquelle: ${cfg.stocks.provider === 'mock' ? 'Demo-Daten' : cfg.stocks.provider}` +
    (cfg.stocks.provider !== 'mock' ? (key ? ' (Key vorhanden)' : ' (Key fehlt → Demo-Daten)') : '') +
    (warnings.length ? `\n\nHinweise: ${warnings.join('; ')}` : '');
  a.addAction('Aus Zwischenablage übernehmen');
  a.addAction('Beispielwerte speichern');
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
    await lib.showAlert('Zwischenablage leer', 'Öffne die Web-App → Einstellungen → „Für Scriptable kopieren“ und starte dieses Skript dann erneut.');
    return;
  }
  try {
    const r = lib.importConfigText(text);
    await lib.showAlert(
      'Übernommen ✅',
      `${r.config.watchlist.length} Aktien, ${r.config.rules.length} Regeln, ${r.config.keywords.length} Schlüsselwörter gespeichert.` +
        (r.warnings.length ? `\n\nHinweise:\n• ${r.warnings.join('\n• ')}` : ''),
    );
    if (r.config.stocks.provider !== 'mock' && !lib.getApiKey()) {
      const ask = await lib.showAlert('API-Key fehlt', 'Für echte Kurse brauchst du einen kostenlosen API-Key. Jetzt eintragen?', ['Jetzt eintragen', 'Später']);
      if (ask === 0) await askKey();
    }
  } catch (e) {
    await lib.showAlert('Nicht übernommen', String(e.message || e));
  }
}

async function askKey() {
  const a = new Alert();
  a.title = 'API-Key für Aktienkurse';
  a.message = 'Den Key bekommst du kostenlos z. B. bei finnhub.io (siehe Anleitung). Er wird nur in der iPhone-Keychain gespeichert.';
  a.addSecureTextField('API-Key', '');
  a.addAction('Speichern');
  a.addCancelAction('Abbrechen');
  if ((await a.presentAlert()) === -1) return;
  const v = a.textFieldValue(0);
  if (v && v.trim()) {
    lib.setApiKey(v);
    await lib.showAlert('Gespeichert 🔐', 'Der Key liegt jetzt in der Keychain.');
  }
}

async function run() {
  if (config.runsInWidget) {
    Script.complete();
    return;
  }
  if (!lib.configExists()) {
    lib.saveConfig(lib.defaultConfig());
    await lib.showAlert(
      'Willkommen 👋',
      'Ich habe Beispielwerte gespeichert, damit die Widgets sofort funktionieren.\n\nOrdner: Scriptable/Cockpit/config.json',
    );
  }
  for (;;) {
    const choice = await menu();
    if (choice === 'import') await importFromClipboard();
    else if (choice === 'default') {
      const ok = await lib.showAlert('Beispielwerte speichern?', 'Deine aktuelle Konfiguration wird überschrieben.', ['Überschreiben', 'Abbrechen']);
      if (ok === 0) lib.saveConfig(lib.defaultConfig());
    } else if (choice === 'key') await askKey();
    else if (choice === 'delkey') {
      lib.setApiKey('');
      await lib.showAlert('Gelöscht', 'Der API-Key wurde aus der Keychain entfernt. Es werden Demo-Daten gezeigt.');
    } else if (choice === 'show') {
      const { config: c } = await lib.loadConfig();
      await QuickLook.present(lib.configToText(c), true);
    } else break;
  }
  Script.complete();
}

await run();
