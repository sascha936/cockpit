# Entscheidungen (autonom getroffen)

Format: Entscheidung – Begründung.

1. **React + TypeScript + Vite** für die Web-App – verbreitet, gut testbar, kostenlos.
2. **Geteilte Logik in `shared/src` (TypeScript)**, für Scriptable mit esbuild zu `scriptable/lib.js` gebündelt – eine Quelle für beide Teile; `lib.js` ist erzeugt und wird nicht von Hand bearbeitet.
3. **Finnhub als Standard-Datenquelle** (kostenloser Plan: 60 Abrufe/Minute, Kurse + Firmen-News + Suche, nur für private Nutzung). Alpha Vantage ist als Alternative eingebaut, hat kostenlos aber nur ca. 25 Abrufe/Tag – für eine Watchlist mit News zu wenig. Einschränkung Finnhub gratis: im Wesentlichen nur US-Börsenkurse; deutsche Kürzel wie `SAP.DE` liefern oft „kein Zugriff“. Empfehlung: US-Listing verwenden (z. B. `SAP`).
4. **TradingView-Widgets über die klassischen Einbettungs-Skripte** (`s3.tradingview.com/external-embedding/embed-widget-*.js`). Die TradingView-Doku war aus der Build-Umgebung nicht erreichbar (Netz gesperrt); die Skripte sind die seit Jahren dokumentierte Form. Laut Nutzungsbedingungen müssen das TradingView-Branding/die Quellenangabe sichtbar bleiben – das wird nicht entfernt. TradingView-Symbole haben das Format `BÖRSE:KÜRZEL` (z. B. `NASDAQ:AAPL`); pro Watchlist-Eintrag gibt es ein eigenes Feld `tvSymbol`, sonst wird es geraten.
5. **ICS-Links:** Google- und iCloud-ICS-Adressen senden keine CORS-Freigabe, darum können sie im Browser nicht direkt geladen werden (öffentliche Berichte; im Build-Container konnte ich die Hosts nicht erreichen). Die App versucht den Abruf trotzdem und zeigt bei Fehler einen klaren Hinweis. Zuverlässig: **.ics-Datei importieren** oder **Scriptable-Export**. Kein Proxy (wäre fremd oder kostenpflichtig).
6. **Google Calendar API** im Browser mit Google Identity Services (Token-Modell, Scope `calendar.readonly`). Geprüft: `www.googleapis.com` sendet `Access-Control-Allow-Origin` → funktioniert direkt im Browser. Der Token gilt ca. 1 Stunde, danach erneut auf „Verbinden“ tippen (kein Server = kein Refresh-Token).
7. **Web-Push:** Echte Push-Nachrichten brauchen auf iOS einen Push-Server (VAPID). Ein kostenloser, zuverlässiger, eigener Server ist nicht vorhanden → nicht eingebaut. Die Web-App zeigt nur Hinweise beim Öffnen (optional als Systembenachrichtigung, solange die App offen ist). **Zuverlässige Erinnerungen kommen aus Scriptable** (`aufgaben.js`, lokale Benachrichtigungen).
8. **Fristen:** Schlüsselwort-Termine ohne erkennbares Datum bekommen als Frist „Terminbeginn minus `keywordLeadHours`“ (Standard 24 h). Ein Datum im Text („bis spätestens 12.05.“, „Frist: 12.05.2026 18:00“) hat Vorrang. Regeln: Terminbeginn minus `daysBefore` Tage/`hoursBefore` Stunden, optional zu fester Uhrzeit (`atTime`).
9. **Wiederholende Termine** werden in ICS mit einer einfachen RRULE-Auswertung (DAILY/WEEKLY/MONTHLY/YEARLY, INTERVAL, COUNT, UNTIL, BYDAY, EXDATE) aufgelöst – genug für typische Trainings-/Vereinstermine.
10. **Aufgaben-ID** = Termin-ID + Startzeit + Regel; so werden einzelne Termine einer Serie getrennt abgehakt.
11. **Scriptable-Export der Konfiguration** enthält nur Watchlist (inkl. „wichtig“ und Schwellen), Regeln, Schlüsselwörter und Erinnerungszeiten. Zusätzlich optional (Häkchen, standardmäßig AUS) die offenen manuellen Aufgaben, damit Scriptable auch dafür erinnern kann. Nie Bestände, nie Keys.
12. **Währungen im Depot:** Finnhub liefert US-Kurse in USD, Broker-CSV meist EUR. Für die Umrechnung gibt es in den Einstellungen einen manuell gepflegten Kurs USD→EUR (kostenlose Live-Devisenkurse sind bei Finnhub nicht frei). Jede Position zeigt ihre Kurswährung.
13. **Speicher:** Web-App nutzt `localStorage` (Daten klein). Hinweis: Safari löscht Daten von Webseiten nach 7 Tagen ohne Nutzung – für **auf dem Home-Bildschirm installierte** Web-Apps gilt das nicht. Deshalb Installation empfohlen + Export-Funktion.
14. **Ordner in Scriptable:** `config.json` liegt in `Scriptable/Cockpit/` (iCloud, sonst lokal), Cache-Dateien daneben.
15. **Basis-Pfad der Web-App** ist relativ (`./`), damit sie unter `https://NAME.github.io/REPO/` ohne Anpassung läuft. Navigation ohne Router (Tabs), daher keine 404-Probleme auf GitHub Pages.
16. **Icons** werden per Skript aus einer SVG erzeugt (Chromium/Playwright im Build-Container), PNGs liegen im Repo, damit der GitHub-Build sie nicht neu erzeugen muss.
17. **Scriptable-Skripte zum Herunterladen in der Web-App** (`/scriptable/*.txt`, beim Build erzeugt) – so geht die Installation ganz ohne Computer. Endung `.txt`, damit Safari den Text anzeigt; in der Dateien-App auf `.js` umbenennen.
18. **Erkennung „aus Kurzbefehle gestartet“** über `config.runsFromShortcut`/`runsWithSiri`/`!runsInApp`: dann läuft `aufgaben` ohne Oberfläche, plant neu und schickt eine Zusammenfassung.
19. **Höchstens 60 geplante Erinnerungen** (iOS-Grenze 64 pro App); Demo-Termine bekommen nie Erinnerungen.
20. **Abhaken ist pro Teil getrennt** (Web-App und Scriptable haben je eigene lokale Daten; eine Synchronisation bräuchte einen Server).
21. **COUNT bei monatlichen Serien**: ungültige Tage (z. B. 31.02.) zählen nicht mit – entspricht RFC 5545.
22. **Kauf/Verkauf-Erkennung im CSV**: „Verkauf“ wird vor „Kauf“ geprüft (sonst würde „Verkauf“ als Kauf zählen – Fehler im Test gefunden und behoben). Dividenden/Gebühren werden ignoriert.
23. **Rauchtest** (`tools/smoke.mjs`) nutzt das vorinstallierte Playwright und läuft nicht im GitHub-Workflow (dort nur Unit-Tests + Build), damit der Workflow schlank und kostenlos bleibt.
24. **GitHub Pages braucht ein öffentliches Repository** im kostenlosen Tarif. Das Repo enthält nur Code. Alternative ohne Veröffentlichung: `npm run build` und `dist/` auf einem anderen kostenlosen Static-Host – nicht vorbereitet, weil nicht verlangt.

