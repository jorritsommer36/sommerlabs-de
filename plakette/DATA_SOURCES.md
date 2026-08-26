# Datenquellen

Jeder Referenzdatensatz in PLAKETTE trägt `source` und `sourceDate`. Diese Datei
sagt, woher er stammt, unter welcher Lizenz er steht und wie er aktualisiert
wird. Wo eine belegte Quelle fehlt, steht das offen unter „Offene Punkte“ — in
der App sichtbar unter **Profil → Datenquellen**.

**Grundsatz:** Es wird nichts geraten. Lieber ein leeres Feld als ein falsch
zugeordneter Kreis.

---

## Beschaffungsweg und seine Grenzen

Die Umsetzung entstand in einer Umgebung, deren ausgehender Netzzugang per
Richtlinie auf Paketregistries beschränkt ist. `kba.de`, `data.gv.at`,
`bkg.bund.de`, `istat.it` und `aci.it` sind dort nicht erreichbar.

Statt zu raten, baut die Pipeline auf veröffentlichten, lizenzierten
Datensätzen auf, die ihrerseits aus amtlichen Quellen stammen.
`scripts/fetch-raw.ts` lädt exakt gepinnte Paketversionen und schreibt deren
Veröffentlichungszeitpunkt als `sourceDate` fest — der Datenstand ist damit
nachvollziehbar, auch wenn er hinter dem amtlichen zurückbleibt.

Die Rechtsgrundlagen stammen dagegen unmittelbar aus der Primärquelle: Die
Sonderkennzeichen wurden aus dem Volltext der Fahrzeug-Zulassungsverordnung
transkribiert (siehe unten).

---

## Deutschland

### Unterscheidungszeichen und Zulassungsbezirke

| | |
|---|---|
| **Datensatz** | 697 Unterscheidungszeichen mit dem zugehörigen Verwaltungsbezirk |
| **Herausgeber** | Senatsverwaltung für Wirtschaft, Technologie und Forschung Berlin (Open Data Berlin) |
| **Bezogen über** | npm `german-license-plate-prefixes@2.18.0` |
| **Stand** | 2021-04-10 (Veröffentlichung der Paketversion) |
| **Lizenz** | Angabe widersprüchlich — siehe Hinweis |

> **Hinweis für den öffentlichen Start.** Die Lizenzangabe des Pakets ist in
> sich widersprüchlich: `package.json` und README nennen **CC BY 3.0**, die
> beigelegte Lizenzdatei enthält den Text von **CC BY-NC 3.0**
> (NonCommercial).
>
> Für die derzeitige geschlossene Beta ist das nach Einschätzung des Betreibers
> unkritisch: Die App ist nicht öffentlich zugänglich, es findet keine
> Verbreitung und keine öffentliche Wiedergabe statt, und die zugrunde
> liegenden Angaben — welcher Zulassungsbezirk welches Unterscheidungszeichen
> führt — sind amtliche Information. Die Entscheidung liegt beim Betreiber und
> ist hier nur festgehalten.
>
> Vor einer öffentlichen Veröffentlichung ist zu klären, welche Lizenz gilt —
> oder, sauberer, auf die KBA-Primärquelle zu wechseln. Der Weg dahin steht
> unten unter „Wechsel auf die Primärquellen“ und ist ein Eingriff an einer
> Stelle.

### Bundesland, Einwohnerzahl, Fläche

| | |
|---|---|
| **Datensatz** | 401 kreisfreie Städte und Landkreise mit AGS, NUTS3, Fläche und Bevölkerung |
| **Herausgeber** | Statistisches Bundesamt (Destatis) |
| **Bezogen über** | npm `landkreise-deutschland@3.0.0` |
| **Stand** | 2020-04-07, Gebietsstand 31.12.2018 |
| **Lizenz** | CC BY 4.0 |

### Auflösung unterhalb der Kreisebene

| | |
|---|---|
| **Datensatz** | Amtliches Gemeindeverzeichnis (GV100), Länder-, Kreis- und Gemeindeebene |
| **Herausgeber** | Statistisches Bundesamt (Destatis) |
| **Bezogen über** | npm `gemeindeverzeichnis@0.1.0` |
| **Stand** | 2017-11-03 |
| **Lizenz** | MIT (Paket), Daten aus govdata.de |

