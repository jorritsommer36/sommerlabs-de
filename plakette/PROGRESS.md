# Abnahmenotizen

Je Meilenstein: was steht, was geprüft wurde, was offen bleibt.

---

## M0 — Gerüst

**Steht.** Next.js 15 mit App Router und React 19, TypeScript strict inklusive
`noUncheckedIndexedAccess`. Tailwind v4 mit den Design-Tokens aus Abschnitt 14:
Schildweiß, Prägeschwarz, EU-Blau, Aluminium, Prüfplaketten-Palette. Helles und
dunkles Schema sind vollständig getrennt definiert, nicht invertiert.

Rahmen mit Tab-Bar (Start, Sammlung, Karte, Profil), daumenzentriertem
Erfassungs-Button und Statuszeile. PWA-Manifest, Icons aus einer echten
SVG-Vorlage gerastert, Service Worker mit Precache und Offline-Seite.

**iOS-Checkliste abgearbeitet:** `viewport-fit=cover` und `env(safe-area-inset-*)`
für Tab-Bar und Sheets, `100dvh` statt `100vh`, `-webkit-tap-highlight-color`
transparent, `touch-action: manipulation`, `overscroll-behavior-y: contain`,
alle Eingabefelder mindestens 16 px, `apple-mobile-web-app-capable`,
`apple-touch-icon` in 180 px, `theme-color` je Farbschema.

**Geprüft:** `pnpm build` grün. E2E prüft, dass die Seite nicht seitwärts
scrollt und die Suchfeld-Schriftgröße mindestens 16 px beträgt.

---

## M1 — Referenzdaten

**Steht.** Zweistufige, reproduzierbare Pipeline:

- `scripts/fetch-raw.ts` holt exakt gepinnte Paketversionen und schreibt
  Version, Veröffentlichungszeitpunkt und Lizenzangabe nach
  `data/raw/_provenance.json`.
- `scripts/build-reference-data.ts` löst auf, verknüpft, rechnet die Punktwerte
  zur Build-Zeit, validiert nach Abschnitt 6.2 und druckt den Seed-Report.

**Ergebnis:**

| Land | Zeichen | Regionen | Sonderkennzeichen |
|---|---|---|---|
| DE | 697 | 16 | 34 in 4 Kategorien |
| AT | 0 | 0 | 0 — Quelle ausstehend |
| IT | 107 | 20 | 0 |

Die deutsche Auflösung läuft zweistufig: 688 Zeichen über die amtliche
Kreistabelle, 8 weitere über das Gemeindeverzeichnis (Städte unterhalb der
Kreisebene wie Wetzlar oder Greifswald), eines über eine deterministische Regel
für abgekürzte Klammerzusätze („Oldenburg (Oldb)“ → „Oldenburg (Oldenburg)“).
Kein Zeichen blieb unaufgelöst.

Die Sonderkennzeichen stammen aus der Primärquelle: Anlage 2 FZV und die
§§ 9 Abs. 2, 10, 11, 41, 42, 45 FZV, jeweils mit Fundstelle im Datensatz.

**Bundlegrößen (gzip):** DE 26,9 kB, IT 3,9 kB, Geometrien 8,9 bis 24,8 kB —
deutlich unter dem Budget von 120 kB je Land.

**Offen, im Report und in der App ausgewiesen:** Fahrzeugbestand, `status` der
Bezirkszeichen, Herkunft der Kürzel, Kreisgeometrien. Für Österreich fehlt eine
belegte Quelle vollständig. Ein Lizenzwiderspruch in der deutschen Quelle ist
als Blocker vor Livegang markiert.

**Doku:** `DATA_SOURCES.md`, `ARCHITECTURE.md`, `CLAUDE.md`, `PLAN.md`.

---

## M2 — Kern-Loop

**Steht.** Erfassungs-Sheet mit Fokus im Feld, Auflösung nach jedem Zeichen,
Ergebniskarte mit genau einem primären Button, Siegel-Stempel als
Signature-Moment, fortlaufender Modus und Rückgängig über zehn Sekunden.

