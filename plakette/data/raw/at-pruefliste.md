# Prüfliste — österreichische Kennzeichen

**Diese Zuordnungen sind nicht amtlich geprüft.** Sie stammen aus dem
Modellwissen von Claude, weil in der Bauumgebung keine amtliche Quelle
erreichbar war. Der Betreiber hat die Aufnahme gewünscht und die
Unsicherheit akzeptiert.

## So gleichst du ab

1. Amtliches Verzeichnis öffnen — Bundesministerium für Inneres, oder
   `data.gv.at` (Statistik Austria) für die Bezirksnamen.
2. Liste durchgehen, Haken setzen.
3. Abweichungen in `data/raw/at-codes.json` korrigieren.
4. `pnpm data:build` ausführen — die Validierung meldet Doppelungen und
   Musterverstöße von selbst.
5. Ist alles geprüft, in `scripts/build-reference-data.ts` in `buildAustria()`
   `unverified` auf `false` setzen und `source` auf die amtliche Quelle
   ändern. Damit verschwindet der Warnhinweis aus der App.

Stand des Datensatzes: 2026-08-26 · 102 Zeichen in 9 Bundesländern

## Burgenland (9)

- [ ] `E` — Eisenstadt _(Statutarstadt)_
- [ ] `EU` — Eisenstadt-Umgebung
- [ ] `GS` — Güssing
- [ ] `JE` — Jennersdorf
- [ ] `MA` — Mattersburg
- [ ] `ND` — Neusiedl am See
- [ ] `OP` — Oberpullendorf
- [ ] `OW` — Oberwart
- [ ] `RU` — Rust _(Statutarstadt)_

## Kärnten (10)

- [ ] `FE` — Feldkirchen
- [ ] `HE` — Hermagor
- [ ] `K` — Klagenfurt am Wörthersee _(Statutarstadt)_
- [ ] `KL` — Klagenfurt-Land
- [ ] `SP` — Spittal an der Drau
- [ ] `SV` — Sankt Veit an der Glan
- [ ] `VI` — Villach _(Statutarstadt)_
- [ ] `VK` — Völkermarkt
- [ ] `VL` — Villach-Land
- [ ] `WO` — Wolfsberg

## Niederösterreich (25)

- [ ] `AM` — Amstetten
- [ ] `BL` — Bruck an der Leitha
- [ ] `BN` — Baden
- [ ] `GD` — Gmünd
- [ ] `GF` — Gänserndorf
- [ ] `HL` — Hollabrunn
- [ ] `HO` — Horn
- [ ] `KO` — Korneuburg
- [ ] `KR` — Krems-Land
- [ ] `KS` — Krems an der Donau _(Statutarstadt)_
- [ ] `LF` — Lilienfeld
- [ ] `MD` — Mödling
- [ ] `ME` — Melk
- [ ] `MI` — Mistelbach
- [ ] `NK` — Neunkirchen
- [ ] `P` — St. Pölten _(Statutarstadt)_
- [ ] `PL` — St. Pölten-Land
- [ ] `SB` — Scheibbs
- [ ] `TU` — Tulln
- [ ] `WB` — Wiener Neustadt-Land
- [ ] `WN` — Wiener Neustadt _(Statutarstadt)_
- [ ] `WT` — Waidhofen an der Thaya
- [ ] `WU` — Wien-Umgebung
- [ ] `WY` — Waidhofen an der Ybbs _(Statutarstadt)_
- [ ] `ZT` — Zwettl

## Oberösterreich (18)

- [ ] `BR` — Braunau am Inn
- [ ] `EF` — Eferding
- [ ] `FR` — Freistadt
- [ ] `GM` — Gmunden
- [ ] `GR` — Grieskirchen
- [ ] `KI` — Kirchdorf an der Krems
- [ ] `L` — Linz _(Statutarstadt)_
- [ ] `LL` — Linz-Land
- [ ] `PE` — Perg
- [ ] `RI` — Ried im Innkreis
- [ ] `RO` — Rohrbach
- [ ] `SD` — Schärding
- [ ] `SE` — Steyr-Land
- [ ] `SR` — Steyr _(Statutarstadt)_
- [ ] `UU` — Urfahr-Umgebung
- [ ] `VB` — Vöcklabruck
- [ ] `WE` — Wels _(Statutarstadt)_
- [ ] `WL` — Wels-Land

## Salzburg (6)

- [ ] `HA` — Hallein
- [ ] `JO` — St. Johann im Pongau
- [ ] `S` — Salzburg _(Statutarstadt)_
- [ ] `SL` — Salzburg-Umgebung
- [ ] `TA` — Tamsweg
- [ ] `ZE` — Zell am See

## Steiermark (20)

- [ ] `BM` — Bruck-Mürzzuschlag
- [ ] `DL` — Deutschlandsberg
- [ ] `FB` — Feldbach
- [ ] `FF` — Fürstenfeld
- [ ] `G` — Graz _(Statutarstadt)_
- [ ] `GU` — Graz-Umgebung
- [ ] `HB` — Hartberg
- [ ] `HF` — Hartberg-Fürstenfeld
- [ ] `JU` — Judenburg
- [ ] `KF` — Knittelfeld
- [ ] `LB` — Leibnitz
- [ ] `LE` — Leoben
- [ ] `LI` — Liezen
- [ ] `MT` — Murtal
- [ ] `MU` — Murau
- [ ] `MZ` — Mürzzuschlag
- [ ] `RA` — Radkersburg
- [ ] `SO` — Südoststeiermark
- [ ] `VO` — Voitsberg
- [ ] `WZ` — Weiz

## Tirol (9)

- [ ] `I` — Innsbruck _(Statutarstadt)_
- [ ] `IL` — Innsbruck-Land
- [ ] `IM` — Imst
- [ ] `KB` — Kitzbühel
- [ ] `KU` — Kufstein
- [ ] `LA` — Landeck
- [ ] `LZ` — Lienz
- [ ] `RE` — Reutte
- [ ] `SZ` — Schwaz

## Vorarlberg (4)

- [ ] `B` — Bregenz
- [ ] `BZ` — Bludenz
- [ ] `DO` — Dornbirn
- [ ] `FK` — Feldkirch

## Wien (1)

- [ ] `W` — Wien _(Statutarstadt)_

## Bewusst nicht enthalten

Aufgelöste Bezirke, deren Kennzeichen weiterhin im Straßenverkehr begegnen —
etwa Wien-Umgebung oder die 2012/2013 zusammengelegten steirischen Bezirke.
Sie wären als `status: "historic"` die wertvollsten Funde, doch ohne belegte
Quelle wird nichts aufgenommen. Wer sie ergänzt, trägt sie mit
`"status": "historic"` in `at-codes.json` ein.
