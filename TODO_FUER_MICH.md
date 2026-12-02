# Was du selbst tun musst

Alles ist vorbereitet. Die App startet leer und zeigt auf jeder Seite, was noch fehlt. Diese Schritte kann nur ich nicht für dich erledigen. Alles ist **kostenlos**, du musst **nirgends Zahlungsdaten** eingeben.

Reihenfolge: 1 → 2 → 3 sind wichtig. 4 und 5 sind optional.

---

## 1. Web-App auf GitHub Pages veröffentlichen (ca. 10 Minuten, einmalig)

1. Auf **github.com** ein kostenloses Konto anlegen (falls noch nicht vorhanden).
2. Oben rechts **+ → New repository**.
   - Name: z. B. `cockpit`
   - **Public** wählen (GitHub Pages ist im kostenlosen Tarif nur für öffentliche Repositories möglich – das Repo enthält nur Code, keine persönlichen Daten).
   - *Keine* README/.gitignore anhaken → **Create repository**.
3. Am Computer im Projektordner (alles ist schon lokal committet):
   ```bash
   git remote add origin https://github.com/DEINNAME/cockpit.git
   ```
   ```bash
   git push -u origin main
   ```
   (Ohne Computer: Auf github.com „uploading an existing file“ wählen und alle Dateien außer `node_modules` und `dist` hochladen.)
4. Auf github.com im Repository: **Settings → Pages → Build and deployment → Source: „GitHub Actions“**.
5. Reiter **Actions** öffnen: Der Ablauf „Deploy“ läuft (ca. 2 Minuten, inkl. aller Tests). Falls er nicht von selbst startet: „Deploy“ → **Run workflow**.
6. Deine Adresse: `https://DEINNAME.github.io/cockpit/` → in Safari öffnen → **Teilen → Zum Home-Bildschirm** (siehe README, Abschnitt 1).

## 2. Scriptable einrichten (ca. 10 Minuten)

1. Die 7 Skripte nach Scriptable bringen (README, Abschnitt 2 – am einfachsten über **Web-App → Einstellungen → Scriptable-Skripte holen**).
2. In Scriptable **setup** antippen. Bei den Fragen von iOS **Kalender** und **Mitteilungen erlauben**.
   Falls du das verpasst hast: iPhone-**Einstellungen → Scriptable** → Kalender und Mitteilungen einschalten.
3. Web-App → Einstellungen → **Für Scriptable kopieren**, dann in Scriptable **setup → Aus Zwischenablage übernehmen**.
4. Widgets anlegen (README, Abschnitt 4).

## 3. Tägliche Automation in Kurzbefehle (ca. 3 Minuten)

Genaue Schritte: README, Abschnitt 5. Kurz: **Kurzbefehle → Automation → + → Tageszeit 08:00, täglich → Sofort ausführen → Aktion „Scriptable: Run Script“ → Skript `aufgaben`, „Run In App“ aus → Fertig.**

## 4. Kostenlose Aktien-Keys (Finnhub und Twelve Data, je ca. 3 Minuten)

Ohne Key zeigt die Aktienseite „API-Key fehlt“.

### 4a. Finnhub (Kurse, Nachrichten, Kennzahlen)

1. **finnhub.io** öffnen → **Get free API key**.
2. Mit E-Mail und Passwort registrieren (keine Kreditkarte nötig) und die E-Mail bestätigen.
3. Im **Dashboard** steht dein **API Key** → kopieren.
4. Web-App → **Einstellungen → Datenquellen** → bei „Kurse und Nachrichten“ Datenquelle **Finnhub** → Key einfügen → **Verbindung testen**.
5. Web-App → **Für Scriptable kopieren** → Scriptable **setup → Aus Zwischenablage übernehmen** → **API-Key eintragen** → Key einfügen.

Wissenswert (Stand der Recherche): kostenloser Tarif mit **60 Abrufen pro Minute**, nur für **private Nutzung**, Kurse vor allem für **US-Börsen**, Firmen-News und Suche inklusive. Gib den Key nicht weiter und lade ihn nirgends hoch.

### 4b. Twelve Data (Kursverlauf/Chart)

1. **twelvedata.com** öffnen → **Get your free API key** (bzw. „Sign up“), Tarif **Basic (kostenlos)**. Keine Zahlungsdaten eingeben.
2. Nach dem Bestätigen der E-Mail im Dashboard unter **API Keys** den Key kopieren.
3. Web-App → **Einstellungen → Datenquellen** → bei „Kursverlauf (Chart)“ Datenquelle **Twelve Data** → Key einfügen → **Verbindung testen**.