Die vier Zustände aus F-02 sind unterscheidbar, ohne den Text zu lesen: rote
Kante bei unbekannt, grüne bei eindeutig, Stempelbewegung bei neuem Fund,
Häkchen bei bekanntem.

Sammlung mit Regionsfortschritt, Filtern, Sortierung, gefensterter Liste und
Volltextsuche mit Tippfehlertoleranz. Papierkorb mit 30 Tagen. Export als JSON
und CSV, Import mit meldender Zusammenführung.

**Zwei Korrekturen aus dem Test heraus:**

1. Kennzeichenarten wie „H“ (Oldtimer) nahmen an der Auflösung teil und
   verdrängten die Region Hannover. Sie sind jetzt aus der Auflösung
   ausgenommen und werden nur in ihrer eigenen Kategorie gesammelt.
   Behördenkennzeichen bleiben in der Auflösung, stehen aber in einem eigenen
   Feld, damit `HH` weiterhin eindeutig den Zulassungsbezirk Hamburg trifft.
2. Die Tippfehlertoleranz war reine Levenshtein-Distanz und fand „Hambrug“
   nicht — bei reiner Levenshtein-Distanz ist eine Vertauschung zwei
   Änderungen. Jetzt Damerau-Levenshtein: Vertauschung benachbarter Zeichen
   zählt als eine Änderung.

**Geprüft:** E2E-Szenario 1 — fünf Zeichen erfassen, offline gehen, drei
weitere erfassen, online, Neustart, alle acht vorhanden.

**Ein P1 aus genau diesem Szenario:** Die Snackbar hält sich zehn Sekunden,
damit „Rückgängig“ erreichbar bleibt — und lag dabei über dem
Erfassungs-Button. Sie fing dessen Tap ab, also war zehn Sekunden lang kein
weiterer Fund erfassbar. Auf einer Autobahnfahrt beendet das die Sammelserie;
es ist damit exakt der Fehler, den Abschnitt 19 als P1 benennt. Die Snackbar
steht jetzt oberhalb des Buttons, und ein E2E-Fall vergleicht die Kanten
beider Elemente und tippt danach sofort erneut.

Gefunden hat ihn nicht das Lesen des Codes, sondern das mehrfache Erfassen
hintereinander — die Reihenfolge, in der die App tatsächlich benutzt wird.

---

## M3 — Fortschritt, Serien, Abzeichen

**Steht.** Fortschrittsringe je Land, Serien mit automatisch eingelöstem Joker
(höchstens einer je Sieben-Tage-Fenster), alle 30 Abzeichen aus Anhang B,
Statistik mit Wochenbalken, Regionsverteilung, seltenstem Fund und Fundrate je
Fahrt, Reise-Modus mit Zusammenfassung.

Ein Streak-Tag zählt nur bei einem *neuen* Zeichen — sonst ließe sich die Serie
durch Wiederholungen beliebig verlängern.

**Zur Erreichbarkeit der Abzeichen:** Drei Abzeichen hängen an Zeichenstatus,
die die derzeitige Datenquelle nicht liefert. Statt sie stumm unerreichbar zu
lassen, weisen sie offen „Datenquelle ausstehend“ aus. „Auslaufmodell“ bleibt
erreichbar, weil Anlage 2 FZV `BG` ausdrücklich als nicht mehr zugeteilt führt.
Ein Test hält fest, dass kein Abzeichen still unerreichbar ist.

**Geprüft:** 15 Abzeichen-Tests, 13 Serien-Tests einschließlich Sommerzeit- und
Jahreswechsel.

---

## M4 — Drei Länder

**Steht.** Länderchips über dem Eingabefeld mit dem zuletzt genutzten Land als
Vorauswahl, landesspezifisches EU-Feld im Schild, Mehrdeutigkeiten über
Ländergrenzen hinweg (`MI` trifft Minden-Lübbecke und Milano), eigene
Sammelkategorie für Sonderkennzeichen mit Rechtsgrundlage.

