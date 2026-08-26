# Architektur

## Die eine Entscheidung, aus der alles folgt

**Referenzdaten sind statische Assets. Die Datenbank hält ausschließlich
Nutzerdaten.**

Alle Kennzeichen, Regionen und Geometrien liegen als vorberechnete JSON-Bundles
im Programmpaket und werden beim ersten Start in den Browser übernommen. Die
Auflösung eines Zeichens ist damit ein Speicherzugriff, keine Netzanfrage.

Warum das nicht verhandelbar ist:

1. **Der Kernmoment verträgt keine Latenz.** Vom Bildschirm-an bis „HH
   gespeichert“ dürfen keine drei Sekunden vergehen. Ein Datenbank-Roundtrip
   kostet davon ein Vielfaches, ein aufwachender Neon-Free-Tier ein
   Zigfaches.
2. **Der Kostenrahmen.** Neon Free pausiert bei Inaktivität. Läge die
   Kennzeichenliste dort, wäre der erste Tipp am Morgen zehn Sekunden lang tot.
   So schläft die Datenbank, ohne dass es jemand merkt.
3. **Offline ist der Normalfall.** Auf der Autobahn ist Netz die Ausnahme.
   Sammeln muss dort vollständig funktionieren — nicht in einem Notmodus,
   sondern genauso wie zu Hause.

Die Folge: Ohne Netz, ohne Konto und ohne Datenbank ist die App vollständig
benutzbar. Sync, Rangliste und Freunde sind Zusatz, nie Voraussetzung.

---

## Datenfluss

```
   Rohquellen (npm, gepinnt)          Primärquelle FZV
            │                                 │
            ▼                                 ▼
   scripts/fetch-raw.ts             data/raw/de-special-fzv.json
            │                                 │
            └──────────────┬──────────────────┘
                           ▼
            scripts/build-reference-data.ts
              · auflösen, verknüpfen, prüfen
              · Punktwerte zur Build-Zeit
              · Validierung nach Abschnitt 6.2
                           │
                ┌──────────┴──────────┐
                ▼                     ▼
      data/generated/*.json     public/data/*.json
        (Tests, Doku)            (ausgeliefert)
                                      │
                                      ▼
                          Service Worker (Precache)
                                      │
                                      ▼
                       lib/reference — Trie + Suchindex
                                      │
                                      ▼
   Erfassung ──► lib/collection/actions ──► Dexie (Wahrheit)
                                             │      │
                                             │      └──► Outbox
                                             ▼             │
                                   Dexie-Live-Query         ▼
                                             │        lib/sync/client
                                             ▼             │
                                      Oberfläche      POST /api/sync
                                                           │
                                                           ▼
                                                  Neon (Replikat)
```

---

## Local-first: der Server ist ein Replikat

Jede Nutzeraktion schreibt zuerst nach Dexie und legt dann einen
Outbox-Eintrag an. Die Oberfläche wartet nie auf das Netz.

### Konfliktauflösung, feldweise statt datensatzweise

Datensatzweise Auflösung („der neuere gewinnt“) verliert Information: Wer auf
dem Zweitgerät eine Notiz ergänzt, würde damit einen früheren Fund vom
Erstgerät überschreiben. Deshalb entscheidet jedes Feld für sich
(`lib/sync/merge.ts`):

| Feld | Regel | Begründung |
|---|---|---|
| `firstSeenAt` | Minimum gewinnt | Das früheste Sehen ist die Wahrheit; es kann nicht später werden |
| `seenCount` | Maximum gewinnt | Summieren würde bei jedem Abgleich doppelt zählen |
| `note` | Last-Write-Wins nach `updatedAt` | Freitext hat keine natürliche Zusammenführung |
| `deletedAt` | gesetzt gewinnt | Löschungen müssen sich durchsetzen, sonst kehren sie zurück |

Die Funktion ist rein und läuft auf beiden Seiten — im Browser vor dem
Schreiben nach Dexie, auf dem Server vor dem Schreiben nach Postgres. Sie ist
kommutativ und idempotent; beides ist durch Tests abgedeckt.

