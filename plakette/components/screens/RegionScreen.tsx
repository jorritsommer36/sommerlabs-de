"use client";

/**
 * Kennzeichenliste einer Region (F-05, F-06). Filter und Sortierung wirken
 * sofort; die Liste ist gefenstert, damit auch große Bundesländer flüssig
 * scrollen.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { PlateRow, PLATE_ROW_HEIGHT } from "@/components/collection/PlateRow";
import { VirtualList } from "@/components/collection/VirtualList";
import { EmptyState } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useReference, useSightings } from "@/lib/collection/store";
import { useCapture } from "@/components/capture/CaptureProvider";
import { cn } from "@/lib/ui/cn";

type Filter = "all" | "collected" | "missing";
type Sort = "alpha" | "recent" | "points";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Alle" },
  { id: "collected", label: "Gesammelt" },
  { id: "missing", label: "Fehlend" },
];

const SORTS: { id: Sort; label: string }[] = [
  { id: "alpha", label: "Alphabet" },
  { id: "recent", label: "Zuletzt erfasst" },
  { id: "points", label: "Punktwert" },
];

export function RegionScreen({ regionId }: { regionId: string }) {
  const { data: reference } = useReference();
  const sightings = useSightings();
  const capture = useCapture();
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("alpha");

  const seen = useMemo(() => new Map((sightings ?? []).map((s) => [s.plateCodeId, s])), [sightings]);
  const region = reference?.regions.get(regionId);

  const codes = useMemo(() => {
    if (!reference || !region) return [];
    const all = reference.bundles[region.country].codes
      .filter((c) => c.regionId === region.id)
      .map((c) => reference.byId.get(c.id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));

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
  }, [reference, region, filter, sort, seen]);

  if (!reference) return <div className="px-4 py-6 text-sm text-[var(--fg-muted)]">Lädt …</div>;
  if (!region) {
    return (
      <div className="px-4 py-6">
        <EmptyState text="Diese Region gibt es nicht." />
      </div>
    );
  }

  const total = reference.bundles[region.country].codes.filter((c) => c.regionId === region.id).length;
  const collected = reference.bundles[region.country].codes.filter(
    (c) => c.regionId === region.id && seen.has(c.id),
  ).length;
  const missing = total - collected;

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
        <h1 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
          {region.name}
        </h1>
        <p className="tabular text-sm text-[var(--fg-muted)]">
          {collected} von {total} gesammelt
          {missing > 0 ? ` · noch ${missing} offen` : " · abgeschlossen"}
        </p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--bg-sunken)]">
          <div
            className={cn(
              "h-full rounded-full",
              missing === 0 ? "bg-[var(--color-stamp-green)]" : "bg-[var(--accent)]",
            )}
            style={{ width: `${total ? (collected / total) * 100 : 0}%` }}
          />
        </div>
      </header>

      <div className="mb-3 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            aria-pressed={filter === f.id}
            className={cn(
              "min-h-11 rounded-full border px-3.5 text-sm",
              filter === f.id
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                : "border-[var(--border)] bg-[var(--bg-sunken)] text-[var(--fg-muted)]",
            )}
          >
            {f.label}
            {f.id === "missing" && missing > 0 ? ` (${missing})` : ""}
          </button>
        ))}
      </div>

      <label className="mb-3 flex items-center gap-2 text-xs text-[var(--fg-muted)]">
        Sortierung
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as Sort)}
          className="min-h-11 flex-1 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-sunken)] px-2 text-sm text-[var(--fg)]"
        >
          {SORTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </label>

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
