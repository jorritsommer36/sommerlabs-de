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

**Für Österreich liegt kein Datensatz vor.** Das Land ist in der App
vollständig angelegt — Länderchip, Schildoptik, Auflösung, Karte — und meldet
offen „Datenquelle ausstehend“. Geraten wird nichts.

Warum: Die österreichischen Bezirkskennzeichen sind nach **§ 48 Abs. 3 KFG
1967** behördlich zugewiesen und nicht als Anlage im Rechtsbestand abgedruckt.
Eine Prüfung des österreichischen Rechtsinformationssystems (RIS) bestätigt,
dass weder KFG noch KDV 1967 ein Verzeichnis der Kürzel enthalten; § 25d KDV
regelt nur Ausgestaltung und Abmessungen der Kennzeichentafeln. Die
Verzeichnisse des BMI und von `data.gv.at` waren nicht erreichbar, und in den
Paketregistries existiert kein entsprechender Datensatz.

### Wie Österreich gefüllt wird

Die Pipeline braucht eine Datei `data/raw/at-codes.json` in dieser Form:

```json
[
  {
    "code": "W",
    "authority": "Wien",
    "region": "Wien",
    "population": 1982000,
    "source": "…",
    "sourceDate": "2026-01-01"
  }
]
```

Danach genügt ein Lauf von `pnpm data:build`; Codeänderungen sind nicht nötig.
Als Primärquellen kommen infrage: das Verzeichnis des Bundesministeriums für
Inneres, `data.gv.at` (Statistik Austria, CC BY 4.0) für Bezirke und
Bevölkerung sowie die Sonderkennzeichen für Bundesdienst, Exekutive,
Bundesheer und Diplomatie — jeweils mit belegter Fundstelle, bevor sie
übernommen werden.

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
