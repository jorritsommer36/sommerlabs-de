"use client";

/**
 * Erfassungs-Sheet — der Kernmoment (Abschnitt 9).
 *
 * Zielzeit: unter drei Sekunden ab Bildschirm-an, höchstens zwei Taps plus
 * Eingabe. Deshalb: Fokus liegt sofort im Feld, Auflösung nach jedem Zeichen,
 * kein Absenden-Button für das Ergebnis, und wer im Sheet bleibt, tippt direkt
 * weiter (fortlaufender Modus für Autobahn-Sessions).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Check, Plus, RotateCw } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Plate } from "@/components/plate/Plate";
import { Seal } from "@/components/plate/Seal";
import { PlateInput } from "@/components/plate/PlateInput";
import { CountryChips } from "@/components/plate/CountryChips";
import { resolve, type ResolveResult } from "@/lib/lookup/resolve";
import { useReference, useSightings, useActiveCountries, useActiveTrip } from "@/lib/collection/store";
import { recordSighting, undoRecord } from "@/lib/collection/actions";
import { useSnackbar } from "@/components/ui/Snackbar";
import { useSettings } from "@/lib/settings/use-settings";
import { feedbackError, feedbackKnown, feedbackNew } from "@/lib/ui/feedback";
import { coarsePosition } from "@/lib/ui/geo";
import { formatDate } from "@/lib/ui/format";
import type { AnyCode } from "@/lib/reference";
import type { Sighting } from "@/lib/db/local";
import type { Country } from "@/lib/reference/types";
import { cn } from "@/lib/ui/cn";

export interface CaptureSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Vorbelegtes Zeichen, etwa aus der Fehlt-mir-Liste. */
  initialCode?: string;
}

/** Sheet schließt sich nach der Bestätigung — Zeit wie im Briefing. */
const AUTOCLOSE_MS = 900;