Acht Unterscheidungszeichen bezeichnen Städte unterhalb der Kreisebene
(BÜS, HGW, HST, HWI, IGB, NB, VK, WZ). Für sie liefert die Kreistabelle keinen
Treffer; das Gemeindeverzeichnis ordnet sie amtlich einem Bundesland zu. Sie
tragen deshalb kein `population` und kein `areaKm2`.

### Sonderkennzeichen und Kennzeichenarten

| | |
|---|---|
| **Datensatz** | 34 Zeichen in vier Kategorien: Bundesbehörden, Landesbehörden, Diplomatisches Corps, Kennzeichenarten |
| **Quelle** | Fahrzeug-Zulassungsverordnung (FZV), BGBl. 2023 I Nr. 199 |
| **Fundstellen** | Anlage 2 Nr. 1 bis 4 FZV (Fundstelle: BGBl. 2023 I Nr. 199, S. 68–69); §§ 9 Abs. 2, 10, 11, 41, 42, 45 FZV |
| **URL** | https://www.gesetze-im-internet.de/fzv_2023/ |
| **Stand** | 2023-07-20 |
| **Lizenz** | Amtliches Werk, § 5 UrhG |

Aus dem Volltext der Verordnung transkribiert, nicht aus zweiter Hand
übernommen. Jede Kategorie trägt ihre Fundstelle im Datensatz und in der App.
Bemerkenswert: Anlage 2 FZV kennzeichnet `BG` ausdrücklich als „noch gültig,
wird nicht mehr zugeteilt“ — das ist der einzige belegte `expiring`-Eintrag im
gesamten deutschen Datenbestand.

### Rechtslage der Unterscheidungszeichen

Nach **§ 9 Abs. 3 FZV** werden die Unterscheidungszeichen der
Verwaltungsbezirke auf Antrag der Länder vom Bundesministerium für Verkehr
festgelegt oder aufgehoben und im Bundesanzeiger veröffentlicht. Seit der
Kennzeichenliberalisierung enthält die FZV **keine abschließende Anlagenliste**
der Bezirkszeichen mehr — die verbreitete Zitierung „Anlage 1 FZV“ ist
überholt. § 9 Abs. 3 Satz 6 FZV regelt außerdem, dass ein Kennzeichen mit
aufgehobenem Unterscheidungszeichen bis zur Außerbetriebsetzung des Fahrzeugs
weitergeführt werden darf; deshalb begegnen aufgehobene Zeichen weiterhin im
Straßenverkehr.

### Offene Punkte Deutschland

| Feld | Warum offen | Was es bräuchte |
|---|---|---|
| `vehicleCount` | Kein maschinell abrufbarer Fahrzeugbestand | KBA-Statistik **FZ 1** (Bestand nach Zulassungsbezirken, Stichtag 1. Januar) |
| `status` (Bezirkszeichen) | Quelle unterscheidet nicht zwischen aktiv, auslaufend und wiedereingeführt; alle tragen `active` | KBA-Faltblatt „Kfz-Kennzeichen und auslaufende Kennzeichen in Deutschland“ |
| `derivation` | Keine belegte maschinenlesbare Quelle für die Herkunft der Kürzel | KBA-Übersicht A–Z |
| `centroid`, Kreisgeometrien | Nicht abrufbar | **BKG VG250**, Lizenz `dl-de/by-2-0`, mit `mapshaper` auf < 400 kB gzip vereinfachen |
| `sharedWith` | Die Quelle bildet Zeichen → Bezirk ab, also je Zeichen genau einen; mehrere Bezirke mit demselben Zeichen sind darin nicht darstellbar | KBA-Liste |

Konkretes Beispiel für die Folgen: `Q` (Quedlinburg) fehlt, weil die Quelle
keine auslaufenden Zeichen führt. Ein Test hält das ausdrücklich fest, damit der
Wechsel auf die KBA-Liste auffällt.

---

## Österreich

