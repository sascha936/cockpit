# Fortschritt

## Serbisch lernen: Ausbau auf B1 – Stand 02.12.2026
- 36 Einheiten (A1/A2/B1 je 12), 842 Einträge, 186 Lektionen, 40 Dialoge, rund 1.700 Wortformen. 21 Einträge mit `needs_review` (siehe `LERN_PRUEFLISTE.md`).
- Tests: 207 grün. Rauchtests Lernen und App bestanden. Der Lernbereich lädt getrennt (415 KB, offline gespeichert).

## Serbisch lernen – Stand 02.12.2026 (erste Version)
- Recherche: `LERN_NOTES.md`. Entscheidungen: `DECISIONS.md` Nr. 36–46. Prüfliste: `LERN_PRUEFLISTE.md`.
- **Inhalte**: 12 Einheiten, 340 Einträge, 66 Lektionen, 16 Dialoge, Kyrillisch-Modul (30 Buchstaben, 5 Gruppen), 5 Phrasenpakete, 22 Partnerfragen, Checks nach 1/3/6 Monaten.
- **Übungstypen**: Karte, Auswahl (beide Richtungen, mit Bildern), Paare, Hören (Auswahl), Diktat, Wortbausteine (beide Richtungen), Lückentext, Sprechen (übersetzen und nachsprechen, mit Erkennung oder Aufnahme), Dialog.
- **Tests**: 183 Unit-Tests grün (davon 27 für das Lernmodul: Umschrift, Aussprache, Wiederholung, Antwortprüfung, Aufgaben-Generator, Struktur aller Inhalte). Rauchtest `tools/smoke-lernen.mjs`: komplette Lektion im iPhone-Format ohne Fehler. Rauchtest der restlichen App weiterhin 10/10.
- **Nicht auf dem iPhone geprüft**: Sprachausgabe-Stimmen, Mikrofon-Aufnahme, Spracherkennung in Safari.
- **Offen für dich**: Inhalte mit Gesprächspartnern prüfen (9 markierte Einträge, Rest stichprobenartig), Stimme laden, Erinnerung einrichten (TODO_FUER_MICH.md Schritt 6).


## Redesign – Stand 02.12.2026
- Recherche und Muster: `DESIGN_NOTES.md`.
- **Tests:** 143 Unit-Tests grün (`npm test`), Typprüfung ohne Fehler, Produktions-Build ok.
- **Rauchtest** (`tools/smoke.mjs`, iPhone 13, Kursdaten als Test-Fixtures): 10/10 Schritte. Geprüft werden Leerzustand, Termine einfügen, Regel anlegen, Abhaken mit Snackbar und Rückgängig, Aktien ohne Key, Suche und Watchlist, Detail-Sheet mit Chart, Fadenkreuz und Kennzahlen, Export für Scriptable ohne Keys, Dunkelmodus, Manifest und Service Worker. Dazu die Prüfung, dass nirgends Emojis vorkommen.
- **Vorschau:** https://claude.ai/artifact/Prd9iviAhtBteFnE4jiNHf (Beispieldaten nur dort, Mitteilung von Scriptable als Nachbildung).
- **Offen:** Redesign auf GitHub pushen, damit https://sascha936.github.io/cockpit/ aktualisiert wird. Twelve-Data-Key anlegen (TODO_FUER_MICH.md, Schritt 4b).
- **Nicht live geprüft:** Twelve Data und Finnhub mit echtem Key (Netz in der Build-Umgebung gesperrt), Scriptable-Skripte auf einem echten iPhone.

---

## Erste Version

**Stand: 19.11.2026 – alle Etappen (a–i) erledigt.** Alles läuft lokal mit Demo-Daten; veröffentlicht wurde nichts.

## Zusammenfassung
- **Tests:** 133 Unit-Tests in 9 Dateien, alle grün (`npm test`). Typprüfung (`npm run typecheck`) ohne Fehler. Produktions-Build ok.
- **Rauchtest der Web-App** im iPhone-13-Format (Chromium): 8/8 Schritte bestanden – Demo-Termine, Scriptable-Einfügen, Aufgaben, Aktien, CSV-Import mit ISIN→Ticker, Scriptable-Export (ohne Bestände/Keys), Hell/Dunkel, Speichern nach Neuladen, Manifest + Service Worker.
- **Scriptable:** alle 7 Skripte laufen in einer nachgebauten Scriptable-Laufzeit (Widgets in allen Größen, Erinnerungsplanung, Abhaken, Offline-Cache, Export). Auf einem echten iPhone sind sie **noch nicht getestet** (geht nur bei dir).
- **Was du tun musst:** siehe `TODO_FUER_MICH.md` (GitHub Pages, Scriptable einrichten, Kurzbefehl-Automation, optional Finnhub-Key und Google-Client-ID).

