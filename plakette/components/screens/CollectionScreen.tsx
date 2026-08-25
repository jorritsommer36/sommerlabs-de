"use client";

/**
 * Sammlung (F-05): Regionen mit Fortschritt, Filter, Sortierung und
 * Volltextsuche über alles (F-23).
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Shield } from "lucide-react";
import { Card, CardTitle, EmptyState } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PlateRow, PLATE_ROW_HEIGHT } from "@/components/collection/PlateRow";
import { VirtualList } from "@/components/collection/VirtualList";
import { useActiveCountries, useCollectionStats, useReference, useSightings } from "@/lib/collection/store";
import { search } from "@/lib/lookup/resolve";
import { COUNTRY_LABEL } from "@/lib/reference/types";
import { useCapture } from "@/components/capture/CaptureProvider";
import { cn } from "@/lib/ui/cn";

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

  return (
    <div className="space-y-4 px-4 py-4">
      <h1 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
        Sammlung
      </h1>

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
          className="w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-sunken)] py-3 pl-10 pr-3 outline-none focus-visible:border-[var(--accent)]"
        />
      </label>

      {results ? (
        <Card>
          <CardTitle>
            {results.length === 0 ? "Kein Treffer" : `${results.length} Treffer`}
          </CardTitle>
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

          {countries.map((country) => {
            const regions = stats.regions.filter((r) => r.country === country);
            const bundle = reference.bundles[country];
            if (bundle.dataPending) {
              return (
                <Card key={country} className="border-dashed">
                  <CardTitle>{COUNTRY_LABEL[country]}</CardTitle>
                  <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
                    Datenquelle ausstehend. Es wird nichts geraten — sobald ein belegter Datensatz
                    vorliegt, erscheinen die Zeichen hier.
                  </p>
                </Card>
              );
            }
            return (
              <Card key={country}>
                <CardTitle
                  action={
                    <span className="tabular text-xs text-[var(--fg-muted)]">
                      {stats.perCountry[country].collected} / {stats.perCountry[country].total}
                    </span>
                  }
                >
                  {COUNTRY_LABEL[country]}
                </CardTitle>
                <ul className="space-y-1.5">
                  {regions.map((region) => (
                    <li key={region.regionId}>
                      <Link
                        href={`/sammlung/${encodeURIComponent(region.regionId)}`}
                        className="block rounded-[var(--radius-card)] px-2 py-2.5 active:bg-[var(--bg-sunken)]"
                      >
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span className="truncate text-sm font-medium">{region.name}</span>
                            {region.complete ? (
                              <span
                                className="shrink-0 rounded-full bg-[var(--color-stamp-green)]/15 px-1.5 py-0.5 text-[0.625rem] font-semibold text-[var(--color-stamp-green)]"
                                title="Abgeschlossen"
                              >
                                komplett
                              </span>
                            ) : null}
                          </span>
                          <span className="tabular shrink-0 text-xs text-[var(--fg-muted)]">
                            {region.collected} / {region.total}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--bg-sunken)]">
                          <div
                            className={cn(
                              "h-full rounded-full transition-[width]",
                              region.complete
                                ? "bg-[var(--color-stamp-green)]"
                                : "bg-[var(--accent)]",
                            )}
                            style={{
                              width: `${region.total ? (region.collected / region.total) * 100 : 0}%`,
                            }}
                          />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}

          {specialSets.length > 0 ? (
            <Card>
              <CardTitle>Sonderkennzeichen</CardTitle>
              <p className="mb-3 text-xs text-[var(--fg-muted)]">
                Eigene Kategorie — zählt nicht in die Bezirksquote.
              </p>
              <ul className="space-y-1.5">
                {specialSets.map((set) => {
                  const collected = set.codes.filter((c) => seen.has(c.id)).length;
                  return (
                    <li key={set.id}>
                      <Link
                        href={`/sammlung/sonder/${encodeURIComponent(set.id)}`}
                        className="flex items-center gap-3 rounded-[var(--radius-card)] px-2 py-2.5 active:bg-[var(--bg-sunken)]"
                      >
                        <Shield size={18} className="shrink-0 text-[var(--fg-subtle)]" aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{set.label}</span>
                          <span className="block truncate text-xs text-[var(--fg-muted)]">
                            {set.legalBasis}
                          </span>
                        </span>
                        <span className="tabular shrink-0 text-xs text-[var(--fg-muted)]">
                          {collected} / {set.codes.length}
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