> ### ⚠ Nicht amtlich geprüft
>
> **Die 94 aktuellen österreichischen Einträge stammen aus dem Modellwissen von
> Claude, nicht aus einer belegten Quelle.** Einzelne Zuordnungen können falsch
> sein. Die 8 aufgelassenen Bezirke sind über Websuche bestätigt, aber ebenso
> wenig amtlich.
>
> Der Betreiber hat die Aufnahme ausdrücklich gewünscht, nachdem sich gezeigt
> hatte, dass keine Quelle erreichbar ist, und die Unsicherheit akzeptiert.
> Das ist seine Entscheidung und hier als solche festgehalten.
>
> Die Unsicherheit wird nicht versteckt: Das Bundle trägt `unverified: true`,
> jeder Eintrag nennt im Feld `source` seine Herkunft, und die App weist es an
> jeder Stelle aus, an der österreichische Zeichen erscheinen — auf dem Start-
> bildschirm, in der Sammlung, in der Regionsliste und in der Detailansicht.

| | |
|---|---|
| **Datensatz** | 94 aktuelle politische Bezirke (79 Bezirke, 14 Statutarstädte, Wien) und 8 aufgelassene |
| **Herkunft** | Modellwissen (Claude) — keine amtliche Quelle |
| **Stand** | 2026-08-26 |
| **Lizenz** | keine |
| **Punktgrundlage** | `uniform` — ohne Bestands- oder Einwohnerzahlen gibt es kein Raritätsgefälle, alle aktiven Zeichen tragen 5 Punkte, aufgelassene 10 |

### Warum keine Quelle erreichbar war

Die österreichischen Bezirkskennzeichen sind nach **§ 48 Abs. 3 KFG 1967**
behördlich zugewiesen und nicht als Anlage im Rechtsbestand abgedruckt. Eine
Prüfung des österreichischen Rechtsinformationssystems (RIS) bestätigt, dass
weder KFG noch KDV 1967 ein Verzeichnis der Kürzel enthalten; § 25d KDV regelt
nur Ausgestaltung und Abmessungen der Kennzeichentafeln.

Gesucht wurde in allen erreichbaren Registries — npm (ein Dutzend Suchbegriffe),
jsr, PyPI — sowie im RIS. Der einzige österreichische Datensatz, der sich fand,
ist eine Postleitzahlenliste ohne Kennzeichen. Die Verzeichnisse des BMI und
`data.gv.at` sind durch die Netzrichtlinie der Bauumgebung gesperrt.

### Die acht aufgelassenen Bezirke

Sie tragen `status: "historic"` und damit 10 Punkte — ein Schild, das nicht mehr
ausgegeben wird, ist der seltenere Fund. Die Zuordnung wurde über Websuche
bestätigt, nicht über eine amtliche Quelle:

| Zeichen | Bezirk | Aufgegangen in | Seit |
|---|---|---|---|
| JU | Judenburg | Murtal (MT) | 2012 |
| KF | Knittelfeld | Murtal (MT) | 2012 |
| HB | Hartberg | Hartberg-Fürstenfeld (HF) | 2013 |
| FF | Fürstenfeld | Hartberg-Fürstenfeld (HF) | 2013 |
| FB | Feldbach | Südoststeiermark (SO) | 2013 |
| RA | Radkersburg | Südoststeiermark (SO) | 2013 |
| MZ | Mürzzuschlag | Bruck-Mürzzuschlag (BM) | 2013 |
| WU | Wien-Umgebung | Tulln, St. Pölten-Land, Mödling, Bruck an der Leitha, Gänserndorf | 2017 |

Bruck an der Mur behielt bei der Zusammenlegung sein `BM`; dafür gibt es
deshalb keinen eigenen historischen Eintrag. Ob aus früheren Reformen weitere
Zeichen im Verkehr sind, ist offen.

### Abgleich gegen die amtliche Liste

`data/raw/at-pruefliste.md` enthält alle 102 Einträge als Checkliste, nach
Bundesland gruppiert. Erzeugt wird sie mit:

```bash
pnpm tsx scripts/at-checklist.ts
```