## Etappen
| | Etappe | Status | Wo |
|---|---|---|---|
| a | Gemeinsames Konfigurationsschema | ✅ | `shared/config.schema.json`, `shared/src/config.ts`, Beispiel `shared/examples/config.example.json` |
| b | Scriptable-Skripte mit Mock-Daten | ✅ | `scriptable/*.js`, Test-Laufzeit `tests/scriptable-mock.ts` |
| c | Web-App mit Mock-Daten | ✅ | `web/` (React, PWA, 4 Seiten, Hell/Dunkel, große Schrift) |
| d | Kalenderanbindung | ✅ | Google OAuth (`web/src/lib/google.ts`), ICS-Datei/-Link (`shared/src/ics.ts`), Scriptable-JSON |
| e | Aufgaben/Regeln/Erinnerungen | ✅ | `shared/src/tasks.ts`, `scriptable/aufgaben.js` |
| f | TradingView-Widgets | ✅ | `web/src/components/TradingView.tsx` (Ticker-Leiste, Marktübersicht, Mini-Charts, News-Timeline aus der Watchlist) |
| g | CSV-Import | ✅ | `shared/src/csv.ts`, `web/src/components/CsvImport.tsx`, 5 Beispieldateien in `tests/fixtures/csv` |
| h | Echte Aktien-API hinter Key-Feld | ✅ | `shared/src/stocks.ts` (Finnhub, Alpha Vantage, Mock), `shared/src/market.ts` (Cache, Rate-Limit) |
| i | Deployment-Vorbereitung | ✅ | `.github/workflows/deploy.yml` |

## Was getestet ist
- Schlüsselworterkennung (Groß/klein, ß/ss, Umlaute, Wortanfang), Datumserkennung im Text, Jahreswechsel
- Fristberechnung (Regeln, feste Uhrzeit, Sommerzeit), Dringlichkeit, Sortierung, Serien-IDs
- Erinnerungszeiten (2 Tage/1 Tag/3 Std., Sofort-Erinnerung, stabile IDs)
- Kursformatierung (deutsch, Vorzeichen, Pennystocks, Währungen), Datums-/Zeittexte
- CSV: Semikolon/Komma/Tab, BOM, CRLF, Anführungszeichen, „sep=“, deutsche/englische Zahlen, Summenzeilen, Transaktionslisten, fehlerhafte Zeilen
- ICS: Zeitzonen, ganztägig, Zeilenfaltung, wöchentlich mit BYDAY/EXDATE/RECURRENCE-ID, monatlich mit COUNT, DURATION, abgesagt
- Aktien-API (simuliert): Finnhub/Alpha Vantage-Antworten, 429/401/kein Zugriff/offline, Cache, veraltete Werte, Schwellen
- Konfiguration: Schema-Gültigkeit (ajv), Validierung/Korrektur, Migration, Scriptable-Export ohne Keys/Bestände
- Google-Termine-Zuordnung

## Offen / bekannte Grenzen
- **Nicht auf echtem iPhone getestet** (Scriptable-API wurde aus der Dokumentation nachgebaut). Falls etwas hakt: Fehlermeldung in Scriptable notieren.
- **TradingView-Doku** war aus der Build-Umgebung nicht erreichbar; die Widgets nutzen die bekannten Einbettungs-Skripte. Im Rauchtest wurden fremde Hosts blockiert, die Widgets selbst also nicht live geprüft.
- **Finnhub/Alpha Vantage** konnten mangels Key und wegen Netzsperre nur simuliert getestet werden. CORS bei Finnhub ist nicht verifiziert (laut Nutzerberichten erlaubt); bei Problemen zeigt die App gespeicherte Werte und einen Hinweis.
- **ICS-Links von Google/iCloud** gehen im Browser nicht (CORS) – Datei-Import oder Scriptable nutzen.
- **Web-Push** ohne Server nicht möglich → Erinnerungen über Scriptable.
- **Widget-Aktualisierung** bestimmt iOS selbst.
- **Kein Overlay** über anderen Apps (iOS erlaubt das nicht).
- Abgehakte Aufgaben werden nicht zwischen Web-App und Scriptable synchronisiert.
- Depot: Wechselkurs USD→EUR muss von Hand gepflegt werden.

## Commits
Siehe `git log` – ein Commit pro abgeschlossener Etappengruppe.
