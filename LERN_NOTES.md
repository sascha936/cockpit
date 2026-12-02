# Lern-Notizen: Serbisch-Modul

Auswertung bekannter Sprachlern-Apps und was das Serbisch-Modul daraus übernimmt. Übernommen werden Mechaniken, keine Namen, Grafiken, Figuren oder Code.

## Quellen
- Duolingo: Blog „Spaced repetition for learning“, „Ways to practice“, „New home screen design“ (Lernpfad), Forschungspapier zu Einheiten mit Abschlussprüfung, UX-Analysen (uxplanet, uxdesign.cc).
- Pimsleur: eigene Methodenbeschreibung (Graduated Interval Recall, Anticipation), Wikipedia, kritische Rezension Choe (Teachers College).
- Babbel: Beschreibungen des Review Managers (Karteikarte, schriftlich, mündlich), Erfahrungsberichte.
- Busuu: Gesprächsübungen mit Muttersprachlern bzw. Freunden, Korrektur durch die Gesprächspartner.
- Memrise: Videos von Muttersprachlern mit Alltagssätzen, Wiederholung mit wachsenden Abständen.
- Technik: WebKit-Bugtracker und Apple-Developer-Foren zu Spracherkennung (nicht in Home-Bildschirm-Apps) und zu fehlenden Stimmen in `speechSynthesis` auf iOS.

## Was die Apps gemeinsam haben

| Mechanik | Wo | Erkenntnis |
|---|---|---|
| Linearer Lernpfad aus Einheiten, jede mit Abschlusstest | Duolingo | Klare nächste Aktion, kein Suchen. Ein Test am Ende prüft die ganze Einheit. |
| Kurze Lektionen (3–5 Min.) | alle | Passt in Alltag und Pausen. |
| Erst erkennen, dann selbst produzieren | Duolingo | Neue Wörter zuerst als Auswahl, später als Übersetzung, zuletzt gesprochen. |
| Falsche Antworten kommen in derselben Lektion wieder | Duolingo | Fehler werden sofort korrigiert, Lektion endet erst, wenn alles einmal richtig war. |
| Wiederholung mit wachsenden Abständen | alle | Falsch: bald wieder. Richtig: späterer Termin. |
| Antizipation: erst selbst sagen, dann Lösung hören | Pimsleur | Stärkstes Mittel fürs Sprechen. Funktioniert ohne Spracherkennung. |
| Fokus auf gesprochene Alltagssätze | Pimsleur, Memrise | Ganze Sätze statt Einzelwörter, wenig Grammatiktheorie. |
| Wiederholungsbereich mit Auswahl des Formats | Babbel | Karteikarte, schriftlich oder mündlich. |
| Üben mit echten Menschen | Busuu | Muttersprachler korrigieren. Hier: deine Gesprächspartner. |
| Tagesziel, Serie, Wochenübersicht | Duolingo | Motiviert, darf aber nicht lärmen. Hier ohne Effekte und ohne Lob. |
| Fortschritt sichtbar pro Einheit | alle | Fortschrittsbalken, erledigte Lektionen. |

## Was übernommen wird
1. **Lernpfad**: 12 Einheiten nach Alltagsrelevanz, nacheinander freigeschaltet. Jede Einheit 5–8 Lektionen und ein Einheitentest. Wer schon etwas kann, darf den Test vorziehen und so die nächste Einheit freischalten.
2. **Lektionsablauf**: neue Wörter zuerst als Karte (Bedeutung, Aussprache, Hören), dann Erkennen (Auswahl, Paare, Hören), dann Produzieren (Wortbausteine, Lückentext, Sprechen). Falsche Aufgaben kommen am Ende der Lektion erneut.
3. **Sprechen zuerst**: in jeder Lektion mehrere Sprechübungen im Pimsleur-Stil: deutschen Satz sehen, selbst laut sagen, dann Lösung hören und vergleichen. Wo Spracherkennung verfügbar ist, wird zusätzlich automatisch verglichen. Immer möglich: eigene Aufnahme anhören und neben die Vorlage legen.
4. **Wiederholung**: Leitner-System mit 8 Stufen (Abstände 0, 1, 2, 4, 8, 16, 32, 64 Tage). Richtig: eine Stufe höher. Falsch: zwei Stufen tiefer und am selben Tag erneut. Pro Wort gespeichert: Stufe, nächster Termin, richtig/falsch-Zähler.
5. **Wiederholen-Bereich** mit allen fälligen und schwachen Wörtern, wahlweise als gemischte Übung oder nur Sprechen.
6. **Tagesziel, Serie, Woche**: Punkte pro richtiger Aufgabe, Ziel einstellbar, Serie zählt Tage mit mindestens einer abgeschlossenen Lektion. Dezent als Zahlen und schmale Balken.
7. **Gespräche**: Phrasenpakete zur Vorbereitung und Gesprächsstarter für die Partner, beides ohne Bewertung, zum Durchgehen und Vorlesen.
8. **Eigene Notizen** aus echten Gesprächen kommen in dieselbe Wiederholung.
9. **Fortschritts-Check** nach 1, 3 und 6 Monaten: feste Sprechaufgaben, Selbsteinschätzung plus (falls verfügbar) automatischer Vergleich. Ergebnisse werden gespeichert, damit man die Entwicklung sieht.

## Bewusst nicht übernommen
- Figuren, Belohnungsanimationen, Konfetti, Lob-Texte, Ranglisten, Herzen/Leben (bestrafen Fehler und bremsen beim Sprechen).
- Grammatik-Lektionen. Grammatik steckt in den Beispielsätzen; Kasus- und Aspekt-Hinweise stehen bei Bedarf als kurze Notiz am Eintrag.

## Technische Grenzen (iPhone)
- **Sprachausgabe**: `speechSynthesis` mit `sr-RS`. iOS hat oft keine serbische Stimme. Dann nutzt die App eine kroatische (`hr-HR`) oder bosnische Stimme, die lateinisch geschriebenes Serbisch sehr ähnlich ausspricht. Ohne passende Stimme bleiben Lautschrift und die eigene Aufnahme. Kostenlose, zuverlässige TTS-Dienste ohne Server und ohne Key gibt es nicht; bezahlte sind ausgeschlossen.
- **Spracherkennung**: `webkitSpeechRecognition` funktioniert in Safari, laut WebKit-Bugtracker aber nicht in Web-Apps auf dem Home-Bildschirm. Die App erkennt das und bietet dann Aufnahme plus Selbsteinschätzung an. Für automatische Auswertung die App in Safari öffnen (gleiche Adresse; Achtung: Safari und Home-Bildschirm-App haben getrennte Speicher).
- **Erinnerung zur festen Uhrzeit**: Web-Apps können das ohne Server nicht. Die tägliche Lern-Erinnerung plant Scriptable (Skript „aufgaben“).
