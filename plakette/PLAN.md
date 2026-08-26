# PLAKETTE — Umsetzungsplan

Stand: 2026-08-25

## 1. Was gebaut wird

Eine mobile-first PWA zum Sammeln von Kfz-Unterscheidungszeichen in Deutschland,
Österreich und Italien. Kern ist der Erfassungsmoment: Bildschirm an, zwei
Buchstaben, sofortige Antwort „neu oder schon da?“. Alles andere ordnet sich dem
unter.

Die App ist **local-first**. Referenzdaten liegen als statische Bundles im
Programmpaket, die Sammlung in IndexedDB. Ein Konto ist optional; ohne Konto und
ohne Netz ist die App vollständig nutzbar. Der Server hält ausschließlich
Nutzerdaten und ist ein Replikat, nie die Wahrheit.

## 2. Umsetzungsreihenfolge

| M | Inhalt | Status |
|---|---|---|
| M0 | Gerüst: Next.js 15, Tailwind v4 mit Tokens, Tab-Bar, PWA-Manifest, Service Worker | umgesetzt |
| M1 | Referenzdaten DE + IT, reproduzierbare Pipeline, Validierung, Doku | umgesetzt |
| M2 | Kern-Loop: Erfassung, Dexie-Persistenz, Sammlung, Fehlt-mir, Undo, Export/Import | umgesetzt |
| M3 | Fortschritt, Streaks, 30 Abzeichen, Statistik, Reise-Modus | umgesetzt |
| M4 | Länderumschalter, landesspezifische Schildoptik, Mehrdeutigkeiten, Sonderkennzeichen | umgesetzt |
| M5 | Karte mit Offline-Fähigkeit | umgesetzt (Regionsebene, siehe Annahme A-4) |
| M6 | Konto (Passkey), Sync, Leaderboard, Freunde, Recht und Datenschutz | umgesetzt (Server optional) |
| v1.1 | OCR, Zwei-Spieler-Modus | nicht begonnen — laut Briefing erst nach stabiler v1.0 |

## 3. Annahmen

Nummeriert, damit sie prüfbar sind.

**A-1 — Unterverzeichnis statt Wurzel.**
Das Repository `sommerlabs-de` liefert bereits eine veröffentlichte statische
Seite aus, deren README ausdrücklich verbietet, sie hier zu bearbeiten. PLAKETTE
liegt deshalb vollständig unter `plakette/`. Für Vercel ist das Root Directory
auf `plakette` zu setzen; die bestehende Seite bleibt unberührt.

**A-2 — Referenzdaten stammen aus veröffentlichten Paketen, nicht aus den
Primärquellen.**
Der ausgehende Netzzugang dieser Umgebung ist per Richtlinie auf Paketregistries
beschränkt; kba.de, data.gv.at, bkg.bund.de und istat.it sind nicht erreichbar.
Statt zu raten (Abschnitt 0.3 des Briefings) baut die Pipeline auf öffentlich
veröffentlichten, lizenzierten Datensätzen auf, die ihrerseits aus amtlichen
Quellen stammen. Jede Herkunft, Version und Lizenz steht in `DATA_SOURCES.md`;
`scripts/fetch-raw.ts` holt exakt gepinnte Versionen und schreibt die
Veröffentlichungszeitpunkte als `sourceDate` fest. Der Austausch gegen die
Primärquellen ist ein Eingriff an genau einer Stelle — siehe
`DATA_SOURCES.md`, Abschnitt „Wechsel auf die Primärquellen“.

**A-3 — Österreich aus Modellwissen, sichtbar ungeprüft.**
Für die österreichischen Bezirkskennzeichen war keine Quelle erreichbar: Sie
sind nach § 48 Abs. 3 KFG 1967 behördlich zugewiesen und nicht als Anlage im
Rechtsbestand abgedruckt, und die Verzeichnisse des BMI und von data.gv.at sind
durch die Netzrichtlinie gesperrt. Gesucht wurde in npm, jsr, PyPI und im RIS.

Ursprünglich blieb das Land deshalb leer. Auf ausdrücklichen Wunsch des
Betreibers sind die 94 Bezirke und Statutarstädte nun aus Modellwissen
aufgenommen — mit der Unsicherheit, die das mit sich bringt, und der
Entscheidung des Betreibers, sie zu tragen.

Versteckt wird sie nicht: Das Bundle trägt `unverified: true`, jeder Eintrag
nennt seine Herkunft im Feld `source`, und die App weist es an jeder Stelle aus,
an der österreichische Zeichen erscheinen. `data/raw/at-pruefliste.md` dient dem
Abgleich gegen das amtliche Verzeichnis; danach genügt ein Lauf von
`pnpm data:build`.

**A-4 — Karte auf Regionsebene.**
Kreisgeometrien (BKG VG250) sind nicht erreichbar. Die Karte färbt deshalb
Bundesländer bzw. Regioni ein, nicht einzelne Zulassungsbezirke. Die Geometrien
liegen als eigenständige, vorgerenderte Bundles im Paket, wodurch die Karte auch
ohne Netz und ohne Kartendienst funktioniert — das im Briefing geforderte
Offline-Verhalten ist damit der Normalfall, nicht der Ausnahmefall. MapTiler ist
optional zuschaltbar.

