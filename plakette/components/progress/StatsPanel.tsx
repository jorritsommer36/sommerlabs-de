"use client";

/**
 * Statistik (F-25): Funde je Woche, Verteilung nach Region, seltenster Fund,
 * Fundrate je Fahrt.
 */
import { useMemo } from "react";
import { Card, CardTitle, EmptyState } from "@/components/ui/Card";
import { Plate } from "@/components/plate/Plate";
import { useCollectionStats, useReference, useSightings, useTrips } from "@/lib/collection/store";
import { formatDate, formatDuration } from "@/lib/ui/format";

const WEEKS = 12;

export function StatsPanel() {
  const { data: reference } = useReference();
  const sightings = useSightings();
  const trips = useTrips();
  const stats = useCollectionStats();

  const weekly = useMemo(() => {
    const buckets: { label: string; count: number }[] = [];
    const now = new Date();
    for (let i = WEEKS - 1; i >= 0; i--) {
      const end = new Date(now.getTime() - i * 7 * 86_400_000);
      const start = new Date(end.getTime() - 7 * 86_400_000);
      const count = (sightings ?? []).filter((s) => {
        const t = new Date(s.firstSeenAt).getTime();
        return t > start.getTime() && t <= end.getTime();
      }).length;
      buckets.push({
        label: `${end.getDate()}.${end.getMonth() + 1}.`,
        count,
      });
    }
    return buckets;
  }, [sightings]);

  const rarest = useMemo(() => {
    if (!reference || !sightings) return null;
    return (
      sightings
        .map((s) => reference.byId.get(s.plateCodeId))
        .filter((e): e is NonNullable<typeof e> => Boolean(e))
        .sort((a, b) => b.points - a.points)[0] ?? null
    );
  }, [reference, sightings]);

  if (!reference || !sightings) return null;

  const max = Math.max(1, ...weekly.map((w) => w.count));
  const finishedTrips = (trips ?? []).filter((t) => t.endedAt !== null);

  return (
    <Card>
      <CardTitle>Statistik</CardTitle>

      {sightings.length === 0 ? (
        <EmptyState text="Noch keine Zahlen. Erfass ein Zeichen — dann füllt sich das hier." />
      ) : (
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-xs text-[var(--fg-muted)]">Neue Funde je Woche</p>
            <div className="flex h-24 items-end gap-1" role="img" aria-label="Balkendiagramm der Funde je Woche">
              {weekly.map((w, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <span className="tabular text-[0.5625rem] text-[var(--fg-subtle)]">
                    {w.count > 0 ? w.count : ""}
                  </span>
                  <span
                    className="w-full rounded-t bg-[var(--accent)]"
                    style={{ height: `${(w.count / max) * 100}%`, minHeight: w.count > 0 ? 3 : 1 }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[0.5625rem] text-[var(--fg-subtle)]">
              <span>{weekly[0]?.label}</span>
              <span>{weekly[weekly.length - 1]?.label}</span>
            </div>
          </div>

          {rarest ? (
            <div>
              <p className="mb-2 text-xs text-[var(--fg-muted)]">Seltenster Fund</p>
              <div className="flex items-center gap-3">
                <Plate code={rarest.code} country={rarest.country} size="md" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{rarest.authority}</p>
                  <p className="text-xs text-[var(--fg-muted)]">{rarest.points} von 10 Punkten</p>
                </div>
              </div>
            </div>
          ) : null}

          <div>
            <p className="mb-2 text-xs text-[var(--fg-muted)]">Verteilung nach Region</p>
            <ul className="space-y-1.5">
              {stats.regions
                .filter((r) => r.collected > 0)
                .sort((a, b) => b.collected - a.collected)
                .slice(0, 6)
                .map((r) => (
                  <li key={r.regionId} className="flex items-center gap-2">
                    <span className="w-28 shrink-0 truncate text-xs">{r.name}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-sunken)]">
                      <span
                        className="block h-full rounded-full bg-[var(--accent)]"
                        style={{ width: `${(r.collected / Math.max(1, stats.regions[0]?.total ?? 1)) * 100}%` }}
                      />
                    </span>
                    <span className="tabular w-8 shrink-0 text-right text-xs text-[var(--fg-muted)]">
                      {r.collected}
                    </span>
                  </li>
                ))}
            </ul>
          </div>

          {finishedTrips.length > 0 ? (
            <div>
              <p className="mb-2 text-xs text-[var(--fg-muted)]">Fahrten</p>
              <ul className="space-y-2">
                {finishedTrips.slice(0, 5).map((trip) => {
                  const found = sightings.filter((s) => s.tripId === trip.id);
                  const fresh = found.filter((s) => s.seenCount === 1).length;
                  return (
                    <li key={trip.id} className="rounded-[var(--radius-card)] bg-[var(--bg-sunken)] p-3">
                      <p className="truncate text-sm font-medium">{trip.title}</p>
                      <p className="tabular text-xs text-[var(--fg-muted)]">
                        {formatDate(trip.startedAt)} · {found.length} Funde, {fresh} neu ·{" "}
                        {trip.endedAt ? formatDuration(trip.startedAt, trip.endedAt) : "läuft"}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </div>
      )}
    </Card>
  );
}