export function CaptureSheet({ open, onOpenChange, initialCode = "" }: CaptureSheetProps) {
  const { data: reference } = useReference();
  const sightings = useSightings();
  const countries = useActiveCountries();
  const activeTrip = useActiveTrip();
  const [settings, patchSettings] = useSettings();
  const snackbar = useSnackbar();

  const [raw, setRaw] = useState(initialCode);
  const [country, setCountry] = useState<Country>(settings.lastCountry);
  const [stamped, setStamped] = useState<{
    code: string;
    points: number;
    isNew: boolean;
    undo: () => void;
  } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Nur das gewählte Land auflösen — außer der Nutzer sammelt mehrere Länder,
  // dann werden Mehrdeutigkeiten wie K = Köln / Klagenfurt gezeigt (F-03).
  const lookupCountries = useMemo<Country[]>(() => {
    if (countries.length <= 1) return countries;
    return [country, ...countries.filter((c) => c !== country)];
  }, [countries, country]);

  const result: ResolveResult | null = useMemo(() => {
    if (!reference) return null;
    return resolve(raw, reference, lookupCountries);
  }, [raw, reference, lookupCountries]);

  const seenById = useMemo(() => {
    const map = new Map<string, Sighting>();
    for (const s of sightings ?? []) map.set(s.plateCodeId, s);
    return map;
  }, [sightings]);

  useEffect(() => {
    if (!open) return;
    setRaw(initialCode);
    setStamped(null);
    // Die Tastatur soll bereits im Aufbau sein, wenn das Sheet steht.
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [open, initialCode]);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  const commit = useCallback(
    async (entry: AnyCode) => {
      const previousSighting = seenById.get(entry.id) ?? null;
      const isNew = !previousSighting;

      // Der Ort wird nur bei ausdrücklich eingeschalteter Standortnutzung
      // abgefragt und hält die Erfassung nicht auf: Kommt binnen der kurzen
      // Frist nichts zurück, wird ohne Ort gespeichert.
      const position = settings.location ? await coarsePosition() : null;

      const { previous } = await recordSighting(entry.id, {
        tripId: activeTrip?.id ?? null,
        position,
      });

      if (isNew) feedbackNew();
      else feedbackKnown();

      // Die Bestätigung steht im Sheet, wo der Blick ohnehin ist — samt
      // Rückgängig. Eine zusätzliche Snackbar sagte dasselbe ein zweites Mal
      // und verdeckte dabei die Tastatur.
      setStamped({
        code: entry.code,
        points: entry.points,
        isNew,
        undo: () => {
          void undoRecord(entry.id, previous);
          setStamped(null);
          setRaw("");
          inputRef.current?.focus();
        },
      });
      patchSettings({ lastCountry: entry.country });

      // Fortlaufender Modus: Feld leert sich, Fokus bleibt. Wer das Sheet
      // schließen will, tippt daneben — es schließt sich nicht von selbst,
      // solange weitergetippt wird.
      if (closeTimer.current) clearTimeout(closeTimer.current);
      closeTimer.current = setTimeout(() => {
        setStamped(null);
        setRaw("");
        inputRef.current?.focus();
      }, AUTOCLOSE_MS);
    },
    [activeTrip?.id, patchSettings, seenById, settings.location],
  );

  useEffect(() => {
    if (result?.state === "unknown" && result.code.length >= 2) feedbackError();
  }, [result?.state, result?.code]);

  const primary =
    result?.state === "exact" ? (result.matches[0] ?? result.specialMatches[0] ?? null) : null;
  const primarySeen = primary ? seenById.get(primary.id) : undefined;

  const pendingCountries = useMemo<Country[]>(
    () =>
      reference
        ? (["DE", "AT", "IT"] as const).filter((c) => reference.bundles[c].dataPending)
        : [],
    [reference],
  );

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        // Solange das Sheet steht, trägt die Bestätigungskarte das
        // Rückgängig — dort, wo der Blick ist, und ohne die Tastatur zu
        // verdecken. Beim Schließen übernimmt die Snackbar, damit die
        // Rücknahme nicht mit dem Sheet verschwindet.
        if (!next && stamped) {
          const undo = stamped.undo;
          snackbar.show({
            text: stamped.isNew
              ? `Neu in deiner Sammlung — +${stamped.points} Punkte`
              : `${stamped.code} nochmal gezählt`,
            actionLabel: "Rückgängig",
            tone: stamped.isNew ? "success" : "neutral",
            onAction: undo,
          });
          setStamped(null);
        }
        onOpenChange(next);
      }}
      title="Kennzeichen erfassen"
      hideTitle
      className="pb-0"
      footer={
        primary ? (
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => void commit(primary)}
          >
            {primarySeen ? (
              <>
                <RotateCw size={18} /> Nochmal gesehen
              </>
            ) : (
              <>
                <Plus size={18} /> Hinzufügen · {primary.points} Punkte
              </>
            )}
          </Button>
        ) : null
      }
    >
      <div className="space-y-4">
        <CountryChips
          countries={countries}
          value={country}
          onChange={(c) => {
            setCountry(c);
            patchSettings({ lastCountry: c });
            inputRef.current?.focus();
          }}
          pending={pendingCountries}
        />

        <div className="relative">
          <PlateInput
            ref={inputRef}
            value={raw}
            onValueChange={setRaw}
            country={country}
            state={result?.state ?? "empty"}
            onSubmit={() => primary && void commit(primary)}
          />
          {stamped ? (
            <span className="pointer-events-none absolute -right-1 -top-3">
              <Seal
                size={64}
                animate
                tint={stamped.isNew ? "var(--color-stamp-green)" : "var(--alu)"}
              />
            </span>
          ) : null}
        </div>

        {result?.hadIdentifier ? (
          <p className="text-xs text-[var(--fg-muted)]">
            Nur das Unterscheidungszeichen wird gespeichert. Die Erkennungsnummer wurde verworfen.
          </p>
        ) : null}

        {stamped ? (
          <div
            className={cn(
              "anim-counter flex items-center gap-3 rounded-[var(--radius-card)] border px-4 py-3",
              stamped.isNew
                ? "border-[var(--color-stamp-green)]/40 bg-[var(--color-stamp-green)]/10"
                : "border-[var(--border)] bg-[var(--bg-sunken)]",
            )}
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">
                {stamped.isNew
                  ? `Neu in deiner Sammlung — +${stamped.points} Punkte`
                  : `${stamped.code} nochmal gezählt`}
              </p>
              <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                Tipp weiter — das Feld ist frei.
              </p>
            </div>
            <button
              type="button"
              onClick={stamped.undo}
              className="-my-2 shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-[var(--accent)]"
            >
              Rückgängig
            </button>
          </div>
        ) : null}

        {result?.state === "unknown" ? (
          <UnknownState result={result} country={country} onPick={(code) => setRaw(code)} />
        ) : null}

        {result && result.matches.length > 0 ? (
          <ul className="space-y-2">
            {result.matches.map((entry) => (
              <MatchRow
                key={entry.id}
                entry={entry}
                sighting={seenById.get(entry.id)}
                onCommit={() => void commit(entry)}
                showButton={result.matches.length > 1}
              />
            ))}
          </ul>
        ) : null}

        {result && result.specialMatches.length > 0 ? (
          <details className="rounded-[var(--radius-card)] border border-[var(--border)] px-3">
            {/*
              Eingeklappt, weil es die Ausnahme ist: „HH“ meint fast immer den
              Zulassungsbezirk Hamburg und nur selten den Hamburger Senat. Wer
              es braucht, findet es; wer nicht, sieht es nicht.
            */}
            <summary className="flex min-h-11 cursor-pointer list-none items-center text-xs text-[var(--fg-muted)] marker:hidden">
              Gibt es auch als Behördenkennzeichen
            </summary>
            <ul className="space-y-2 pb-3">
              {result.specialMatches.map((entry) => (
                <MatchRow
                  key={entry.id}
                  entry={entry}
                  sighting={seenById.get(entry.id)}
                  onCommit={() => void commit(entry)}
                  showButton
                />
              ))}
            </ul>
          </details>
        ) : null}

        {result && result.extensions.length > 0 ? (
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--fg-subtle)]">
              Weiter tippen
            </p>
            <div className="flex flex-wrap gap-2">
              {result.extensions.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => {
                    setRaw(entry.code);
                    inputRef.current?.focus();
                  }}
                  className={cn(
                    "min-h-11 rounded-[var(--radius-card)] border border-[var(--border)] px-3",
                    "bg-[var(--bg-sunken)] text-sm",
                    seenById.has(entry.id) && "opacity-55",
                  )}
                >
                  <span className="font-mono font-semibold">{entry.code}</span>
                  <span className="ml-2 text-[var(--fg-muted)]">{entry.authority}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {result?.state === "empty" ? (
          <p className="pb-2 text-sm text-[var(--fg-muted)]">
            Tipp zwei Buchstaben ein — probier <span className="font-mono font-semibold">HH</span>.
          </p>
        ) : null}
      </div>
    </Sheet>
  );
}

