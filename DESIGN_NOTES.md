# Design-Notizen

Kurze Auswertung etablierter Apps und welche Muster Cockpit übernimmt. Übernommen werden Muster, keine Logos, Farben einzelner Marken oder Markenelemente.

## Quellen
- Apple: Bedienungsanleitung „Aktien“ (Chart halten = Wert an einem Zeitpunkt, Zeitraum-Leiste über dem Chart, Kennzahlen und News darunter), Human Interface Guidelines „Sheets“ (Grabber, Wischen nach unten schließt, Detents) und „Charting data“ (Linienchart, einheitlicher Stil).
- Trade Republic: Hilfe-Artikel zum neuen App-Design, Fallstudie auf Dribbble, Berichte zum Redesign 2022 (Zeitraum-Navigation oben am Chart, Chartfarbe nach Performance statt nach Firmenfarbe besser lesbar).
- TradingView, cTrader, Robinhood: Hilfeseiten zu Charts (pro Zeitraum ein eigenes Kerzen-Intervall, z. B. 1T = 5 Minuten).
- Revolut: Produktseite Aktien (Kennzahlen KGV, EPS, Marktkapitalisierung), Analyse der Weboberfläche (flach, ohne Schatten, viel Weißraum).
- Things 3: Designstudien (Abhaken als kurze Animation von etwa 0,5 s, erledigte Aufgaben verschwinden ruhig aus der Liste).
- Linear: Blogartikel zum UI-Redesign (reduziertes, fast farbloses Graustufensystem, eine Akzentfarbe, Farben systematisch erzeugt).
- Material Design: Snackbars (eine kurze Zeile, unten, immer nur eine gleichzeitig, optional eine Aktion wie „Rückgängig“).

## Erkenntnisse

**Layout und Abstände**
- iOS-typisch: großer, linksbündiger Seitentitel, darunter gruppierte Listen mit feinen Trennlinien statt vieler einzelner Karten.
- Ein einheitliches 4/8-pt-Raster: 16 pt seitlicher Rand, 12 pt Zeilenabstand in Listen, 24–32 pt zwischen Abschnitten.
- Finanz-Apps (Apple Aktien, Trade Republic): Name links, Kurs und Veränderung rechtsbündig, Zahlen in Tabellenziffern.

**Typografie**
- Systemschrift (SF Pro auf dem iPhone), wenige Stufen: Großer Titel 32, Titel 22, Überschrift 17 halbfett, Text 17, Neben-Text 15, Fußnote 13.
- Große Zahlen (Kurs im Detail) als einziger „lauter“ Moment, sonst ruhig.

**Farben**
- Neutrale Graustufen mit leichtem Blaustich, eine Akzentfarbe für Bedienelemente.
- Grün und Rot nur semantisch (Kursveränderung, Fristen), nie dekorativ. Chartfarbe richtet sich nach der Performance im gewählten Zeitraum.
- Keine Verläufe, keine Glow-Effekte, Schatten nur beim Sheet.

**Listen, Detailseiten, Navigation**
- Untere Tab-Leiste mit vier Einträgen und dünnen, einheitlichen Linien-Icons.
- Detailansicht einer Aktie als Bottom Sheet: Grabber oben, Wischen nach unten schließt, Zeitraum-Umschalter als Segmented Control, Chart mit Fadenkreuz beim Halten und Ziehen (Datum und Kurs ersetzen oben die Kursanzeige), Kennzahlen als zweispaltige Tabelle, darunter Nachrichten.
- Leerzustände: ein Satz, was fehlt, und höchstens eine Aktion. Keine Illustrationen.

**Status und Erfolg**
- Wenn sich die Oberfläche sichtbar ändert, gibt es keine extra Meldung.
- Sonst eine einzeilige Snackbar unten („Gespeichert“, „3 Termine übernommen“), optional mit „Rückgängig“.
- Fehler sachlich, mit nächstem Schritt: „Keine Verbindung. Erneut versuchen.“
- Abhaken: Kreis füllt sich, Text wird grau und durchgestrichen, Zeile wandert nach kurzer Pause in „Erledigt“.

## Geplante Änderungen (Reihenfolge der Umsetzung)
1. Design-Tokens zentral in `web/src/theme.css` (Farben, Abstände, Schriftgrößen, Radien, Bewegung).
2. Icons: Lucide (dünne Linien-Icons), alle Emojis entfernen – Web-App und Scriptable (dort SF Symbols).
3. Navigation: Tab-Leiste mit Icons, kurze Titel „Termine“, „Aufgaben“, „Aktien“, „Einstellungen“.
4. Snackbar statt Toast mit Emoji; einzeilig, optional „Rückgängig“.
5. Termine: gruppierte Liste nach Tagen, Fristhinweis als dezente Zeile, sachlicher Leerzustand.
6. Aufgaben: Abhaken mit Animation, „Erledigt“-Bereich, Rückgängig.
7. Aktien: Watchlist als Liste, Tippen öffnet Bottom Sheet mit Chart (1T/1W/1M/1J/Max, Fadenkreuz), Kennzahlen-Tabelle und News; Depot als ruhige Tabelle.
8. Einstellungen: iOS-artige gruppierte Liste, sachliche Texte.
9. Demo-Daten komplett entfernen: Demo-Termine, Demo-Kurse/News, Beispiel-Watchlist, Beispielregel, Mock-Datenquelle; leere Zustände stattdessen. Datenquelle ohne Key zeigt „API-Key fehlt“.
10. Chartdaten: neue Datenquelle Twelve Data (kostenlos, 800 Abrufe/Tag, 8/Min.), weil Finnhub kostenlos keine historischen Kurse liefert. Kennzahlen von Finnhub.
11. Scriptable: Emojis raus, SF Symbols, Demo-Fallback raus.
12. Eine einzige Vorschau (claude.ai) mit Beispieldaten nur im Vorschau-Rahmen, um Erinnerungsmitteilung und Snackbar zu zeigen. Die App selbst enthält keine Beispieldaten.