Kostenloser Tarif: 800 Abrufe pro Tag, 8 pro Minute, US-Börsen. Ein Chart-Zeitraum kostet einen Abruf und wird zwischengespeichert.

*Alternative:* **Alpha Vantage** (alphavantage.co → „Get free API key“). Kostenlos, aber nur ca. **25 Abrufe pro Tag** – reicht nur für 2–3 Aktien.

## 5. Google Kalender verbinden – optional

Nur nötig, wenn du Termine **direkt in der Web-App** aus Google holen willst. Der Weg über Scriptable (`export-termine`) funktioniert auch ohne das.

1. **console.cloud.google.com** öffnen und mit deinem Google-Konto anmelden. Falls nach einem Abrechnungskonto gefragt wird: **überspringen** – die Calendar API braucht keins.
2. Oben **Projekt auswählen → Neues Projekt** → Name „Cockpit“ → **Erstellen**.
3. Menü **APIs & Dienste → Bibliothek** → „**Google Calendar API**“ suchen → **Aktivieren**.
4. Menü **Google Auth Platform** (früher „OAuth-Zustimmungsbildschirm“) → **Jetzt starten**:
   - App-Name: „Cockpit“, Support-E-Mail: deine
   - Zielgruppe: **Extern**
   - Kontakt-E-Mail: deine → zustimmen → **Erstellen**
5. **Zielgruppe** (Audience) → unter **Testnutzer** deine eigene Gmail-Adresse hinzufügen. Status bleibt „Test“ – das ist richtig so.
6. **Datenzugriff** (Data access) → **Bereiche hinzufügen** → `.../auth/calendar.readonly` → Speichern.
7. **Clients → Client erstellen**:
   - Anwendungstyp: **Webanwendung**
   - **Autorisierte JavaScript-Quellen**: `https://DEINNAME.github.io` (ohne `/cockpit` und ohne Schrägstrich am Ende)
   - **Erstellen** → die **Client-ID** (endet auf `.apps.googleusercontent.com`) kopieren. Ein „Client-Secret“ brauchst du **nicht**.
8. Web-App → **Einstellungen → Kalender** → Client-ID einfügen → **Verbinden** → anmelden. Google warnt „App nicht verifiziert“ → **Weiter** (es ist deine eigene App).
9. Danach erscheinen deine Google-Kalender zur Auswahl.

Hinweis: Die Anmeldung gilt ca. 1 Stunde. Die geladenen Termine bleiben aber gespeichert; zum Aktualisieren unter **Termine** oben rechts auf das Aktualisieren-Symbol tippen.

## 6. Serbisch lernen einrichten (ca. 5 Minuten)

1. **Stimme laden** (für die Sprachausgabe): iPhone-Einstellungen › Bedienungshilfen › Gesprochene Inhalte › Stimmen › **Kroatisch** (falls angeboten auch Serbisch) laden. Danach in der App: Lernen › Einstellungen (Symbol oben rechts) › **Probe anhören**.
2. **Mikrofon erlauben**, wenn die App beim ersten „Aufnehmen“ fragt.
3. **Erinnerung**: Lernen › Einstellungen › Erinnerung › Uhrzeit wählen. Dann Einstellungen › Scriptable › **Für Scriptable kopieren** und in Scriptable `setup` › „Aus Zwischenablage übernehmen“. Vorher die Scriptable-Skripte neu laden (Einstellungen › Scriptable › Skripte), weil `aufgaben` und `lib` geändert wurden.
4. **Inhalte prüfen lassen**: `LERN_PRUEFLISTE.md` mit deinen Gesprächspartnern durchgehen. Alle Inhalte sind von mir geschrieben und sorgfältig, aber nicht von Muttersprachlern geprüft. Am wichtigsten: die Beispielsätze und die Hinweise zur Grammatik.
5. Für automatische Spracherkennung die App-Adresse in **Safari** öffnen (nicht vom Home-Bildschirm). Achtung: Safari hat einen eigenen Speicher, der Lernfortschritt dort ist getrennt. Übertragen geht über Einstellungen › Sichern und wiederherstellen.

## 7. Kleinigkeiten

- In der Web-App unter **Einstellungen → Watchlist** deine Aktien eintragen und „wichtig“ markieren. Für die TradingView-Widgets bei Bedarf das TradingView-Symbol ergänzen (z. B. `XETR:SAP`).
- Unter **Einstellungen → Regeln** deine Regeln anlegen (z. B. Fußball, Elternabend, Verein).
- Wechselkurs Dollar → Euro gelegentlich anpassen, wenn du das Depot nutzt.
- Ab und zu **Einstellungen → Vollständige Sicherung** herunterladen.