**Der Import folgt bewusst einer anderen Regel:** Dort werden Zähler *summiert*
und Notizkonflikte *gemeldet* statt still aufgelöst. Grund: Beim Import treffen
zwei getrennt geführte Sammlungen aufeinander, beim Sync zwei Kopien derselben.

### Idempotenz

Jede Operation trägt eine `opId`. Der Server führt sie in `sync_log` und
überspringt Bekanntes. Ein Netzabbruch mitten im Abgleich kostet damit nichts:
Der Client wiederholt einfach, ohne dass ein Zähler doppelt hochläuft.

---

## Auflösung: warum ein Trie

Die Auflösung läuft nach jedem Tastenanschlag. Bei 838 Zeichen über drei Länder
wäre lineares Durchsuchen zwar auch schnell genug, doch der Trie beantwortet
zwei Fragen, die eine Liste nicht beantwortet:

- *Gibt es genau einen Treffer?* → `exact()`
- *Gibt es längere Zeichen, die so anfangen?* → `hasExtensions()` in O(1) über
  die mitgeführte Teilbaumgröße

Beides zusammen erlaubt die Unterscheidung, auf der der Erfassungs-Flow beruht:
`HH` ist fertig, `H` ist fertig **und** hat Fortsetzungen. Ohne diese
Unterscheidung müsste der Nutzer jedes Mal bestätigen — genau der Tap, den das
Briefing verbietet.

### Kennzeichenarten gehören nicht in die Auflösung

`H` (Oldtimer) und `E` (Elektro) sind amtliche Zusätze *hinter* der
Erkennungsnummer, keine Unterscheidungszeichen. Nähmen sie an der Auflösung
teil, schlüge die Eingabe `H` das Oldtimerkennzeichen statt der Region Hannover
vor. Sie werden deshalb ausschließlich in ihrer eigenen Sammelkategorie
angeboten.

Behördenkennzeichen dagegen *sind* Unterscheidungszeichen und kollidieren real:
`HH` ist der Zulassungsbezirk Hamburg **und** nach Anlage 2 Nr. 2 FZV das
Zeichen des Hamburger Senats. Die Auflösung führt sie deshalb in einem eigenen
Feld `specialMatches` — der Bezirk bleibt das Hauptergebnis, das Behördenzeichen
ist ein Angebot darunter.

---

## Zustand in der Oberfläche

Kein Redux, kein Serverstate-Ersatz. Es gibt genau drei Arten von Zustand:

| Art | Ort | Zugriff |
|---|---|---|
| Referenzdaten | Speicher, einmalig geladen | React Context (`ReferenceProvider`) |
| Sammlung | IndexedDB | Dexie-Live-Queries (`useLiveQuery`) |
| Einstellungen | localStorage | `useSyncExternalStore` |

Die Sammlung ist lokaler Zustand, kein Serverstate — deshalb braucht sie keinen
Cache-Layer, sondern eine Live-Query. Abgeleitete Werte (Fortschritt, Streak,
Abzeichen) entstehen in einem einzigen `useMemo` in `useCollectionStats()`,
damit die Berechnung je Änderung genau einmal läuft.

---

## Service Worker

| Inhalt | Strategie | Warum |
|---|---|---|
| App-Shell | Precache | Start ohne Netz |
| `/data/*` | Cache First, ein Jahr | Unveränderliche Build-Artefakte |
| `/api/*` | **Network Only** | Nutzerdaten haben im Cache nichts verloren |
| Übriges | Serwist-Standard | |

Für Navigationen ohne Netz und ohne Precache-Treffer greift `/offline`.

---

## Speicher auf iOS

Safari räumt skriptschreibbaren Speicher nicht installierter Websites nach
längerer Inaktivität ab. Drei Maßnahmen, in dieser Reihenfolge:

1. `navigator.storage.persist()` beim Start anfordern.
2. Der Installationshinweis steht im Onboarding und erklärt den Grund.
3. Ab 100 Funden erinnert eine unaufdringliche Statuszeile wöchentlich an den
   Export — in der App, ohne Push.

---

## Server

