"use client";

/**
 * Kleine Übersichtskarte: hebt eine Region hervor. Rein aus den lokalen
 * Geometrie-Bundles — kein Kartendienst, kein Netz nötig.
 */
import { useEffect, useState } from "react";
import { fetchGeo } from "@/lib/reference";
import type { Country, GeoBundle } from "@/lib/reference/types";

const cache = new Map<Country, GeoBundle>();

export function useGeo(country: Country): GeoBundle | null {
  const [geo, setGeo] = useState<GeoBundle | null>(cache.get(country) ?? null);
  useEffect(() => {
    const cached = cache.get(country);
    if (cached) {
      setGeo(cached);
      return;
    }
    const controller = new AbortController();
    fetchGeo(country, controller.signal)
      .then((data) => {
        cache.set(country, data);
        if (!controller.signal.aborted) setGeo(data);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [country]);
  return geo;
}

export function RegionMap({ country, highlight }: { country: Country; highlight: string }) {
  const geo = useGeo(country);
  if (!geo) return <div className="h-40 rounded-[var(--radius-card)] bg-[var(--bg-sunken)]" />;

  return (
    <svg
      viewBox={geo.viewBox}
      className="h-40 w-full"
      role="img"
      aria-label={`Lage von ${geo.areas.find((a) => a.id === highlight)?.name ?? highlight}`}
    >
      {geo.areas.map((area) => (
        <path
          key={area.id}
          d={area.d}
          fill={area.id === highlight ? "var(--accent)" : "var(--bg-sunken)"}
          stroke="var(--border-strong)"
          strokeWidth="0.7"
        />
      ))}
    </svg>
  );
}
