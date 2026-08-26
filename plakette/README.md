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
- **940 Zeichen.** 697 deutsche Unterscheidungszeichen und 107 italienische
  Sigle aus belegten Quellen, 34 Sonderkennzeichen aus der FZV mit Fundstelle,
  dazu 102 österreichische Bezirke — davon 8 aufgelassene, deren Schilder noch
  fahren und die deshalb 10 Punkte bringen. Österreich ist ungeprüft und als
  solches gekennzeichnet.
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

- **Österreich ist nicht amtlich geprüft.** Die 94 aktuellen Bezirke und
  Statutarstädte stammen aus Modellwissen, weil keine Quelle erreichbar war;
  die 8 aufgelassenen sind über Websuche bestätigt, aber ebenfalls nicht
  amtlich. Die App weist das an jeder Stelle aus; Abgleich über
  `data/raw/at-pruefliste.md`.
- Die Karte arbeitet auf Bundesland- und Regionsebene, nicht auf Kreisebene.
- Punktwerte beruhen auf Einwohnerzahlen statt Fahrzeugbeständen; das Bundle
  weist das aus.
- Die deutschen Bezirkszeichen tragen alle `status: "active"` — auslaufende und
  wiedereingeführte Zeichen liefert erst die KBA-Liste.
- OCR und Zwei-Spieler-Modus sind nicht gebaut (laut Briefing erst nach v1.0).

Details und den Weg zur Behebung beschreibt `DATA_SOURCES.md`.

## Vor einer öffentlichen Veröffentlichung

Für die geschlossene Beta ist nichts davon nötig — die Punkte betreffen erst
den Schritt in die Öffentlichkeit.

1. Lizenzlage der deutschen Kennzeichenquelle klären oder auf die
   KBA-Primärquelle wechseln — siehe `DATA_SOURCES.md`.
2. Impressum nach § 5 DDG füllen und den Verantwortlichen in die
   Datenschutzerklärung eintragen.
3. Markenprüfung für den Namen „PLAKETTE“.
4. `BETA_ACCESS_CODE` entfernen, `robots.ts` freigeben und `noindex` aus dem
   Layout nehmen.

## Geschlossene Beta

PLAKETTE läuft derzeit nicht öffentlich, sondern für einen kleinen privaten
Kreis. Drei Dinge sorgen dafür:

1. **Zugangsschranke.** Setze `BETA_ACCESS_CODE` auf ein Geheimnis deiner Wahl.
   Der private Link lautet dann:

   ```
   https://<deine-domain>/?zugang=<BETA_ACCESS_CODE>
   ```

   Wer ihn öffnet, bekommt ein Cookie für ein Jahr und ist danach dauerhaft
   drin — auch offline und nach dem Ablegen auf dem Home-Bildschirm. Der Code
   wird sofort aus der Adresse entfernt, damit er nicht in Verläufen oder
   Screenshots stehen bleibt. Alle anderen landen auf einer Seite, die erklärt,
   dass die App geschlossen ist.

   Offen bleiben nur Pfade, ohne die Installation und Offline-Betrieb nicht
   funktionieren: `/sw.js`, `/manifest.webmanifest`, `/data/*`, `/icons/*` und
   die Next.js-Assets. Keiner davon trägt Nutzerdaten.

   Ohne gesetzten `BETA_ACCESS_CODE` ist die Schranke aus — so hängt die lokale
   Entwicklung nicht daran, und ein vergessenes Geheimnis macht die App nicht
   unbenutzbar.

2. **Kein Suchindex.** `robots.txt` verbietet alles, und jede Seite trägt
   `noindex`.

3. **Impressum als Platzhalter.** Sichtbar unfertig gekennzeichnet, damit
   niemand es für vollständig hält. Vor einer öffentlichen Veröffentlichung
   sind die Felder nach § 5 DDG zu füllen.

Zum Teilen mit den Beta-Testern reicht der Link oben. Am iPhone: Link öffnen,
über das Teilen-Symbol „Zum Home-Bildschirm“ wählen — danach bleibt der Zugang
erhalten.

## Einrichten am Handy (ohne Rechner)