## Redesign (Version 2)
25. **Design nach etablierten Mustern** (Recherche in DESIGN_NOTES.md): gruppierte iOS-Listen, eine Akzentfarbe, Grün/Rot nur semantisch, Systemschrift, 4/8-pt-Raster. Alle Werte zentral in `web/src/theme.css`.
26. **Icons:** Lucide (gebündelt, keine CDN-Abhängigkeit) in der Web-App, SF Symbols in Scriptable. Keine Emojis in Texten oder Mitteilungen.
27. **Keine Demo-Daten mehr:** Mock-Datenquelle, Demo-Termine, Beispiel-Watchlist und Beispielregel entfernt. Ohne Daten zeigt jede Seite einen sachlichen Leerzustand. Die Standard-Schlüsselwörter bleiben, weil sie Teil der ursprünglichen Anforderung sind (Konfiguration, keine Beispieldaten). Testdaten gibt es nur noch in `tests/` (Fixtures und Test-Doppel).
28. **Kursverlauf über Twelve Data:** Finnhub liefert im Gratis-Tarif keine historischen Kurse (Kerzen sind Bezahlfunktion). Twelve Data ist kostenlos (800 Abrufe/Tag) und liefert Zeitreihen. Datenquelle für Kurse und für Charts sind getrennt wählbar. Ob Twelve Data CORS erlaubt, konnte ich nicht prüfen (Netz gesperrt); bei Fehler zeigt das Sheet eine sachliche Meldung.
29. **Chart selbst gebaut** (SVG, ohne Bibliothek): Linienchart, gestrichelte Vortageslinie bei 1T, Fadenkreuz per Pointer-Events. Farbe nach Performance im gewählten Zeitraum.
30. **Bottom Sheet** mit Grabber, Wischen nach unten (Abstand > 120 px oder schnelle Bewegung) schließt; Escape und Tippen auf den Hintergrund schließen ebenfalls. Animationen 150–350 ms, bei „Bewegung reduzieren“ aus.
31. **Rückmeldungen:** einzeilige Snackbar unten (2,5 s, mit Aktion 4 s), immer nur eine. Abhaken: Haken, Durchstreichen, nach 0,8 s in „Erledigt“, Snackbar mit „Rückgängig“.
32. **Einstellungen als Liste mit Unterseiten** (wie iOS-Einstellungen) statt aufklappbarer Kästen.
33. **Konfiguration Version 2** (neues Feld `stocks.chartProvider`, Datenquelle `mock` entfällt). Ältere Konfigurationen werden automatisch migriert.
34. **Vorschau auf claude.ai** wird außerhalb des Repos gebaut (Scratchpad), damit die Beispieldaten nicht im Projekt landen.
35. **Nicht gepusht:** Das Redesign liegt als lokaler Commit vor. Die Live-Seite auf GitHub Pages wird erst nach einem Push aktualisiert.

