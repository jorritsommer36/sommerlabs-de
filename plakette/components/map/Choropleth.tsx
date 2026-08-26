"use client";

/**
 * Choroplethen-Karte (F-10). Gesammelte Regionen werden nach Sammelquote
 * eingefärbt, fehlende bleiben blass. Tap auf eine Fläche führt in die
 * Regionsliste.
 *
 * Die Karte arbeitet auf den lokal ausgelieferten Geometrien; sie erscheint
 * damit auch ohne Netz sofort und nie als Fehler (Annahme A-4).
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import { useGeo } from "./RegionMap";
import type { Country } from "@/lib/reference/types";
import type { RegionProgress } from "@/lib/collection/store";
import { cn } from "@/lib/ui/cn";
import { percent } from "@/components/progress/Percent";
import { ProgressBar } from "@/components/progress/ProgressBar";

export interface ChoroplethProps {
  country: Country;
  regions: RegionProgress[];
  className?: string;
}

/** Fünf Stufen — genug Unterscheidung, ohne den Blick zu zerlegen. */
function tintFor(ratio: number): string {
  if (ratio <= 0) return "var(--bg-sunken)";
  if (ratio >= 1) return "var(--color-stamp-green)";
  if (ratio < 0.25) return "color-mix(in oklab, var(--accent) 22%, var(--bg-sunken))";
  if (ratio < 0.5) return "color-mix(in oklab, var(--accent) 42%, var(--bg-sunken))";
  if (ratio < 0.75) return "color-mix(in oklab, var(--accent) 64%, var(--bg-sunken))";
  return "color-mix(in oklab, var(--accent) 85%, var(--bg-sunken))";
}

export function Choropleth({ country, regions, className }: ChoroplethProps) {
  const geo = useGeo(country);
  const [selected, setSelected] = useState<string | null>(null);

  const byGeoRef = useMemo(() => {
    const map = new Map<string, RegionProgress>();
    for (const r of regions) if (r.geoRef) map.set(r.geoRef, r);
    return map;
  }, [regions]);

  if (!geo) {
    return (
      <div className={cn("grid h-64 place-items-center rounded-[var(--radius-card)] bg-[var(--bg-sunken)]", className)}>
        <span className="text-sm text-[var(--fg-muted)]">Karte wird geladen …</span>
      </div>
    );
  }

  const active = selected ? byGeoRef.get(selected) : null;

  return (
    <div className={className}>
      <svg viewBox={geo.viewBox} className="w-full" role="group" aria-label={`Karte ${country}`}>
        {geo.areas.map((area) => {
          const region = byGeoRef.get(area.id);
          const ratio = region && region.total > 0 ? region.collected / region.total : 0;
          const label = region
            ? `${region.name}: ${percent(region.collected, region.total)} Prozent gesammelt, ${region.collected} von ${region.total}`
            : area.name;
          return (
            <path
              key={area.id}
              d={area.d}
              fill={tintFor(ratio)}
              stroke={selected === area.id ? "var(--fg)" : "var(--border-strong)"}
              strokeWidth={selected === area.id ? 2 : 0.8}
              tabIndex={region ? 0 : -1}
              role={region ? "button" : undefined}
              aria-label={label}
              className={cn(region && "cursor-pointer outline-none")}
              onClick={() => region && setSelected(area.id === selected ? null : area.id)}
              onKeyDown={(e) => {
                if (region && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  setSelected(area.id === selected ? null : area.id);
                }
              }}
            />
          );
        })}
      </svg>

      {active ? (
        <Link
          href={`/sammlung/${encodeURIComponent(active.regionId)}`}
          className="mt-3 flex items-center gap-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-sunken)] p-3"
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{active.name}</span>
            <span className="tabular block text-xs text-[var(--fg-muted)]">
              {active.collected} von {active.total}
              {active.missing > 0 ? ` · noch ${active.missing} offen` : " · abgeschlossen"}
            </span>
            <ProgressBar
              collected={active.collected}
              total={active.total}
              size="sm"
              className="mt-1.5"
              label={active.name}
            />
          </span>
          <span
            className="tabular shrink-0 text-xl font-semibold"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {percent(active.collected, active.total)} %
          </span>
        </Link>
      ) : (
        <p className="mt-3 text-center text-xs text-[var(--fg-muted)]">
          Tipp auf eine Fläche, um die Region zu öffnen.
        </p>
      )}

      <Legend />
    </div>
  );
}

function Legend() {
  const steps = [0, 0.2, 0.4, 0.6, 0.85, 1];
  return (
    <div className="mt-3 flex items-center justify-center gap-2 text-[0.6875rem] text-[var(--fg-muted)]">
      <span>nichts</span>
      <span className="flex overflow-hidden rounded-full border border-[var(--border)]">
        {steps.map((s) => (
          <span key={s} className="block h-3 w-6" style={{ background: tintFor(s) }} />
        ))}
      </span>
      <span>komplett</span>
    </div>
  );
}
