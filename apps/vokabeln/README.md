# Vokabeln

Lern-App für Englisch-Vokabeln mit Karteikarten, Punkten und Tierbabys zum Sammeln.

## Funktionen

- **Foto → Vokabeln:** Eine Buchseite fotografieren. Die App erkennt Englisch und Deutsch und lässt Lautschrift und Überschriften weg. Danach kann man alles in einer Liste prüfen und korrigieren. Die Texterkennung (Tesseract) läuft komplett auf dem Handy.
- **Von Hand eintippen**, mit freiwilliger Notiz.
- **Lektionen** mit einer Vokabelliste zum Bearbeiten und Löschen.
- **Karteikarten**: Sie klappen um, wenn man sie antippt. Bewerten geht mit „Gewusst!“ oder „Nochmal“, auch ohne vorher umzudrehen. Alternativ gibt es den Modus „Eintippen“, der Groß- und Kleinschreibung und Artikel ignoriert und bei kleinen Tippfehlern „Fast richtig“ meldet.
- **Richtung**: EN→DE, DE→EN oder gemischt.
- **Leitner-System**: Schwierige Karten kommen öfter dran.
- **Notizen** schreibt man direkt auf die Rückseite der Karte, über den Stift.
- **Belohnungen**: Punkte, Serien-Bonus und Tages-Serie. Alle 100 Punkte gibt es ein Ei, aus dem eines von 20 Tierbabys schlüpft. Die gesammelten Tiere stehen im Zoo, eines davon begleitet einen beim Lernen.
- **Teilen**: Eine Lektion wird als Datei verschickt, z. B. per WhatsApp, und lässt sich mit „Lektion öffnen“ laden.
- **Installierbar** (PWA) und offline nutzbar.

Alle Daten bleiben auf dem Handy (`localStorage`).

## Aufbau

```
index.html, style.css     Oberfläche
js/app.js                 Bildschirme und Abläufe
js/daten.js               Speichern, Lektionen, Export/Import
js/ocr.js                 Foto → Vokabelpaare
js/pruefen.js             Eingetippte Antworten vergleichen
js/effekte.js             Töne, Vibration, Konfetti
js/tiere.js               Tierbabys (Bilder in ../../shared/tiere)
sw.js                     Offline-Speicher; bei Änderungen VERSION erhöhen
vendor/tesseract/         Texterkennung tesseract.js 6 (Apache-2.0) mit Englisch- und Deutsch-Daten
fonts/                    Fredoka & Nunito (SIL OFL)
```