Vorgehen: Liste gegen das BMI-Verzeichnis durchgehen, Abweichungen in
`data/raw/at-codes.json` korrigieren, `pnpm data:build` laufen lassen. Die
Validierung meldet Doppelungen und Musterverstöße von selbst.

Ist alles geprüft, in `scripts/build-reference-data.ts` in `buildAustria()`
`unverified` auf `false` setzen und `source` auf die amtliche Quelle ändern —
damit verschwindet der Warnhinweis aus der App.

### Offene Punkte Österreich

| Feld | Warum offen | Was es bräuchte |
|---|---|---|
| Zuordnung Zeichen → Bezirk | Aus Modellwissen, nicht geprüft | BMI-Verzeichnis, Abgleich über die Prüfliste |
| `status: historic` | Aufgelöste Bezirke wie Wien-Umgebung oder die 2012/2013 zusammengelegten steirischen Bezirke fehlen. Ihre Kennzeichen begegnen weiterhin im Straßenverkehr und wären die wertvollsten Funde | Belegte Quelle zu den aufgehobenen Bezirken |
| `vehicleCount`, `population` | Keine Zahlen je Bezirk | Statistik Austria über `data.gv.at` |
| `specialSets` | Bundesdienst, Exekutive, Bundesheer, Diplomatie — nur mit belegter Quelle | BMI bzw. §§ 48 f. KFG 1967 |

---

## Italien

| | |
|---|---|
| **Datensatz** | 107 Provinzen und Città metropolitane mit Sigla, Regione und Bevölkerung |
| **Herausgeber** | ISTAT, aufbereitet als npm `comuni-json@1.0.0` |
| **Stand** | 2020-04-02 |
| **Lizenz** | MIT (Paket), Daten aus dem ISTAT-Verzeichnis der Gemeinden |

Die Rohdaten liegen auf Gemeindeebene vor (rund 8000 Einträge) und werden von
`scripts/fetch-raw.ts` auf die Provinzebene aggregiert: Sigla, Provinzname,
Regione und die aufsummierte Bevölkerung.

### Rechtslage

Rechtsgrundlage der `sigle automobilistiche` ist die Liste in **Appendice XI,
Titolo III** des Regolamento di esecuzione des Codice della Strada
(**D.P.R. 495/1992**), Art. 1-bis. Historisch gab es 110 Kürzel; derzeit
bestehen 107 Provinzen bzw. Città metropolitane.

**Wichtig für die Erwartungshaltung:** Die Provinz-Sigla steht seit 1999 wieder
im rechten blauen Feld, ist aber **nicht verpflichtend**. Fahrzeuge ohne Sigla
sind völlig normal. Das Onboarding erklärt das ausdrücklich — ohne diesen
Hinweis wirkt die Sammlung kaputt.

### Offene Punkte Italien

| Feld | Warum offen | Was es bräuchte |
|---|---|---|
| `vehicleCount` | Nicht abrufbar | ACI, „parco veicolare“ je Provinz |
| `status: historic` | Die aufgelösten sardischen Provinzen (Sigle **CI**, **OG**, **OT**, **VS**) und weitere nicht mehr vergebene Kürzel fehlen in der aktuellen ISTAT-Liste | Appendice XI zum D.P.R. 495/1992 |
| `specialSets` | Keine belegte Quelle für CC, EI, VF, CRI und weitere | Codice della Strada und zugehörige Verordnungen |
| `centroid`, `areaKm2` | Keine belegte Geometriequelle auf Provinzebene | ISTAT-Grenzen |

Die historischen Sigle sind laut Briefing der reizvollste Teil der italienischen
Sammlung. Das Datenmodell trägt den Status bereits; eingetragen wird erst,
was belegt ist.

---

## Kartenflächen

| | |
|---|---|
| **Datensatz** | Bundesland-, Bundesland-AT- und Regione-Flächen als SVG-Pfade |
| **Bezogen über** | npm `@svg-maps/germany`, `@svg-maps/austria`, `@svg-maps/italy`, jeweils 2.0.0 |
| **Lizenz** | CC BY 4.0 |