Das Onboarding erklärt die italienische Besonderheit: Die Provinz-Sigla ist
seit 1999 wieder erlaubt, aber nicht verpflichtend — ohne diesen Hinweis wirkt
die Sammlung dort kaputt.

Österreich ist vollständig angelegt und meldet offen den fehlenden Datensatz.

---

## M5 — Karte

**Steht.** Choroplethen-Karte je Land plus internationale Übersicht.
Fünfstufige Einfärbung nach Sammelquote, abgeschlossene Regionen in
Siegelgrün, Tap auf eine Fläche öffnet die Region, Tastaturbedienung und
`aria-label` je Fläche.

**Abweichung vom Briefing, bewusst:** Die Karte arbeitet auf Bundesland- und
Regionsebene statt auf Kreisebene, weil die BKG-Geometrien nicht beschaffbar
waren. Dafür liegen die Flächen als eigenständige Bundles im Programmpaket —
die Karte erscheint damit ohne Netz sofort, statt in einen Fallback zu
degradieren. Das im Briefing geforderte Offline-Verhalten ist der Normalfall,
nicht der Notfall.

**Geprüft:** E2E lädt die Karte, geht offline, lädt neu — die Flächen sind da.

**Zwei Fehler, die erst der Offline-Test sichtbar gemacht hat:**

1. *Navigation Preload verdrängte den Cache.* Ohne Netz schlug die vorgezogene
   Anfrage fehl, und ihr Fehler gewann gegen die zwischengespeicherte Seite —
   ein Neuladen endete mit einem Netzwerkfehler statt mit der zuletzt
   gesehenen Ansicht. Navigation Preload ist jetzt aus, und Seitenaufrufe
   laufen ausdrücklich über Network First mit fünf Sekunden Zeitlimit. Die
   Ersatzseite greift nur noch für nie besuchte Seiten.

2. *Das Onboarding erschien Rückkehrern erneut.* Vor der Hydration liefert der
   Einstellungs-Store die Standardwerte; ein Effekt, der den Dialog nur
   öffnete und nie schloss, riss ihn damit auch für Nutzer auf, die das
   Onboarding längst abgeschlossen hatten. Weil ein modaler Dialog die übrige
   Oberfläche für Hilfstechnik ausblendet, war danach kein Bedienelement mehr
   erreichbar. Der Dialog leitet seinen Zustand jetzt aus der Einstellung ab
   und öffnet erst nach dem Einhängen. Ein eigener E2E-Fall hält das fest.

   Das war kein Testartefakt: Es hätte jeden Nutzer mit langsamer Hydration
   getroffen — auf dem Gerät, für das die App gebaut ist, also regelmäßig.

---

## M6 — Konto, Sync, Rangliste, Recht

**Steht.** Drizzle-Schema und Migration für Neon, `/api/sync` mit idempotenten
Operationen und feldweiser Konfliktauflösung, Passkey-Registrierung mit
einmaligem Wiederherstellungscode, Rangliste per Opt-in mit sofortiger Löschung
beim Widerruf, Freunde über achtstelligen Code mit Vergleichsansicht.

**Recht:** Impressum nach § 5 DDG (nicht § 5 TMG), Datenschutzerklärung nach
Art. 13 DSGVO mit sauber getrennten Rechtsgrundlagen — Art. 6 Abs. 1 lit. b für
Sammlung und Sync, lit. a für Rangliste und Standort. Export und vollständige
Löschung sind vom Profil aus je zwei Taps entfernt.

**Datenminimierung ist im Schema verankert:** Es gibt kein Feld für die
Erkennungsnummer — weder in Dexie noch in Postgres. Fotobelege liegen in einer
Tabelle, die der Sync nicht anfasst. Standort wird auf zwei Nachkommastellen
gerundet.

**Ohne `DATABASE_URL`** antworten die Endpunkte mit 503 und klarer Meldung; der
Client merkt sich das und klopft eine halbe Stunde nicht erneut an. Die App
bleibt vollständig nutzbar.

