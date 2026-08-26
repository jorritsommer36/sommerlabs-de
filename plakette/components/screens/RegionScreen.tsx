"use client";

/**
 * Kennzeichenliste einer Region.
 *
 * Oben steht der Prozentwert, weil das die Frage ist, mit der man diesen
 * Bildschirm öffnet. Darunter genau drei Filter und drei Sortierungen als
 * Chips — kein Auswahlmenü, das sich erst öffnen muss.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { PlateRow, PLATE_ROW_HEIGHT } from "@/components/collection/PlateRow";
import { VirtualList } from "@/components/collection/VirtualList";
import { EmptyState } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PercentBadge } from "@/components/progress/Percent";
import { ProgressBar } from "@/components/progress/ProgressBar";
import { useReference, useSightings } from "@/lib/collection/store";
import { useCapture } from "@/components/capture/CaptureProvider";
import { UnverifiedNote } from "@/components/collection/UnverifiedNote";
import { cn } from "@/lib/ui/cn";

type Filter = "all" | "collected" | "missing";
type Sort = "alpha" | "recent" | "points";

const SORTS: { id: Sort; label: string }[] = [
  { id: "alpha", label: "A–Z" },
  { id: "recent", label: "Zuletzt" },
  { id: "points", label: "Punkte" },
];

export function RegionScreen({ regionId }: { regionId: string }) {
  const { data: reference } = useReference();
  const sightings = useSightings();
  const capture = useCapture();
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("alpha");

  const seen = useMemo(() => new Map((sightings ?? []).map((s) => [s.plateCodeId, s])), [sightings]);
  const region = reference?.regions.get(regionId);

  const all = useMemo(() => {
    if (!reference || !region) return [];
    return reference.bundles[region.country].codes
      .filter((c) => c.regionId === region.id)
      .map((c) => reference.byId.get(c.id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  }, [reference, region]);

  const codes = useMemo(() => {
    const filtered = all.filter((c) => {
      if (filter === "collected") return seen.has(c.id);
      if (filter === "missing") return !seen.has(c.id);
      return true;
    });

    return filtered.sort((a, b) => {
      if (sort === "points") return b.points - a.points || a.code.localeCompare(b.code, "de");
      if (sort === "recent") {
        const sa = seen.get(a.id)?.lastSeenAt ?? "";
        const sb = seen.get(b.id)?.lastSeenAt ?? "";
        if (sa === sb) return a.code.localeCompare(b.code, "de");
        return sb.localeCompare(sa);
      }
      return a.code.localeCompare(b.code, "de");
    });
  }, [all, filter, sort, seen]);

  if (!reference) return <div className="px-4 py-6 text-sm text-[var(--fg-muted)]">Lädt …</div>;
  if (!region) {
    return (
      <div className="px-4 py-6">
        <EmptyState text="Diese Region gibt es nicht." />
      </div>
    );
  }

  const total = all.length;
  const collected = all.filter((c) => seen.has(c.id)).length;
  const missing = total - collected;

  const FILTERS: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "Alle", count: total },
    { id: "collected", label: "Gesammelt", count: collected },
    { id: "missing", label: "Fehlend", count: missing },
  ];

  return (
    <div className="px-4 py-4">
      <Link
        href="/sammlung"
        className="mb-2 inline-flex min-h-11 items-center gap-1 text-sm text-[var(--fg-muted)]"
      >
        <ChevronLeft size={18} aria-hidden />
        Sammlung
      </Link>

      <header className="mb-4">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h1
              className="truncate text-2xl font-semibold tracking-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {region.name}
            </h1>
            <p className="tabular text-sm text-[var(--fg-muted)]">
              {collected} von {total} Zeichen
              {missing > 0 ? ` · noch ${missing} offen` : " · abgeschlossen"}
            </p>
          </div>
          <PercentBadge
            collected={collected}
            total={total}
            className="shrink-0 text-4xl font-semibold leading-none"
          />
        </div>
        <ProgressBar collected={collected} total={total} className="mt-2" label={region.name} />
        {reference.bundles[region.country].unverified ? (
          <UnverifiedNote country={reference.bundles[region.country].label} compact className="mt-2" />
        ) : null}
      </header>

      <div className="mb-2 flex gap-2" role="group" aria-label="Filter">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            aria-pressed={filter === f.id}
            className={cn(
              "min-h-11 flex-1 rounded-full border text-sm",
              filter === f.id
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                : "border-[var(--border)] bg-[var(--bg-sunken)] text-[var(--fg-muted)]",
            )}
          >
            {f.label}
            <span className="tabular ml-1 opacity-70">{f.count}</span>
          </button>
        ))}
      </div>

      <div className="mb-3 flex items-center gap-2" role="group" aria-label="Sortierung">
        <span className="shrink-0 text-xs text-[var(--fg-subtle)]">Sortieren</span>
        {SORTS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSort(s.id)}
            aria-pressed={sort === s.id}
            className={cn(
              "min-h-11 flex-1 rounded-full border px-2 text-xs",
              sort === s.id
                ? "border-[var(--border-strong)] bg-[var(--bg-sunken)] font-semibold text-[var(--fg)]"
                : "border-transparent text-[var(--fg-muted)]",
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      {codes.length === 0 ? (
        <EmptyState
          text={
            filter === "collected"
              ? "Hier hast du noch nichts gesammelt. Tipp ein Zeichen ein — die Liste füllt sich."
              : "Nichts mehr offen — diese Region ist vollständig."
          }
          action={
            filter === "collected" ? (
              <Button variant="primary" onClick={() => capture.open()}>
                Erfassen
              </Button>
            ) : undefined
          }
        />
      ) : (
        <VirtualList
          items={codes}
          itemHeight={PLATE_ROW_HEIGHT}
          keyOf={(entry) => entry.id}
          renderItem={(entry) => <PlateRow entry={entry} sighting={seen.get(entry.id)} />}
        />
      )}
    </div>
  );
}