**A-5 — Punktwert auf Basis der Einwohnerzahl.**
Der Fahrzeugbestand je Zulassungsbezirk (KBA FZ 1, ACI parco veicolare) ist nicht
abrufbar. `vehicleCount` bleibt deshalb überall `null` — geschätzt wird nichts.
Als Sichtbarkeitsmaß der Formel aus Abschnitt 6.3 dient die amtliche
Einwohnerzahl. Das Bundle weist das im Feld `pointsBasis` offen aus, und die
Detailansicht benennt die Grundlage im Klartext.

**A-6 — Schriften.**
Für die FE-Schrift liegt keine belegte freie Lizenz vor. Das Briefing lässt in
diesem Fall ausdrücklich die nächstliegende offene Grotesk mit angepasstem
Tracking zu: die Schildtypografie nutzt Archivo (OFL-1.1) mit erhöhter
Laufweite. Alle Schriften werden selbst gehostet (`next/font/local` über
`@fontsource`), kein Google-CDN.

**A-7 — Wochenscore zählt neue Zeichen, nicht Punkte.**
Anhang D Nr. 3 empfiehlt es, und es ist schwerer zu verzerren.

**A-8 — Siegeloptik bleibt abstrakt.**
Anhang D Nr. 4: keine Andeutung realer Wappen, um Wappenrechte nicht zu berühren.

**A-9 — Italien startet mit `historic`-Kategorie im Datenmodell, ohne Einträge.**
Anhang D Nr. 2 empfiehlt den Start mit historischen Sigle. Das Modell trägt den
Status, doch für die aufgelösten sardischen Provinzen liegt keine belegte Quelle
vor. Eingetragen wird nichts Ungesichertes.

**A-10 — Server ist optional.**
Ohne `DATABASE_URL` läuft die App vollständig; Konto, Sync, Leaderboard und
Freunde melden dann sichtbar „nicht eingerichtet“ statt zu scheitern. Das ist
zugleich die Cold-Start-Toleranz für den Neon-Free-Tier.

## 4. Risiken

| Risiko | Wirkung | Umgang |
|---|---|---|
| Lizenzwiderspruch der deutschen Kennzeichenquelle (package.json: CC-BY-3.0, beigelegte Datei: CC BY-NC 3.0) | Für die geschlossene Beta unkritisch, vor öffentlichem Start zu klären | In `DATA_SOURCES.md` festgehalten, im Seed-Report ausgewiesen, in der App bei den Datenquellen sichtbar |
| Datenstand der Quellen (2017–2021) älter als der KBA-Stand 16.04.2026 | Einzelne Zeichen fehlen oder sind überholt | `sourceDate` je Datensatz, Anzeige des Stands in den Einstellungen, Snapshot-Test erzwingt bewusste Aktualisierung |
| Fehlender `status` für auslaufende Zeichen | Drei Abzeichen ohne deutsche Datenbasis | Abzeichen zeigen offen „Datenquelle ausstehend“ statt unerreichbar zu wirken; über Sonderkennzeichen und Italien bleiben sie erreichbar |
| Safari räumt Speicher nicht installierter Websites ab | Datenverlust | `navigator.storage.persist()`, Installationshinweis, Export-Erinnerung ab 100 Funden |
| Neon-Free-Tier pausiert | Sync-Verzögerung | Retry mit Backoff, Outbox bleibt lokal, UI blockiert nie |

## 5. Betriebsform: geschlossene Beta

PLAKETTE läuft zunächst nicht öffentlich, sondern als geschlossene Beta für
den Betreiber und drei weitere Personen. Der Zugang hängt an einem privaten
Link mit Zugangscode (`BETA_ACCESS_CODE`), die App ist per `robots` aus
Suchindizes ausgenommen, und ein Impressum steht als klar gekennzeichneter
Platzhalter. Das ist in `middleware.ts` umgesetzt und im README beschrieben.

Daraus folgt für die offenen Punkte: Sie betreffen den späteren öffentlichen
Start, nicht den Betrieb im kleinen Kreis.

## 6. Offene Punkte für den öffentlichen Start

1. Lizenzlage der deutschen Kennzeichenquelle klären oder auf das
   KBA-Faltblatt wechseln (Pipeline ist vorbereitet). Für die geschlossene
   Beta hat der Betreiber die Frage bewusst zurückgestellt.
2. Impressum nach § 5 DDG füllen und die Datenschutzerklärung um den
   Verantwortlichen ergänzen.
3. Markenprüfung für den Namen „PLAKETTE“.
4. Österreichischen Datensatz beschaffen — eine CSV mit `code;bezirk;bundesland`
   genügt der Pipeline. Unabhängig vom Veröffentlichungszeitpunkt.
