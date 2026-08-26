"use client";

/**
 * Sammlung — der Überblick.
 *
 * Aufbau von oben nach unten, in der Reihenfolge der Fragen, die jemand
 * tatsächlich stellt: Wie weit bin ich insgesamt? Wie weit in jedem Land? Wie
 * weit in jedem Bundesland? Und wo suche ich etwas Bestimmtes?
 *
 * Die Suche steht deshalb nicht mehr an erster Stelle: Sie beantwortet eine
 * seltenere Frage als der Fortschritt.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Shield, X } from "lucide-react";
import { Card, CardTitle, EmptyState } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PlateRow, PLATE_ROW_HEIGHT } from "@/components/collection/PlateRow";
import { VirtualList } from "@/components/collection/VirtualList";
import { CountryProgress } from "@/components/progress/CountryProgress";
import { PercentBadge, percent } from "@/components/progress/Percent";
import { ProgressBar } from "@/components/progress/ProgressBar";
import {
  useActiveCountries,
  useCollectionStats,
  useReference,
  useSightings,
} from "@/lib/collection/store";
import { search } from "@/lib/lookup/resolve";
import { useCapture } from "@/components/capture/CaptureProvider";
import { UnverifiedNote } from "@/components/collection/UnverifiedNote";
import { COUNTRY_LABEL } from "@/lib/reference/types";

export function CollectionScreen() {
  const { data: reference } = useReference();
  const stats = useCollectionStats();
  const sightings = useSightings();
  const countries = useActiveCountries();
  const capture = useCapture();
  const [query, setQuery] = useState("");

  const seen = useMemo(() => new Map((sightings ?? []).map((s) => [s.plateCodeId, s])), [sightings]);

  const results = useMemo(() => {
    if (!reference || query.trim().length === 0) return null;
    return search(query, reference, countries);
  }, [query, reference, countries]);

  if (!reference || !stats.ready) {
    return <div className="px-4 py-6 text-sm text-[var(--fg-muted)]">Lädt …</div>;
  }

  const specialSets = countries.flatMap((c) => reference.bundles[c].specialSets);

  // Gesamtzahlen über alle aktiven Länder, ohne Sonderkennzeichen — die haben
  // ihre eigene Quote und würden den Gesamtwert verzerren.
  const grandTotal = countries.reduce((n, c) => n + stats.perCountry[c].total, 0);
  const grandCollected = countries.reduce((n, c) => n + stats.perCountry[c].collected, 0);

  return (
    <div className="space-y-4 px-4 py-4">
      <h1
        className="text-2xl font-semibold tracking-tight"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Sammlung
      </h1>

      {/* Gesamtstand zuerst — eine Zahl, die für sich steht. */}
      <Card>
        <div className="flex items-center gap-4">
          <PercentBadge
            collected={grandCollected}
            total={grandTotal}
            className="text-5xl font-semibold leading-none"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">Gesammelt</p>
            <p className="tabular text-xs text-[var(--fg-muted)]">
              {grandCollected} von {grandTotal} Zeichen
              {stats.points > 0 ? ` · ${stats.points} Punkte` : ""}
            </p>
            <ProgressBar
              collected={grandCollected}
              total={grandTotal}
              className="mt-2"
              label="Gesamtfortschritt"
            />
          </div>
        </div>
      </Card>

      <label className="relative block">
        <Search
          size={18}
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)]"
        />
        <span className="sr-only">Suche über Code, Behörde, Stadt und Region</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          type="search"
          inputMode="search"
          autoCapitalize="none"
          autoCorrect="off"
          placeholder="Code, Behörde, Stadt oder Region"
          className="w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-sunken)] py-3 pl-10 pr-11 outline-none focus-visible:border-[var(--accent)]"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Suche zurücksetzen"
            className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-[var(--fg-muted)]"
          >
            <X size={18} />
          </button>
        ) : null}
      </label>

      {results ? (
        <Card>
          <CardTitle>{results.length === 0 ? "Kein Treffer" : `${results.length} Treffer`}</CardTitle>
          {results.length === 0 ? (
            <EmptyState text={`Nichts gefunden für „${query}“. Probier einen kürzeren Suchbegriff.`} />
          ) : (
            <VirtualList
              items={results}
              itemHeight={PLATE_ROW_HEIGHT}
              keyOf={(entry) => entry.id}
              renderItem={(entry) => (
                <PlateRow
                  entry={entry}
                  sighting={seen.get(entry.id)}
                  regionName={
                    entry.regionId ? reference.regions.get(entry.regionId)?.name : "Sonderkennzeichen"
                  }
                />
              )}
            />
          )}
        </Card>
      ) : (
        <>
          {stats.total === 0 ? (
            <EmptyState
              text="Noch nichts erfasst. Tipp zwei Buchstaben ein — probier HH."
              action={
                <Button variant="primary" onClick={() => capture.open("HH")}>
                  Erstes Zeichen erfassen
                </Button>
              }
            />
          ) : null}

          {countries.map((country) => (
            <Card key={country}>
              <CountryProgress
                country={country}
                collected={stats.perCountry[country].collected}
                total={stats.perCountry[country].total}
                regions={stats.regions.filter((r) => r.country === country)}
                dataPending={reference.bundles[country].dataPending}
              />
              {reference.bundles[country].unverified ? (
                <UnverifiedNote country={COUNTRY_LABEL[country]} className="mt-3" />
              ) : null}
            </Card>
          ))}

          {specialSets.length > 0 ? (
            <Card>
              <CardTitle>Sonderkennzeichen</CardTitle>
              <p className="mb-3 text-xs text-[var(--fg-muted)]">
                Eigene Kategorie — zählt nicht in die Prozente oben.
              </p>
              <ul className="space-y-0.5">
                {specialSets.map((set) => {
                  const collected = set.codes.filter((c) => seen.has(c.id)).length;
                  return (
                    <li key={set.id}>
                      <Link
                        href={`/sammlung/sonder/${encodeURIComponent(set.id)}`}
                        className="flex min-h-12 items-center gap-3 rounded-[var(--radius-card)] px-2 active:bg-[var(--bg-sunken)]"
                      >
                        <Shield size={18} className="shrink-0 text-[var(--fg-subtle)]" aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm">{set.label}</span>
                          <ProgressBar
                            collected={collected}
                            total={set.codes.length}
                            size="sm"
                            className="mt-1"
                            label={set.label}
                          />
                        </span>
                        <span className="tabular shrink-0 text-right">
                          <span
                            className="block text-sm font-semibold leading-none"
                            style={{ fontFamily: "var(--font-display)" }}
                          >
                            {percent(collected, set.codes.length)} %
                          </span>
                          <span className="block text-[0.6875rem] leading-tight text-[var(--fg-muted)]">
                            {collected}/{set.codes.length}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