Die Geometrien werden zur Build-Zeit in eigenständige Bundles
(`data/generated/geo-*.json`) übernommen und mit ausgeliefert. Dadurch
funktioniert die Karte ohne Netz und ohne Kartendienst — das im Briefing
geforderte Offline-Verhalten ist der Normalfall, nicht der Notfall.

Bezirksgenaue Geometrien (BKG VG250) fehlen; die Karte arbeitet deshalb auf
Bundesland- bzw. Regionsebene. Die Namensnennung steht im Impressum und auf der
Kartenseite.

---

## Schriften

| Schrift | Verwendung | Lizenz |
|---|---|---|
| Archivo (Variable) | Anzeige, Zahlen, Schildtypografie | OFL-1.1, npm `@fontsource-variable/archivo` |
| IBM Plex Sans | Fließtext und Oberfläche | OFL-1.1, npm `@fontsource/ibm-plex-sans` |
| IBM Plex Mono | Codes und Zahlenwerte in Listen | OFL-1.1, npm `@fontsource/ibm-plex-mono` |

Alle Schriften werden selbst ausgeliefert; es besteht keine Verbindung zu
Google Fonts (DSGVO).

**Zur FE-Schrift:** Für die amtliche fälschungserschwerende Schrift liegt keine
belegte freie Lizenz vor. Das Briefing lässt in diesem Fall ausdrücklich die
nächstliegende offene Grotesk mit angepasstem Tracking zu. Die Schildtypografie
nutzt deshalb Archivo mit erhöhter Laufweite und Prägeschatten. Eine Schrift
ohne belegte Lizenz wird nicht eingebunden.

---

## Urheber- und Datenbankrecht

Amtliche Werke sind nach **§ 5 UrhG** gemeinfrei. Das schützt jedoch nicht
automatisch vor dem **Datenbankherstellerrecht der §§ 87a ff. UrhG**, wenn
wesentliche Teile einer fremden Datenbank übernommen werden. PLAKETTE baut
deshalb ausschließlich auf amtlichen Primärquellen und offen lizenzierten
Aufbereitungen auf; aus kommerziellen Apps oder Websites wurde nichts
übernommen. Alle Namensnennungen stehen im Impressum und auf der Seite
„Datenquellen“.

---

## Wechsel auf die Primärquellen

Der Austausch ist bewusst ein Eingriff an einer Stelle. Für Deutschland:

1. KBA-Übersicht „Kraftfahrzeug-Kennzeichen für Deutschland von A bis Z“ bzw.
   das PDF-Faltblatt beziehen und als
   `data/raw/de-kba-codes.json` mit den Feldern
   `code`, `authority`, `status`, `derivation` ablegen.
2. KBA-Statistik FZ 1 als `data/raw/de-fz1.json` mit `code` → `vehicleCount`
   ablegen.
3. In `scripts/build-reference-data.ts` in `buildGermany()` die Quelle von
   `de-plate-prefixes.json` auf die neue Datei umstellen und `pointsBasis` auf
   `"vehicleCount"` setzen.
4. `pnpm data:build` ausführen. Die Validierung bricht bei jeder Verletzung ab.
5. `pnpm test` ausführen: Der Snapshot-Test schlägt fehl, sobald sich die
   Anzahl der Zeichen ändert. Die erwarteten Werte in
   `tests/unit/reference-data.test.ts` **bewusst** anpassen und den neuen
   `sourceDate` prüfen.

Für Geometrien: BKG VG250 (Kreise) beziehen, mit `mapshaper` auf unter 400 kB
gzip vereinfachen, als `data/raw/de-kreise.geojson` ablegen und in
`buildGeometry()` einbinden. Die Namensnennung „© GeoBasis-DE / BKG“ gehört
dann ins Impressum und auf die Karte.

---

## Reproduzierbarkeit

```bash
pnpm tsx scripts/fetch-raw.ts   # Rohdaten holen, Provenienz festschreiben
pnpm data:build                 # Bundles erzeugen, validieren, Report drucken
pnpm test                       # Snapshot über die Bundles
```

`data/raw/_provenance.json` hält Paketversion, Veröffentlichungszeitpunkt und
Lizenzangabe jeder Quelle fest. Der Seed-Report liegt nach jedem Lauf unter
`data/generated/_report.txt`.