function UnknownState({
  result,
  country,
  onPick,
}: {
  result: ResolveResult;
  country: Country;
  onPick: (code: string) => void;
}) {
  const countryName = country === "DE" ? "Deutschland" : country === "AT" ? "Österreich" : "Italien";
  const first = result.suggestions[0];
  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--color-stamp-red)]/40 bg-[var(--color-stamp-red)]/8 p-3">
      <p className="flex items-start gap-2 text-sm">
        <AlertCircle size={18} className="mt-0.5 shrink-0 text-[var(--color-stamp-red)]" />
        <span>
          Kein Zeichen <span className="font-mono font-semibold">{result.code}</span> in {countryName}.
          {first ? (
            <>
              {" "}
              Meintest du <span className="font-mono font-semibold">{first.code}</span>?
            </>
          ) : null}
        </span>
      </p>
      {result.suggestions.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {result.suggestions.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onPick(s.code)}
              className="min-h-11 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm"
            >
              <span className="font-mono font-semibold">{s.code}</span>
              <span className="ml-2 text-[var(--fg-muted)]">{s.authority}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function MatchRow({
  entry,
  sighting,
  onCommit,
  showButton,
}: {
  entry: AnyCode;
  sighting: Sighting | undefined;
  onCommit: () => void;
  showButton: boolean;
}) {
  return (
    <li className="flex items-center gap-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-sunken)] p-3">
      <Plate code={entry.code} country={entry.country} size="md" dim={!sighting} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{entry.authority}</p>
        <p className="truncate text-xs text-[var(--fg-muted)]">
          {sighting ? (
            <>
              Hast du schon. Zum ersten Mal am {formatDate(sighting.firstSeenAt)}, insgesamt{" "}
              {sighting.seenCount}×.
            </>
          ) : (
            <>
              {entry.points} Punkte
              {entry.special ? ` · ${entry.special.legalBasis.split(" i. V. m.")[0]}` : ""}
            </>
          )}
        </p>
      </div>
      {sighting ? (
        <Check size={18} className="shrink-0 text-[var(--color-stamp-green)]" aria-label="gesammelt" />
      ) : null}
      {showButton ? (
        <Button
          variant="primary"
          onClick={onCommit}
          className="shrink-0"
          // Bei mehreren Treffern stehen mehrere gleich beschriftete Knöpfe
          // nebeneinander. Optisch ordnet die Zeile sie zu, für Hilfstechnik
          // muss der Name das selbst leisten.
          aria-label={`${entry.code} — ${entry.authority} ${sighting ? "nochmal zählen" : "hinzufügen"}`}
        >
          {sighting ? "Nochmal" : "Hinzufügen"}
        </Button>
      ) : null}
    </li>
  );
}
