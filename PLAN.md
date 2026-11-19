# Plan: iPhone-Cockpit (Termine · Aufgaben · Aktien)

## Architektur

```
iphone-cockpit/
├── shared/                  ← EINE Quelle für die Logik beider Teile (TypeScript)
│   ├── src/                 config, Schlüsselwörter, Fristen, Regeln, Aufgaben,
│   │                        Formatierung, ICS-Parser, CSV-Parser, Portfolio,
│   │                        Aktien-Provider (Mock, Finnhub, Alpha Vantage)
│   ├── config.schema.json   JSON-Schema der gemeinsamen config.json (versioniert)
│   └── examples/            Beispiel-Konfigurationen
├── web/                     Teil 1: PWA (Vite + React + TypeScript)
├── scriptable/              Teil 2: Scriptable-Skripte
│   ├── src/lib.entry.js     Scriptable-spezifische Hilfen (Datei, Keychain, Widget)
│   ├── lib.js               ERZEUGT: shared + Hilfen gebündelt (esbuild → CommonJS)
│   └── *.js                 setup, termine-widget, aufgaben, aktien-widget, aktien, export-termine
├── tests/                   Vitest: Logik + Scriptable-Skripte in einer Mock-Laufzeit
├── tools/                   Build-Skript für lib.js, Icon-Erzeugung, Scriptable-Mock
└── .github/workflows/       GitHub-Pages-Deployment (nur vorbereitet)
```

* **Geteilte Logik:** `shared/src` wird von der Web-App direkt importiert und per esbuild
  in `scriptable/lib.js` gebündelt. So gibt es keine doppelte Logik.
* **Datenquelle Aktien:** Schnittstelle `StockProvider` (quote, news, search) mit
  Implementierungen `mock`, `finnhub`, `alphavantage`. HTTP wird injiziert
  (Browser: `fetch`, Scriptable: `Request`).
* **Datenhaltung:** Web-App nur `localStorage` im Gerät; Scriptable `config.json` im
  iCloud-Ordner von Scriptable, API-Key in der Keychain. Im Repo nur Code.

## Meilensteine
| | Etappe | Ergebnis |
|---|---|---|
| a | Konfigurationsschema | `config.schema.json`, Typen, Validierung/Migration, Export für Scriptable |
| b | Scriptable mit Mock-Daten | 7 Skripte, laufen im Mock-Test |
| c | Web-App mit Mock-Daten | 4 Seiten, PWA, Hell/Dunkel |
| d | Kalender | Google OAuth (GIS), ICS-Datei/Link, Scriptable-JSON |
| e | Aufgaben/Regeln/Erinnerungen | Schlüsselwörter, Regeln, manuelle Aufgaben, Notification-Planung |
| f | TradingView | Ticker-Leiste, Marktübersicht, Mini-Charts, News aus Watchlist |
| g | CSV-Import | Spaltenzuordnung, Vorschau, ISIN→Ticker, Wert/G+V/Anteil |
| h | Echte API | Finnhub (+ Alpha Vantage) hinter Key-Feld, Cache, Rate-Limit-Hinweis |
| i | Deployment | GitHub-Actions-Workflow für Pages (nicht veröffentlicht) |
