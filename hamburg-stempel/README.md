# Hamburger Stempelbuch

Ein persönliches Sammelbuch für Restaurantbesuche in Hamburg: jedes Lokal bekommt
einen runden Gummistempel, der mit jedem Besuch aufwendiger wird (Doppelring →
Zackenrand → Legende). Dazu alle 104 Stadtteile in 7 Bezirken als Sammelkarte,
31 Abzeichen und ein Stufensystem von *Quiddje* bis *Ehrenbürger*.

## Gehört nicht zur Blubb-Landingpage

Dieses Verzeichnis hat mit `sommerlabs.de` inhaltlich nichts zu tun und wird von
der Startseite nicht verlinkt. Es liegt hier nur als Quelle. Achtung: das
Repository wird laut Wurzel-README aus dem `web/`-Verzeichnis des privaten
`blubb`-Repos generiert — ein Publish-Lauf kann dieses Verzeichnis überschreiben
oder löschen.

## Dateien

| Datei | Zweck |
|---|---|
| `stempelbuch.html` | Quelle. Titel, Styles, Markup und Skript — ohne `doctype`/`html`/`head`/`body`, weil das die Artifact-Umgebung beisteuert. |
| `build.sh` | Wickelt die Quelle in ein vollständiges HTML-Dokument (`index.html`), das sich per Doppelklick im Browser öffnen lässt. |

```sh
./build.sh            # schreibt index.html
./build.sh /tmp/x.html
```

`index.html` wird bewusst **nicht** eingecheckt: über GitHub Pages wäre der
persönliche Besuchslog sonst unter `sommerlabs.de/hamburg-stempel/` öffentlich.

## Speicherung

Die Seite fragt zur Laufzeit `claude.use('db')` ab:

* **als Artifact** — Daten liegen in der Artifact-Datenbank (`lokale/<id>`, plus
  `meta/state` für die Abzeichen-Daten) und sind auf jedem Gerät gleich;
* **als lokale Datei oder auf einem eigenen Server** — Rückfall auf
  `localStorage`, also gerätegebunden.

Ein Umzug von `localStorage` in die Datenbank passiert beim ersten Start als
Artifact automatisch. Export/Import als JSON liegt im Reiter *Daten*.

## Datenmodell

```jsonc
{
  "id": "r…",             // aus dem Namen abgeleitet, damit derselbe Laden nie doppelt entsteht
  "name": "Eckkantine",
  "stadtteil": "Ottensen",  // einer der 104; alles andere zählt als „Auswärts“
  "kueche": "Deutsch",
  "angelegt": "2025-07-29",
  "besuche": [
    { "datum": "2026-08-10", "zeit": "13:30", "bewertung": 4, "preis": 2, "notiz": "" }
  ]
}
```

Ein Dokument pro Lokal, nicht pro Besuch — die Artifact-Datenbank fasst 5.000
Dokumente, und so bleibt der Verbrauch bei der Zahl der Läden.