Next.js Route Handlers auf Node, Drizzle über `@neondatabase/serverless` per
HTTP. Kein ORM-Overhead im Client-Bundle: `lib/db/*` ist mit `server-only`
markiert.

**Cold-Start-Toleranz:** `withRetry()` wiederholt bei Verbindungsfehlern mit
wachsendem Abstand (250 ms, 500 ms, 1 s, 2 s). Fehlt `DATABASE_URL` ganz,
antworten die Endpunkte mit 503 und einer klaren Meldung; der Client merkt
sich das und klopft eine halbe Stunde lang nicht erneut an.

**Ratenbegrenzung** liegt in der Datenbank (`rate_limits`), nicht in einem
zusätzlichen Dienst — der Kostenrahmen erlaubt keinen.

---

## Datenschutz in der Architektur

Der wichtigste Satz steht im Schema: **Es gibt kein Feld für die
Erkennungsnummer.** Weder in Dexie noch in Postgres. Die Kürzung geschieht in
`normalizeInput()`, bevor irgendetwas gespeichert wird — nicht als Filter beim
Anzeigen, sondern als Eigenschaft des Datenmodells.

Ebenso:

- Fotobelege liegen in einer eigenen Dexie-Tabelle, die der Sync nicht anfasst.
- Standort wird auf zwei Nachkommastellen gerundet (rund ein Kilometer) und nur
  bei ausdrücklicher Einwilligung überhaupt befüllt.
- Die Freundesansicht überträgt ausschließlich Zeichen-IDs, keine Zeitpunkte,
  Notizen oder Orte.
- Ein Widerruf der Ranglisten-Einwilligung löscht die Einträge in derselben
  Transaktion.

---

## Verworfene Alternativen

| Alternative | Warum nicht |
|---|---|
| Referenzdaten in Postgres | Kernfunktion hinge an einer schlafenden Datenbank; offline unmöglich |
| MapLibre als einziger Kartenweg | Braucht Netz und einen Schlüssel; die Karte muss ohne beides erscheinen |
| Datensatzweises Last-Write-Wins | Verliert bei zwei Geräten reihum Information |
| Zähler beim Sync summieren | Zählt bei jedem Abgleich erneut |
| Levenshtein ohne Vertauschung | „Hambrug“ bliebe unauffindbar — der häufigste Tippfehler überhaupt |
| Kennzeichenarten in der Auflösung | „H“ schlüge Oldtimer statt Hannover vor |
| Navigation Preload im Service Worker | Ohne Netz verdrängt der Fehler der vorgezogenen Anfrage den Cache-Treffer |
| Onboarding-Zustand aus einem Effekt | Vor der Hydration gelten die Standardwerte; ein Effekt, der nur öffnet, zeigt es auch Rückkehrern |
| Konto als Voraussetzung | Widerspricht dem Nicht-Ziel „Kein Login-Zwang“ |
| Vollbild-Routing für Detail und Erfassung | Jede Mikroaktion kostete einen Seitenwechsel |

---

## Grenzen dieser Umsetzung

Ehrlich benannt, damit niemand sie für Absicht hält:

1. **Österreich hat keinen Datensatz.** Die Oberfläche ist vollständig
   vorbereitet; es fehlt eine belegte Quelle. Siehe `DATA_SOURCES.md`.
2. **Die Karte arbeitet auf Regionsebene**, nicht auf Kreisebene — es fehlen
   die BKG-Geometrien.
3. **Punktwerte beruhen auf Einwohnerzahlen**, nicht auf Fahrzeugbeständen.
   Das Bundle weist das im Feld `pointsBasis` aus, und die Detailansicht sagt
   es im Klartext.
4. **Die deutschen Bezirkszeichen tragen alle `status: "active"`.** Auslaufende
   und wiedereingeführte Zeichen sind aus der derzeitigen Quelle nicht
   ableitbar. Betroffene Abzeichen weisen das offen aus, statt unerreichbar zu
   wirken.
5. **OCR (F-30) und der Zwei-Spieler-Modus (F-29)** sind nicht gebaut — laut
   Briefing erst nach stabiler v1.0.