Der komplette Weg läuft im Browser. Rechne mit zehn Minuten.

**Voraussetzung:** Der Branch mit PLAKETTE muss der Standard-Branch des
Repositories sein, denn Vercel nimmt beim Import genau den. Also entweder den
Branch nach `main` mergen (auf github.com im mobilen Browser: Pull requests →
New → merge) oder in Vercel später unter *Settings → Git → Production Branch*
umstellen.

**1. Projekt anlegen**

- `vercel.com` öffnen, mit GitHub anmelden.
- *Add New…* → *Project* → Repository `sommerlabs-de` importieren.

**2. Die eine Einstellung, die man nicht vergessen darf**

- *Root Directory* auf **`plakette`** setzen. Die Wurzel des Repositories
  liefert eine andere Seite aus; ohne diese Angabe baut Vercel das Falsche.
- Framework-Preset, Build-Befehl und Paketmanager erkennt Vercel selbst.
  Nichts weiter anfassen.

**3. Umgebungsvariablen**

Nur diese beiden sind für die geschlossene Beta nötig:

| Name | Wert |
|---|---|
| `BETA_ACCESS_CODE` | ein Geheimnis deiner Wahl |
| `NEXT_PUBLIC_APP_URL` | `https://<dein-projekt>.vercel.app` |

Die URL kennst du erst nach dem ersten Deploy — eintragen, sobald sie
feststeht, und einmal *Redeploy* drücken. Alles andere (`DATABASE_URL`,
`AUTH_RP_ID`, `NEXT_PUBLIC_MAPTILER_KEY`, `CRON_SECRET`) brauchst du **nicht**:
Ohne Datenbank läuft die App vollständig lokal auf dem Gerät, und die Karte
kommt ohne Kartendienst aus.

**4. Deploy drücken. Fertig.**

**5. Verteilen**

```
https://<dein-projekt>.vercel.app/?zugang=<BETA_ACCESS_CODE>
```

Diesen Link an dich und die drei anderen. Am iPhone: Link in Safari öffnen,
Teilen-Symbol → *Zum Home-Bildschirm*. Danach bleibt der Zugang erhalten, auch
offline.

**Ohne Datenbank fehlen:** Konto, Abgleich zwischen Geräten, Rangliste und
Freunde. Die Bildschirme sagen das offen. Sammeln, Karte, Abzeichen,
Statistik, Fahrten, Export — alles andere funktioniert.

## Deployment (vollständig, mit Datenbank)

1. Neon-Projekt in `eu-central-1` anlegen, Branches `main` und `dev`.
2. In Vercel `DATABASE_URL` (pooled) und `DATABASE_URL_UNPOOLED` je Umgebung
   setzen; Preview-Deployments zeigen auf den `dev`-Branch, damit
   Produktionsdaten unberührt bleiben.
3. `pnpm db:generate && pnpm db:migrate` gegen `dev`, dann gegen `main`.
4. `pnpm tsx scripts/fetch-raw.ts && pnpm data:build` — die erzeugten Bundles
   sind eingecheckt, ein erneuter Lauf muss sie unverändert lassen.
5. Vercel-Projekt verbinden. **Root Directory auf `plakette` setzen** —
   die Repository-Wurzel liefert eine andere Seite aus. Region `fra1`,
   Framework-Preset Next.js, Node 22.
6. `NEXT_PUBLIC_APP_URL`, `AUTH_RP_ID`, `AUTH_RP_NAME` setzen;
   `NEXT_PUBLIC_MAPTILER_KEY` ist optional, die Karte läuft ohne ihn.
   Für die geschlossene Beta zusätzlich `BETA_ACCESS_CODE` setzen.
7. `CRON_SECRET` setzen — `vercel.json` meldet den täglichen Lauf von
   `/api/cron/leaderboard` um 03:00 UTC an.
8. Nach dem ersten Prod-Deploy auf dem iPhone „Zum Home-Bildschirm hinzufügen“
   testen, Offline-Start prüfen und den Lighthouse-Mobile-Bericht in
   `PROGRESS.md` ablegen.
