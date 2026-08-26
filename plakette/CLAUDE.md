# PLAKETTE — Projektkontext

Mobile-first PWA zum Sammeln von Kfz-Unterscheidungszeichen aus Deutschland,
Österreich und Italien.

Das Projekt liegt unter `plakette/` im Repository `sommerlabs-de`, weil dessen
Wurzel eine bereits veröffentlichte statische Seite ausliefert, die anderswo
erzeugt wird. **Nichts außerhalb von `plakette/` anfassen.**

## Befehle

```bash
pnpm dev                        # Entwicklung (Service Worker aus)
pnpm build && pnpm start        # Produktionsbuild, für PWA- und Offline-Tests nötig
pnpm typecheck                  # TypeScript ohne Emit
pnpm lint

pnpm tsx scripts/fetch-raw.ts   # Rohdaten aus der npm-Registry holen
pnpm data:build                 # Referenzbundles erzeugen, validieren, Report
pnpm test                       # Vitest
pnpm test:e2e                   # Playwright, iPhone-Profile

pnpm db:generate                # Drizzle-Migration erzeugen
pnpm db:migrate                 # Migration anwenden (DATABASE_URL_UNPOOLED)
```

## Der Maßstab

Alles, was den Weg von „Kennzeichen gesehen“ bis „im Album“ verlängert, ist ein
Bug. Zielzeit: unter drei Sekunden ab Bildschirm-an, höchstens zwei Taps plus
Eingabe. Änderungen am Erfassungs-Flow werden daran gemessen, nicht an der
Featureliste.

## Regeln, die nicht verhandelbar sind

1. **Keine Referenzdaten erfinden.** Kein Unterscheidungszeichen, keine
   Zuordnung, kein Bestand wird geraten. Fehlt eine belegte Quelle, bleibt das
   Feld `null` und erscheint im Seed-Report unter „offen“ — und in der App unter
   Profil → Datenquellen. Jeder Datensatz trägt `source` und `sourceDate`.

2. **Nie die Erkennungsnummer speichern.** Kfz-Kennzeichen sind
   personenbezogene Daten. Gespeichert wird ausschließlich das
   Unterscheidungszeichen. Es gibt kein Feld für die Erkennungsnummer — weder in
   Dexie noch in Postgres —, und `normalizeInput()` verwirft sie vor dem
   Speichern. Diese Eigenschaft nicht aufweichen.

3. **Die App muss ohne Netz, ohne Konto und ohne Datenbank vollständig
   funktionieren.** Neue Funktionen dürfen das nicht brechen. Wer eine
   Serverabhängigkeit einführt, baut den Fall „nicht eingerichtet“ mit.

4. **Referenzdaten gehören nicht in die Datenbank.** Sie sind statische Assets.
   Siehe `ARCHITECTURE.md`.

5. **Rechtsfundstellen stimmen.** § 5 DDG, nicht § 5 TMG. § 9 Abs. 3 FZV, nicht
   „Anlage 1 FZV“. Im Zweifel prüfen, nicht aus dem Gedächtnis zitieren.

6. **Prozente sind die Leitzahl.** Fortschritt wird zuerst als Prozentwert
   gezeigt, absolute Zahlen stehen klein daneben. Gerechnet wird ausschließlich
   über `percent()` aus `lib/ui/percent.ts` — nie mit eigenem `Math.round`.
   Zwei Regeln hängen daran: nie 100 %, solange etwas fehlt; nie 0 %, solange
   etwas da ist.

7. **Die App ist eine geschlossene Beta.** Der Zugang hängt an
   `BETA_ACCESS_CODE` und `middleware.ts`. Neue öffentliche Pfade gehören in
   `OPEN_PATHS`/`OPEN_PREFIXES` in `lib/beta/gate.ts` — und nur solche, die
   keine Nutzerdaten tragen.

## Aufbau

```
app/            Routen; (tabs) sind Start, Sammlung, Karte, Profil
  api/          sync, session, auth, handle, leaderboard, friends, cron
  zugang/       Seite für alle ohne gültigen Beta-Link
middleware.ts   Zugangsschranke der geschlossenen Beta
components/
  plate/        Schild, Siegel, Eingabefeld, Länderchips
  capture/      Erfassungs-Sheet und Provider
  collection/   Liste, Zeile, Fensterung
  map/          Choroplethen- und Übersichtskarte
  screens/      Bildschirme, je einer je Route
  shell/        Rahmen, Tab-Bar, Statuszeile, Onboarding
  ui/           Sheet, Button, Card, Snackbar
lib/
  lookup/       Trie, Normalisierung, Auflösung, Suche
  collection/   Aktionen und abgeleiteter Zustand
  sync/         Konfliktauflösung und Sync-Motor
  scoring/      Punkteformel (nur zur Build-Zeit genutzt)
  badges/       Katalog der 30 Abzeichen
  beta/         Entscheidungslogik der Zugangsschranke (rein, geprüft)
  db/           Dexie (Client) und Drizzle (Server)
  transfer/     Export und Import
data/
  raw/          Rohquellen samt Provenienz
  generated/    Erzeugte Bundles (eingecheckt)
  schema.ts     Zod-Schema der Referenzdaten
scripts/        fetch-raw, build-reference-data, migrate
tests/          unit (Vitest), e2e (Playwright)
```

## Fallstricke

- **`pnpm data:build` nach jeder Datenänderung.** Die Bundles landen in
  `data/generated/` *und* `public/data/`; letzteres wird ausgeliefert.
- **Der Snapshot-Test schlägt absichtlich fehl**, wenn sich die Anzahl der
  Zeichen ändert. Erwartete Werte in `tests/unit/reference-data.test.ts`
  bewusst anpassen und `sourceDate` prüfen.
- **Service Worker ist in `pnpm dev` abgeschaltet.** Offline-Verhalten nur gegen
  `pnpm build && pnpm start` prüfen.
- **Eingabefelder brauchen mindestens 16 px Schriftgröße**, sonst zoomt iOS
  beim Fokus. Die Regel steht global in `globals.css`; sie nicht lokal
  überschreiben.
- **`navigator.vibrate` gibt es auf iOS-Safari nicht.** Vibration ist
  Progressive Enhancement, nie der einzige Kanal.
- **Playwright braucht WebKit**, das nicht überall installiert ist. Ohne WebKit
  laufen dieselben Geräteprofile unter Chromium; `PLAYWRIGHT_ENGINE=webkit`
  schaltet um.
- **`useSearchParams` braucht eine Suspense-Grenze**, sonst bricht der
  statische Export. Der Deep-Link liest sie in einer eigenen, gekapselten
  Komponente.

## Sprache

Du-Form, Aktiv, keine Ausrufezeichen-Inflation, keine Emojis in der
Systemsprache. Buttons benennen das Ergebnis („Hinzufügen“ → „Hinzugefügt“).
Fehler nennen Ursache und Ausweg. Jeder leere Bildschirm enthält genau eine
Handlungsaufforderung.