## Serbisch lernen
36. **Eigener Reiter „Lernen“**, Inhalte als JSON in `content/serbisch/`, Logik in `shared/src/lernen/` (getestet), Oberfläche in `web/src/lernen/`. Der Bereich wird erst beim Öffnen geladen (eigenes Bundle), offline durch den Service Worker verfügbar.
37. **Kyrillisch und Aussprachehilfe werden erzeugt** (`npm run lernen:anreichern`), nicht von Hand gepflegt. Die Umschrift lateinisch→kyrillisch ist im Serbischen eindeutig (Ausnahmeliste für nj/dž als zwei Laute). Die Aussprachehilfe ist regelbasiert; Betonung wird nicht markiert (Regel: nie auf der letzten Silbe). Einzelne Einträge können mit `aussprache_manuell` überschrieben werden.
38. **Wiederholung**: Leitner-System mit 8 Stufen (0/1/2/4/8/16/32/64 Tage), falsch = zwei Stufen zurück und nach 10 Minuten wieder fällig. Fälligkeit auf 4 Uhr morgens gerundet.
39. **Punkte**: Lektion 10, Wiederholung 5, Test 20 (nicht bestanden 5), Kyrillisch-Gruppe 5, Check 10. Tagesziel 10/20/30/50. Serie = Tage mit mindestens einer abgeschlossenen Übung. Keine Herzen/Leben, kein Konfetti, keine Ranglisten.
40. **Freischaltung**: Einheit n ist frei, wenn alle Lektionen von n−1 erledigt sind oder der Test von n−1 bestanden ist (Test darf vorgezogen werden, 80 % nötig). Lektionen innerhalb einer Einheit nacheinander.
41. **Sprechübungen ohne Abhängigkeit von der Spracherkennung**: Antizipation (erst sagen, dann Lösung hören) plus Selbsteinschätzung; zusätzlich Aufnahme und Vergleich. Automatische Erkennung nur, wenn `SpeechRecognition` vorhanden ist (nicht in iOS-Home-Bildschirm-Apps). Bewertet werden erkannte Wörter, nicht die Betonung.
42. **Sprachausgabe**: Systemstimme (sr → hr → bs). Keine kostenpflichtige TTS-API. Pro Eintrag kann statt "tts" ein Pfad zu einer Audiodatei hinterlegt werden (z. B. Aufnahmen von Gesprächspartnern).
43. **Bilder für Auswahlaufgaben**: dieselben Linien-Icons wie in der App (Lucide), nur bei konkreten Begriffen. Keine Fotos oder Illustrationen.
44. **Lern-Erinnerung über Scriptable** (`config.lernen.erinnerung`, täglich wiederholend). Die Web-App kann ohne Server keine geplanten Mitteilungen senden.
45. **Lernfortschritt** liegt in `localStorage` (`cockpit.lernen.v1`) und ist Teil der vollständigen Sicherung. Keine Synchronisierung (bräuchte einen Server); übertragen per Sicherung.
46. **Inhaltsumfang**: 12 Einheiten mit 22–40 Einträgen und 5–7 Lektionen (insgesamt 340 Einträge, 66 Lektionen, 16 Dialoge), 30 kyrillische Buchstaben, 5 Phrasenpakete, 22 Partnerfragen, 3 Checks. Unsichere Einträge sind mit `needs_review` markiert und in `LERN_PRUEFLISTE.md` gesammelt.
47. **Stufen A1, A2, B1** (Feld `stufe` pro Einheit, Lernpfad nach Stufen gegliedert, Freischaltung weiter der Reihe nach). Inhalt jetzt 36 Einheiten, 842 Einträge, 186 Lektionen, 40 Dialoge, rund 1.700 verschiedene Wortformen. B1 betont Satzbausteine fürs Gespräch (begründen, abwägen, erzählen, ablehnen, trösten) statt Einzelwörter.
48. **Ehrliche Einordnung**: Die Inhalte decken die Themen von B1 ab. Ein echtes B1 erreicht man aber nur mit viel Sprechen und Zuhören mit Muttersprachlern; die App liefert das Gerüst und die Wiederholung, die Gespräche liefern das Niveau.