**Nicht geprüft:** E2E-Szenario 2 (zweites Gerät, identische Sammlung) verlangt
eine laufende Datenbank und eine WebAuthn-fähige Umgebung. Die Konfliktregeln
sind stattdessen als reine Funktion vollständig unit-getestet, einschließlich
Kommutativität und Idempotenz.

---

---

## Nachtrag — geschlossene Beta und Prozentübersicht

**Betriebsform geklärt.** PLAKETTE geht nicht öffentlich, sondern als
geschlossene Beta für vier Personen. Umgesetzt in `middleware.ts`: Wer den
privaten Link mit `?zugang=<code>` öffnet, tauscht ihn gegen ein Cookie, und
der Code verschwindet sofort aus der Adresse. Alle anderen landen auf einer
Seite, die das erklärt — ohne Eingabefeld, denn es gibt nichts zu erraten.

Offen bleiben nur Pfade, ohne die Installation und Offline-Betrieb nicht
funktionieren: `/sw.js`, `/manifest.webmanifest`, `/data/*`, `/icons/*` und die
Next.js-Assets. Keiner davon trägt Nutzerdaten. Ohne gesetzten
`BETA_ACCESS_CODE` ist die Schranke aus, damit die lokale Entwicklung nicht
daran hängt.

Die Entscheidungslogik steht als reine Funktion in `lib/beta/gate.ts` und ist
mit 13 Fällen geprüft — unter anderem, dass `/datenschutz` nicht als
Präfix von `/daten…` durchrutscht und dass API-Aufrufe eine maschinenlesbare
Absage bekommen statt einer Weiterleitung auf HTML.

**Prozente sind jetzt die Leitzahl.** Start, Sammlung, Region, Karte und Profil
führen den Prozentwert groß, die absoluten Zahlen klein darunter. Die
Sammlung zeigt zusätzlich jedes Bundesland einzeln mit eigenem Wert und
Balken.

Zwei Rundungsregeln, die den Unterschied machen und in
`tests/unit/percent.test.ts` festgehalten sind:

- Nie 100 %, solange etwas fehlt. 696 von 697 wären gerundet 100 % — die
  Sammlung fühlte sich fertig an, obwohl ein Zeichen offen ist.
- Nie 0 %, solange etwas da ist. Der erste Fund von 697 wäre gerundet 0 % und
  wirkte damit wirkungslos.

**Bedienung entschlackt.**

- Das Erfassungs-Sheet meldete jeden Fund doppelt: einmal als Karte im Sheet,
  einmal als Snackbar — die dabei über der Tastatur lag. Jetzt trägt die Karte
  im Sheet die Bestätigung samt „Rückgängig“; beim Schließen übernimmt die
  Snackbar, damit die Rücknahme nicht mit dem Sheet verschwindet.
- Behördenkennzeichen mit denselben Buchstaben („HH“ ist auch der Hamburger
  Senat) standen immer offen in der Trefferliste. Sie sind jetzt eingeklappt:
  Wer sie braucht, findet sie; wer nicht, sieht sie nicht.
- Das Sortier-Auswahlmenü in der Regionsliste ist drei Chips gewichen — kein
  Menü, das sich erst öffnen muss. Die Filter tragen ihre Anzahl direkt im
  Knopf.
- Rechtsseiten und Zugangsseite laden die Referenzdaten nicht mehr mit. Wer
  ausgesperrt ist, lädt keine 334 kB Kennzeichendaten.

**Impressum als Platzhalter**, sichtbar unfertig gekennzeichnet statt mit
`[BITTE EINTRAGEN]` im Fließtext. Die Lizenzfrage der deutschen Quelle ist
vom Blocker zum Punkt für den öffentlichen Start geworden — die Entscheidung
liegt beim Betreiber und ist in `DATA_SOURCES.md` als solche festgehalten.

---

---

## Nachtrag — Österreich

