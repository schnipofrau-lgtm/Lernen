# Lernen

Eine Sammlung kleiner Lern-Apps. Sie laufen direkt im Browser, ohne Installation und ohne Build-Schritt.

## Apps

| App | Beschreibung |
| --- | --- |
| [Karteikarten](apps/karteikarten/) | Eigene Karten anlegen und mit dem Leitner-System lernen |
| [Vokabeln](apps/vokabeln/) | Vokabeln von Buchseiten fotografieren, als Karteikarten lernen, Punkte und Tierbabys sammeln. Lässt sich auf dem Handy installieren. |

## Starten

`index.html` im Browser öffnen. Besser ist ein kleiner lokaler Server:

```bash
python3 -m http.server 8000
```

Dann <http://localhost:8000> aufrufen.

## Aufbau

```
index.html          Startseite mit allen Apps
shared/style.css    Gemeinsames Aussehen (Farben, Buttons, Karten)
shared/tiere/       20 gemalte Tierbabys als Belohnungen für alle Apps
apps/<name>/        Jede App in ihrem eigenen Ordner
  index.html
  style.css
  app.js
```

## Neue App hinzufügen

1. Ordner `apps/<name>/` anlegen, mit `index.html`, `style.css` und `app.js`.
2. In der `index.html` der App `../../shared/style.css` einbinden.
3. Auf der Startseite (`index.html`) eine neue Karte mit Link eintragen.
4. Die App in die Tabelle oben aufnehmen.

Daten werden im Browser gespeichert (`localStorage`). Jede App verwendet einen eigenen Schlüssel der Form `lernen.<name>`.
