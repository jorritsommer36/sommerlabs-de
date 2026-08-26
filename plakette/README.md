# PLAKETTE

Kfz-Unterscheidungszeichen sammeln — Deutschland, Österreich, Italien.
Mobile-first PWA, offline nutzbar, ohne Konto, ohne Tracking.

Kein Nachschlagewerk mit Sammelfunktion, sondern ein Sammelspiel mit exakter
behördlicher Datenbasis: Beifahrer sieht ein Schild, zieht das Handy, tippt zwei
Buchstaben und weiß sofort — neu oder schon da?

## Schnellstart

```bash
pnpm install
pnpm tsx scripts/fetch-raw.ts   # Rohdaten holen (einmalig)
pnpm data:build                 # Referenzbundles erzeugen und prüfen
pnpm dev
```

Die App läuft ohne Datenbank und ohne Kartenschlüssel vollständig. `.env` wird
nur für Konto, Sync und Rangliste gebraucht — siehe `.env.example`.

## Was drin ist

- **Erfassung in unter drei Sekunden.** Trie-Auflösung nach jedem Zeichen,
  Schild-Eingabefeld, fortlaufender Modus für Autobahn-Sessions, Rückgängig.
- **838 belegte Zeichen.** 697 deutsche Unterscheidungszeichen, 107 italienische
  Sigle, 34 Sonderkennzeichen aus der FZV — jedes mit Quelle und Stand.
- **Vollständig offline.** Referenzdaten liegen im Programmpaket, die Sammlung
  in IndexedDB. Keine Datenbank im kritischen Pfad.
- **Sammlung, Karte, Fortschritt.** Regionen mit Fortschritt, „Fast
  geschafft“-Listen, Choroplethen-Karte, Serien mit Joker, 30 Abzeichen,
  Statistik, Reise-Modus.
- **Konto ist freiwillig.** Passkey plus Wiederherstellungscode, Zwei-Wege-Sync
  mit feldweiser Konfliktauflösung, Rangliste und Freunde strikt per Opt-in.
- **Datenschutz im Datenmodell.** Es gibt kein Feld für die Erkennungsnummer.
  Eingegebene vollständige Kennzeichen werden vor dem Speichern gekürzt.

## Dokumentation

| Datei | Inhalt |
|---|---|
| `PLAN.md` | Umsetzungsreihenfolge, Annahmen, Risiken, offene Punkte |
| `ARCHITECTURE.md` | Datenfluss, Sync-Modell, Entscheidungen mit Begründung |
| `DATA_SOURCES.md` | Jede Quelle mit Lizenz, Stand und Update-Verfahren |
| `PROGRESS.md` | Abnahmenotizen je Meilenstein |
| `CLAUDE.md` | Konventionen, Befehle, Fallstricke |

## Grenzen dieser Fassung

Ehrlich benannt, damit niemand sie für Absicht hält:

- **Österreich hat noch keinen Datensatz.** Die Oberfläche ist vollständig
  vorbereitet und meldet offen „Datenquelle ausstehend“. Geraten wird nichts.
- Die Karte arbeitet auf Bundesland- und Regionsebene, nicht auf Kreisebene.
- Punktwerte beruhen auf Einwohnerzahlen statt Fahrzeugbeständen; das Bundle
  weist das aus.
- Die deutschen Bezirkszeichen tragen alle `status: "active"` — auslaufende und
  wiedereingeführte Zeichen liefert erst die KBA-Liste.
- OCR und Zwei-Spieler-Modus sind nicht gebaut (laut Briefing erst nach v1.0).

Details und den Weg zur Behebung beschreibt `DATA_SOURCES.md`.

## Vor dem Livegang

1. Lizenzlage der deutschen Kennzeichenquelle klären — siehe Blocker in
   `DATA_SOURCES.md`.
2. Impressumsangaben eintragen (Felder sind als `[BITTE EINTRAGEN]` markiert).
3. Markenprüfung für den Namen „PLAKETTE“.
