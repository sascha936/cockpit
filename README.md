# Cockpit – Termine, Aufgaben und Aktien fürs iPhone

Ein kostenloses System aus zwei Teilen:

| Teil | Was es ist | Wofür |
|---|---|---|
| **Web-App** | Eine Webseite, die du zum Home-Bildschirm hinzufügst und die sich wie eine App anfühlt | Ansehen und Verwalten: Termine, Aufgaben, Aktien & News, Depot, Serbisch lernen, Einstellungen |
| **Scriptable-Skripte** | Kleine Programme für die kostenlose App *Scriptable* | Echte Widgets (Home- und Sperrbildschirm), direkter Zugriff auf den iPhone-Kalender, zuverlässige Erinnerungen |

Beide Teile nutzen dieselbe Konfiguration. Du änderst alles in der Web-App und überträgst es mit einem Knopf nach Scriptable.

**Kosten: keine.** Du brauchst keinen Mac, kein Xcode, kein Apple-Entwicklerkonto und keinen bezahlten Server.

> Kurse können verzögert sein und sind **keine Anlageberatung**.

---

## Inhalt
1. [Web-App auf den Home-Bildschirm](#1-web-app-auf-den-home-bildschirm)
2. [Skripte in Scriptable bringen](#2-skripte-in-scriptable-bringen)
3. [Konfiguration übertragen](#3-konfiguration-übertragen)
4. [Widgets anlegen](#4-widgets-anlegen)
5. [Tägliche Erinnerungen per Kurzbefehl-Automation](#5-tägliche-erinnerungen-per-kurzbefehl-automation)
6. [Termine in die Web-App holen](#6-termine-in-die-web-app-holen)
7. [Aktien-API-Key später eintragen](#7-aktien-api-key-später-eintragen)
8. [Bestände (Depot) importieren](#8-bestände-depot-importieren)
9. [Was die Skripte tun](#9-was-die-skripte-tun)
10. [Grenzen von iOS (ehrlich)](#10-grenzen-von-ios-ehrlich)
11. [Datenschutz](#11-datenschutz)
12. [Für Entwickler](#12-für-entwickler)
13. [Serbisch lernen](#13-serbisch-lernen)

---

## 1. Web-App auf den Home-Bildschirm

Voraussetzung: Die Web-App ist veröffentlicht (siehe `TODO_FUER_MICH.md`, Schritt „GitHub Pages“). Die Adresse sieht so aus: `https://DEINNAME.github.io/cockpit/`.

1. Öffne die Adresse in **Safari** (nicht in Chrome oder einer anderen App).
2. Tippe unten auf **Teilen** (Quadrat mit Pfeil nach oben).
3. Scrolle und tippe auf **Zum Home-Bildschirm**.
4. Name „Cockpit“ lassen → **Hinzufügen**.
5. Ab jetzt immer über das Symbol auf dem Home-Bildschirm öffnen.
   Wichtig: Die App auf dem Home-Bildschirm hat **eigene, getrennte Daten** als die Seite in Safari.

Die App startet leer. Jede Seite sagt, was fehlt und wie du es hinzufügst (Termine einfügen, Aktie hinzufügen, API-Key eintragen).

## 2. Skripte in Scriptable bringen

Du brauchst **alle 7 Skripte**, und die Namen müssen **genau** stimmen:

| Name in Scriptable | Datei |
|---|---|
| `lib` | `scriptable/lib.js` (Pflicht, die anderen brauchen sie) |
| `setup` | `scriptable/setup.js` |
| `termine-widget` | `scriptable/termine-widget.js` |
| `aufgaben` | `scriptable/aufgaben.js` |
| `aktien-widget` | `scriptable/aktien-widget.js` |
| `aktien` | `scriptable/aktien.js` |
| `export-termine` | `scriptable/export-termine.js` |

**Weg A – über die Web-App (am einfachsten, nur iPhone):**
1. Web-App → **Einstellungen → Scriptable → Skripte**.
2. Bei jedem Skript auf **Öffnen** tippen → **Teilen** → **In Dateien sichern** → Ordner **iCloud Drive › Scriptable** wählen.
3. In der Dateien-App die Endung von `.txt` auf `.js` ändern (lange tippen → Umbenennen). Falls die Endung nicht sichtbar ist: Dateien-App → oben „…“ → *Darstellungsoptionen* → *Alle Dateiendungen einblenden*.

**Weg B – Kopieren und Einfügen:**
1. Skript öffnen (Web-App oder GitHub), ganzen Text markieren und kopieren.
2. In Scriptable oben rechts auf **+** tippen, Text einfügen.
3. Oben auf den Titel tippen und den Namen genau wie in der Tabelle eintragen.

**Weg C – mit Computer:** Den Ordner `scriptable/` (nur die `.js`-Dateien, nicht `src/`) in **iCloud Drive/Scriptable** kopieren.

Danach in Scriptable **`setup`** einmal antippen. Beim ersten Start wird eine leere Konfiguration angelegt. Erlaube Scriptable den Zugriff auf **Kalender** und **Mitteilungen**, wenn iOS fragt.

## 3. Konfiguration übertragen

Alles, was du in der Web-App einstellst (Watchlist, wichtige Aktien, Regeln, Schlüsselwörter, Erinnerungszeiten), überträgst du so:

1. Web-App → **Einstellungen → Scriptable** → **Für Scriptable kopieren**.
   (Optional: Häkchen „Offene eigene Aufgaben mitkopieren“, damit Scriptable auch dafür erinnert.)
2. Scriptable öffnen → **setup** → **Aus Zwischenablage übernehmen**.
3. Fertig. Gespeichert wird in `iCloud Drive/Scriptable/Cockpit/config.json`.

Es werden **nie** Bestände oder API-Keys kopiert. Nach jeder Änderung in der Web-App diese drei Schritte wiederholen.

## 4. Widgets anlegen

**Home-Bildschirm:**
1. Auf eine freie Stelle lange drücken, bis die Symbole wackeln → oben links **+** (bzw. **Bearbeiten → Widget hinzufügen**).
2. **Scriptable** suchen, Größe wählen (klein, mittel oder groß) → **Widget hinzufügen**.
3. Das neue (leere) Widget antippen, solange alles wackelt:
   - **Script:** `termine-widget`, `aktien-widget` oder `aufgaben`
   - **When Interacting:** *Run Script*
   - **Parameter:** beim Aktien-Widget optional `alle` (ganze Watchlist statt nur wichtige Aktien)
4. Außerhalb tippen, fertig.

**Sperrbildschirm:**
1. Sperrbildschirm lange drücken → **Anpassen** → **Sperrbildschirm**.
2. Ins Widget-Feld unter der Uhr tippen → **Scriptable** → rechteckiges, rundes oder (über der Uhr) Zeilen-Widget wählen.
3. Das Widget antippen → Script `termine-widget`, `aufgaben` oder `aktien-widget` wählen.

| Widget | Klein | Mittel | Groß | Sperrbildschirm |
|---|---|---|---|---|
| `termine-widget` | 3 Termine | rote Warnung + 3–4 Termine | Warnungen + ~9 Termine | nächster Termin / Anzahl dringend |
| `aufgaben` | dringende Aufgaben | dto. mit Frist | bis 8 Aufgaben | Anzahl / erste Aufgabe |
| `aktien-widget` | 2 Kurse | 3 Kurse + Schlagzeile | 6 Kurse + Schlagzeilen | Kurse mit % |

Ein Tipp auf das Aktien-Widget öffnet die Liste mit News (`aktien`); ein Tipp auf einen Artikel öffnet ihn.

## 5. Tägliche Erinnerungen per Kurzbefehl-Automation

`aufgaben` plant **lokale Erinnerungen** vor jeder Frist (Standard: 2 Tage, 1 Tag und 3 Stunden vorher, in der Web-App änderbar). Damit neue Termine berücksichtigt werden, lässt du das Skript **jeden Tag automatisch** laufen:

1. App **Kurzbefehle** öffnen → unten **Automation**.
2. Oben rechts **+** (bzw. **Neue Automation**).
3. **Tageszeit** wählen → Uhrzeit, z. B. **08:00** (passend zu „Uhrzeit der täglichen Prüfung“ in der Web-App) → **Täglich**.
4. **Sofort ausführen** wählen und *Bei Ausführung benachrichtigen* ausschalten → **Weiter**.
5. **Neue leere Automation** → **Aktion hinzufügen** → nach **Scriptable** suchen → **Run Script** (Skript ausführen).
6. In der Aktion auf *Script* tippen → **aufgaben** wählen. Den Pfeil aufklappen und **Run In App** ausschalten.
7. **Fertig**.

Jeden Morgen passiert dann:
- alte Erinnerungen werden gelöscht und neu geplant (abgehakte Aufgaben bekommen keine mehr),
- gibt es etwas Dringendes, kommt sofort eine Zusammenfassung als Mitteilung.

Tipp: Eine zweite Automation, z. B. um 18:00 Uhr, macht es noch zuverlässiger. Auch jedes `aufgaben`-Widget plant bei jeder Aktualisierung neu.

**Abhaken:** In Scriptable `aufgaben` öffnen und eine Aufgabe antippen. (Das Abhaken in Scriptable und in der Web-App ist getrennt, weil beide ihre Daten nur lokal haben.)

## 6. Termine in die Web-App holen

Die Web-App darf den iPhone-Kalender nicht direkt lesen (Apple erlaubt das Webseiten nicht). Darum gibt es drei Wege:

| Weg | So geht's | Bewertung |
|---|---|---|
| **a) Scriptable-Export** | Scriptable → `export-termine` → Web-App → **Termine → Aus Scriptable einfügen** | ✅ empfohlen, alle iPhone-Kalender, auch iCloud/Exchange |
| **b) Google Kalender** | Einmal eine Client-ID anlegen (siehe `TODO_FUER_MICH.md`), dann **Einstellungen → Kalender → Mit Google verbinden** | ✅ funktioniert direkt (geprüft: Google erlaubt Browser-Zugriff); Anmeldung gilt ca. 1 Stunde, Termine bleiben gespeichert |
| **c) .ics-Datei/-Link** | **Termine → .ics-Datei** oder Link unter Einstellungen | ⚠️ Links von Google/iCloud werden vom Browser **blockiert** (CORS). Dateien gehen immer. |

Tipp: `export-termine` kannst du auch in die tägliche Automation aufnehmen – die Termine landen dann in der Zwischenablage.

## 7. Aktien-API-Key später eintragen

Ohne Key zeigen Aktienseite und Widgets „API-Key fehlt“. Es gibt zwei kostenlose Keys:

| Key | Wofür | Kostenlos |
|---|---|---|
| **Finnhub** | Kurse, Nachrichten, Kennzahlen, Suche | 60 Abrufe/Minute |
| **Twelve Data** | Kursverlauf (Chart 1T/1W/1M/1J/Max) | 800 Abrufe/Tag, 8/Minute |

Finnhub liefert im Gratis-Tarif keinen Kursverlauf, deshalb kommt der Chart von Twelve Data. Ohne Twelve-Data-Key funktioniert alles außer dem Chart.

1. Keys holen (Anleitung in `TODO_FUER_MICH.md`).
2. **Web-App:** Einstellungen → Datenquellen → Key bei „Kurse und Nachrichten“ und bei „Kursverlauf“ einfügen → jeweils **Verbindung testen**.
3. **Scriptable:** Konfiguration neu übertragen (Abschnitt 3), dann `setup` → **API-Key eintragen** (nur der Finnhub-Key; Widgets zeigen keinen Chart). Der Key liegt dort in der **Keychain** des iPhones.

Wichtig zum kostenlosen Finnhub-Tarif: 60 Abrufe pro Minute, im Wesentlichen **US-Börsen**. Für europäische Aktien das US-Kürzel (ADR) nehmen, z. B. `SAP`, `ASML`, `NVO`. Wird das Limit erreicht oder ist kein Netz da, zeigen App und Widgets freundlich einen Hinweis und die zuletzt gespeicherten Kurse.

## 8. Bestände (Depot) importieren

Optional – ohne Bestände funktioniert alles.

1. Im Broker eine CSV-Datei exportieren (bei Trade Republic z. B. über den Export der Transaktionen bzw. eine Depotübersicht; jede Tabelle mit Name/ISIN, Stückzahl und Kaufkurs geht).
2. Web-App → **Aktien & News → Mein Depot → CSV importieren** → Datei wählen.
3. Die Spalten werden automatisch erkannt. Falls nicht, ordne sie selbst zu (Name/ISIN/Ticker, Stückzahl, Einstandskurs oder Einstandswert, Währung).
   Listen mit **Kauf/Verkauf** werden automatisch zu Beständen zusammengefasst.
4. **Vorschau anzeigen** → **Ticker zu ISIN automatisch suchen** → nicht gefundene Ticker selbst eintippen oder auswählen → Zahlen ggf. korrigieren.
5. **Übernehmen**. Du siehst Wert, Gewinn/Verlust und Anteil je Position.

US-Kurse in Dollar werden mit dem Wechselkurs aus den Einstellungen in Euro umgerechnet. Die Bestände bleiben **nur auf diesem Gerät**; an die Kurs-API gehen nur ISIN/Ticker.

## 9. Was die Skripte tun

- **setup** – Konfiguration aus der Zwischenablage übernehmen, zurücksetzen, API-Key in der Keychain speichern oder löschen.
- **termine-widget** – nächste Termine; oben rot, wenn bei einem Termin etwas zu tun ist. In der App: Liste aller Termine.
- **aufgaben** – findet Termine mit Schlüsselwörtern („Anmeldung“, „RSVP“, „Frist“ …) und Regeln („Fußball → 2 Tage vorher anmelden“), plant Erinnerungen, Liste zum Abhaken, auch als Widget.
- **aktien-widget** – Kurs, %-Änderung und Top-Schlagzeile der wichtigen Aktien. Rot hinterlegt, wenn die eigene Schwelle überschritten ist.
- **aktien** – Watchlist mit Kursen und 3–5 Schlagzeilen pro wichtiger Aktie, Tippen öffnet den Artikel.
- **export-termine** – kopiert Termine als JSON für die Web-App.
- **lib** – gemeinsame Funktionen (wird automatisch erzeugt, nicht bearbeiten).

**Fristen:** Steht im Termin ein Datum („bis spätestens 12.05.“, „Frist: 12.05. 18:00“), gilt dieses. Sonst gilt bei Schlüsselwörtern „24 Stunden vor Beginn“ (einstellbar), bei Regeln deren Vorlauf.

## 10. Grenzen von iOS (ehrlich)

- **Kein Overlay:** iOS erlaubt keine Fenster über anderen Apps. Stattdessen gibt es Widgets auf Home- und Sperrbildschirm.
- **Widget-Aktualisierung:** iOS entscheidet selbst, wann Widgets neu laden (oft alle 15–60 Minuten, manchmal seltener). „Live“ ist daher nur annähernd möglich. Antippen öffnet immer die aktuelle Ansicht.
- **Web-Push:** Eine Web-App kann ohne eigenen Push-Server keine Mitteilungen zu einem späteren Zeitpunkt schicken. Die Web-App zeigt nur beim Öffnen einen Hinweis (optional als Mitteilung). **Zuverlässige Erinnerungen kommen aus Scriptable.**
- **Kalender in der Web-App:** nur über Scriptable-Export, Google oder ICS-Datei, nicht direkt.
- **Speicher:** Safari löscht Daten von Webseiten nach 7 Tagen ohne Besuch – nicht bei Apps auf dem Home-Bildschirm. Trotzdem ab und zu **Einstellungen → Vollständige Sicherung**.
- **Google-Anmeldung:** gilt ca. 1 Stunde (kein Server). Falls das Anmeldefenster in der Home-Bildschirm-App nicht aufgeht: Scriptable-Export nutzen.
- **Kostenlose Kursdaten:** können verzögert sein; Finnhub gratis nur US-Börsen; Alpha Vantage gratis nur ~25 Abrufe pro Tag.
- **Max. 64 geplante Mitteilungen** pro App: `aufgaben` plant höchstens die nächsten 60.

## 11. Datenschutz

- Kalenderdaten, Aufgaben, Watchlist und Bestände bleiben **auf deinem Gerät** (Web-App: Browser-Speicher; Scriptable: dein iCloud-Ordner).
- An die Aktien-API gehen **nur Ticker** (und ISIN bei der Suche).
- TradingView-Widgets werden direkt von TradingView geladen und sehen dabei die Watchlist-Symbole. Abschaltbar in den Einstellungen.
- Kein Login bei Broker oder TradingView, keine Zugangsdaten werden gespeichert oder abgefragt.
- Das Repository enthält **nur Code** – keine persönlichen Daten, keine Keys.

## 12. Für Entwickler

```bash
npm install
```
```bash
npm test
```
```bash
npm run dev
```
```bash
npm run build
```

- `shared/src/` – geteilte Logik (eine Quelle für beide Teile), `shared/config.schema.json` – JSON-Schema der Konfiguration.
- `scriptable/lib.js` wird mit `npm run build:scriptable` aus `shared/src` + `scriptable/src/lib.entry.js` erzeugt.
- `tests/` – Vitest: Logik, CSV-Beispieldateien, ICS, Aktien-API (simuliert) und alle Scriptable-Skripte in einer nachgebauten Scriptable-Laufzeit.
- `tools/smoke.mjs` – Rauchtest der gebauten Web-App im iPhone-Format (braucht Playwright/Chromium).
- `.github/workflows/deploy.yml` – Build + Tests + Veröffentlichung auf GitHub Pages.
- Neue Datenquelle: `StockProvider` in `shared/src/stocks.ts` implementieren und in `createProvider` eintragen.

## 13. Serbisch lernen

Reiter **Lernen**: ein Lernpfad mit 36 Einheiten in drei Stufen. Der Schwerpunkt liegt auf Sprechen und Verstehen.
- **A1 · Grundlagen** (12 Einheiten): Begrüßung, Zahlen, Familie, Essen, Einkaufen, Weg, Zeit, Smalltalk, Arbeit, Telefonieren, Meinungen, Vergangenheit/Zukunft.
- **A2 · Alltag** (12): Wohnen, Gesundheit, Freizeit, Reisen, Kleidung, Feste und Bräuche, Tagesablauf, Beziehungen, Bank/Post/Ämter, Erzählen, Wünsche und Pläne, Stadt und Land.
- **B1 · Gespräche** (12): Diskutieren, Beruf und Karriere, Nachrichten und Gesellschaft, Kultur und Medien, Probleme lösen, Erinnerungen, Gefühle ausdrücken, Wohnungssuche, Reiseberichte, Redewendungen, Höflich und direkt, Ziele und Zukunft. Hintergrund und Vorbilder stehen in `LERN_NOTES.md`.

**So lernst du**
1. Oben auf **Weiterlernen** tippen. Eine Lektion dauert 3–5 Minuten: neue Wörter kennenlernen, erkennen, bilden, sprechen.
2. Falsch beantwortete Aufgaben kommen am Ende der Lektion noch einmal.
3. Am Ende jeder Einheit gibt es einen Test. Wer schon etwas kann, darf ihn vorziehen; ab 80 % ist die nächste Einheit frei.
4. **Wiederholen** übt alle fälligen und schwachen Wörter (Wiederholung mit wachsenden Abständen: 1, 2, 4, 8 … Tage).
5. Zu Beginn empfohlen: **Kyrillische Schrift** (5 kurze Gruppen). Unter Lern-Einstellungen lässt sich die Anzeige auf Kyrillisch umstellen.

**Sprechen**
- Sprechübungen funktionieren immer so: deutschen Satz sehen, laut auf Serbisch sagen, dann **Lösung zeigen** und anhören, ehrlich bewerten („Konnte ich“ / „Noch nicht“).
- **Aufnehmen**: die eigene Stimme aufnehmen und direkt mit der Vorlage vergleichen.
- **Sprechen** (automatische Erkennung) erscheint nur, wo das Gerät es erlaubt. In der App auf dem Home-Bildschirm sperrt iOS die Spracherkennung, in Safari funktioniert sie (mit Internet).
- Keine serbische Stimme auf dem iPhone? Einstellungen › Bedienungshilfen › Gesprochene Inhalte › Stimmen › **Kroatisch** laden. Die App nimmt automatisch eine serbische, kroatische oder bosnische Stimme.

**Für echte Gespräche**
- **Gespräch vorbereiten**: Phrasenpakete (Kennenlernen, Essen gehen, Einladungen, Smalltalk, Nachfragen). Mit „Deutsch zuerst“ erst selbst überlegen, dann aufdecken.
- **Mit Partner üben**: zufällige Fragen an deine Gesprächspartner, mit Antwortbeispielen zum Verstehen.
- **Eigene Notizen**: Wörter und Sätze aus echten Gesprächen eintragen; sie kommen in die Wiederholung.
- **Fortschritts-Check** nach 1, 3 und 6 Monaten: kurze Sprechaufgaben, am besten mit einem Zuhörer.

**Tägliche Erinnerung**: Lern-Einstellungen › Erinnerung › Uhrzeit wählen, dann Einstellungen › Scriptable › „Für Scriptable kopieren“ und in Scriptable `setup` übernehmen. Das Skript `aufgaben` plant die Erinnerung (auch über die tägliche Automation).

**Inhalte erweitern**: Alle Wörter und Sätze liegen als JSON in `content/serbisch/` (eine Datei pro Einheit, dazu `kyrillisch.json`, `gespraech.json`, `partner.json`, `checks.json`). Neue Einträge brauchen nur `id`, `sr` (lateinisch), `de`, `typ` und `bsp` (Beispielsatz). Danach:
```bash
npm run lernen:anreichern
```
Das ergänzt Kyrillisch, Aussprachehilfe und Audio-Referenz, prüft die Struktur und aktualisiert `LERN_PRUEFLISTE.md`.