**Aufgenommen, aber ungeprüft.** Vor der Aufnahme habe ich erneut gesucht:
npm mit einem Dutzend Suchbegriffen, jsr, PyPI, das österreichische
Rechtsinformationssystem. Ergebnis: Der einzige erreichbare österreichische
Datensatz ist eine Postleitzahlenliste ohne Kennzeichen. Die Kennzeichen sind
nach § 48 Abs. 3 KFG 1967 behördlich zugewiesen und stehen in keiner Anlage
des Rechtsbestands; BMI und data.gv.at sind durch die Netzrichtlinie gesperrt.

Der Betreiber hat die Aufnahme daraufhin ausdrücklich gewünscht. Die 94
politischen Bezirke — 79 Bezirke, 14 Statutarstädte und Wien — stammen deshalb
aus Modellwissen.

**Die Unsicherheit wird durchgereicht, nicht versteckt:**

- Das Bundle trägt `unverified: true`, jeder Eintrag nennt im Feld `source`
  seine Herkunft.
- Die App weist es an jeder Stelle aus, an der österreichische Zeichen
  erscheinen: Startbildschirm, Sammlung, Regionsliste, Detailansicht und
  Datenquellen-Seite.
- `data/raw/at-pruefliste.md` listet alle 94 Einträge nach Bundesland als
  Checkliste zum Abgleich gegen das BMI-Verzeichnis. Erzeugt mit
  `pnpm tsx scripts/at-checklist.ts`.
- Ein Test hält fest, dass Österreich als ungeprüft markiert bleibt, solange
  die Quelle nicht gewechselt hat — und dass Deutschland und Italien es nicht
  sind.

**Eine Strukturprüfung stützt die Zahlen:** 15 Statutarstädte (einschließlich
Wien) plus 79 Bezirke ergeben 94 — genau die amtliche Zahl der politischen
Bezirke Österreichs. Über die Zuordnung einzelner Kürzel sagt das nichts, über
die Vollständigkeit der Struktur schon.

**Punktwerte einheitlich.** Ohne Bestands- oder Einwohnerzahlen gibt es kein
Raritätsgefälle; alle österreichischen Zeichen tragen fünf Punkte, und
`pointsBasis` steht offen auf `uniform`.

**Nicht enthalten:** aufgelöste Bezirke wie Wien-Umgebung oder die 2012/2013
zusammengelegten steirischen. Ihre Kennzeichen begegnen weiterhin im
Straßenverkehr und wären als `historic` die wertvollsten Funde — aber je
weiter zurück, desto unsicherer das Modellwissen. Dort ist die Grenze gezogen.

Nebenbei erfüllt sich damit ein Beispiel aus dem Briefing: `K` löst jetzt
mehrdeutig zu Köln und Klagenfurt auf, in korrekter Landesoptik. Ein Test hält
es fest.

---

## Prüfstand

| | |
|---|---|
| `pnpm build` | grün |
| `pnpm typecheck` | grün |
| `pnpm test` | 186 Tests, grün |
| `pnpm test:e2e` | 92 Läufe über vier iPhone-Profile, grün |
| `pnpm data:build` | Validierung bestanden |
| Initiales JS, größte Route | 177 kB gzip — Budget 180 kB |
| Referenzbundle je Land | 3,9 bis 26,9 kB gzip — Budget 120 kB |
| Auflösungszeit | unter 16 ms, per Test abgesichert |
| `pnpm data:build` zweimal | byte-identische Bundles — die CI prüft das |

**Lighthouse-Mobile:** in dieser Umgebung nicht ausführbar — es steht kein
Chrome mit Lighthouse-Runner zur Verfügung. Die Budgets aus Abschnitt 16 sind
stattdessen einzeln geprüft (Bundlegrößen aus dem Build-Report,
Auflösungszeit per Test, Listenfensterung ab 40 Einträgen). Der Bericht ist beim
ersten Prod-Deploy nachzuholen und hier abzulegen.

**Autobahntest:** steht aus — er verlangt zwanzig Minuten Beifahrersitz. Die
dabei zu prüfende Eigenschaft, dass das Sheet nicht zu früh schließt, ist im
fortlaufenden Modus umgesetzt: Nach einer Erfassung leert sich das Feld, der
Fokus bleibt, und das Sheet schließt nur auf ausdrückliche Geste.
