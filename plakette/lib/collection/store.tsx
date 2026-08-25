"use client";

/**
 * Anwendungszustand: Referenzdaten (statisch) und Sammlung (Dexie-Live-Query).
 *
 * Bewusst kein Redux und kein Zustand-Ersatz für Serverstate — die Sammlung
 * ist lokaler Zustand, und Dexies Live-Queries liefern die Reaktivität
 * (Abschnitt 3 des Briefings).
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type Sighting, type Trip } from "@/lib/db/local";
import { fetchReference, type ReferenceData } from "@/lib/reference";
import { computeStreak, localDayKey, type StreakResult } from "@/lib/streak";
import { BADGES, type Badge, type BadgeContext, type BadgeProgress } from "@/lib/badges/catalog";
import { useSettings } from "@/lib/settings/use-settings";
import type { Country } from "@/lib/reference/types";

interface ReferenceState {
  data: ReferenceData | null;
  error: string | null;
}

const ReferenceContext = createContext<ReferenceState>({ data: null, error: null });

export function ReferenceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ReferenceState>({ data: null, error: null });

  useEffect(() => {
    const controller = new AbortController();
    fetchReference(controller.signal)
      .then((data) => setState({ data, error: null }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          data: null,
          error: err instanceof Error ? err.message : "Referenzdaten konnten nicht geladen werden.",
        });
      });
    return () => controller.abort();
  }, []);

  return <ReferenceContext.Provider value={state}>{children}</ReferenceContext.Provider>;
}

export function useReference(): ReferenceState {
  return useContext(ReferenceContext);
}

/** Aktive Sichtungen (ohne Papierkorb), live aus IndexedDB. */
export function useSightings(): Sighting[] | undefined {
  return useLiveQuery(() => db().sightings.filter((s) => s.deletedAt === null).toArray(), []);
}

export function useTrashed(): Sighting[] | undefined {
  return useLiveQuery(() => db().sightings.filter((s) => s.deletedAt !== null).toArray(), []);
}

export function useTrips(): Trip[] | undefined {
  return useLiveQuery(
    () => db().trips.filter((t) => t.deletedAt === null).reverse().sortBy("startedAt"),
    [],
  );
}

export function useActiveTrip(): Trip | null | undefined {
  const trips = useTrips();
  if (trips === undefined) return undefined;
  return trips.find((t) => t.endedAt === null) ?? null;
}

export function useOutboxCount(): number {
  return useLiveQuery(() => db().outbox.count(), [], 0);
}

export interface RegionProgress {
  regionId: string;
  name: string;
  country: Country;
  geoRef: string | null;
  total: number;
  collected: number;
  missing: number;
  complete: boolean;
}

export interface CollectionStats {
  ready: boolean;
  total: number;
  points: number;
  perCountry: Record<Country, { total: number; collected: number; points: number }>;
  regions: RegionProgress[];
  /** Regionen mit höchstens drei fehlenden Zeichen (F-06). */
  almostDone: RegionProgress[];
  streak: StreakResult;
  recent: Sighting[];
  badges: { badge: Badge; progress: BadgeProgress }[];
  homeRegionId: string | null;
  /** Aktivste Region der letzten 30 Tage (F-07). */
  activeRegion: RegionProgress | null;
}

const EMPTY_COUNTRY = { total: 0, collected: 0, points: 0 };

export function useCollectionStats(): CollectionStats {
  const { data: reference } = useReference();
  const sightings = useSightings();
  const trips = useTrips();

  return useMemo<CollectionStats>(() => {
    if (!reference || !sightings) {
      return {
        ready: false,
        total: 0,
        points: 0,
        perCountry: { DE: EMPTY_COUNTRY, AT: EMPTY_COUNTRY, IT: EMPTY_COUNTRY },
        regions: [],
        almostDone: [],
        streak: { current: 0, best: 0, jokersUsed: 0, activeToday: false, lastDay: null },
        recent: [],
        badges: [],
        homeRegionId: null,
        activeRegion: null,
      };
    }

    const byId = new Map(sightings.map((s) => [s.plateCodeId, s]));
    const have = new Set(byId.keys());

    let points = 0;
    const perCountry: Record<Country, { total: number; collected: number; points: number }> = {
      DE: { total: 0, collected: 0, points: 0 },
      AT: { total: 0, collected: 0, points: 0 },
      IT: { total: 0, collected: 0, points: 0 },
    };

    for (const country of ["DE", "AT", "IT"] as const) {
      const bundle = reference.bundles[country];
      perCountry[country].total = bundle.codes.length;
      for (const code of bundle.codes) {
        if (have.has(code.id)) {
          perCountry[country].collected += 1;
          perCountry[country].points += code.points;
          points += code.points;
        }
      }
      for (const set of bundle.specialSets) {
        for (const code of set.codes) {
          if (have.has(code.id)) {
            perCountry[country].points += code.points;
            points += code.points;
          }
        }
      }
    }

    const regions: RegionProgress[] = [];
    for (const region of reference.regions.values()) {
      const codes = reference.bundles[region.country].codes.filter((c) => c.regionId === region.id);
      const collected = codes.filter((c) => have.has(c.id)).length;
      regions.push({
        regionId: region.id,
        name: region.name,
        country: region.country,
        geoRef: region.geoRef,
        total: codes.length,
        collected,
        missing: codes.length - collected,
        complete: codes.length > 0 && collected === codes.length,
      });
    }
    regions.sort((a, b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name, "de"));

    const almostDone = regions
      .filter((r) => r.missing > 0 && r.missing <= 3 && r.collected > 0)
      .sort((a, b) => a.missing - b.missing || b.collected - a.collected);

    // Streak: nur Tage mit einem *neuen* Zeichen, also nach firstSeenAt.
    const streak = computeStreak(sightings.map((s) => localDayKey(s.firstSeenAt)));

    const recent = [...sightings]
      .sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt))
      .slice(0, 12);

    // Heimatregion: die mit den meisten Funden.
    let homeRegionId: string | null = null;
    let homeCount = 0;
    const perRegion = new Map<string, number>();
    for (const s of sightings) {
      const entry = reference.byId.get(s.plateCodeId);
      if (!entry?.regionId) continue;
      const n = (perRegion.get(entry.regionId) ?? 0) + 1;
      perRegion.set(entry.regionId, n);
      if (n > homeCount) {
        homeCount = n;
        homeRegionId = entry.regionId;
      }
    }

    // Aktivste Region der letzten 30 Tage.
    const cutoff = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const recentPerRegion = new Map<string, number>();
    for (const s of sightings) {
      if (s.lastSeenAt < cutoff) continue;
      const entry = reference.byId.get(s.plateCodeId);
      if (!entry?.regionId) continue;
      recentPerRegion.set(entry.regionId, (recentPerRegion.get(entry.regionId) ?? 0) + 1);
    }
    let activeRegion: RegionProgress | null = null;
    let activeCount = 0;
    for (const [regionId, n] of recentPerRegion) {
      if (n > activeCount) {
        activeCount = n;
        activeRegion = regions.find((r) => r.regionId === regionId) ?? null;
      }
    }

    const tripCounts = (trips ?? []).map(
      (t) => sightings.filter((s) => s.tripId === t.id).length,
    );

    const ctx: BadgeContext = {
      reference,
      sightings,
      byId,
      streakCurrent: streak.current,
      streakBest: streak.best,
      tripCounts,
      homeRegionId,
    };
    const badges = BADGES.map((badge) => ({ badge, progress: badge.evaluate(ctx) }));

    return {
      ready: true,
      total: sightings.length,
      points,
      perCountry,
      regions,
      almostDone,
      streak,
      recent,
      badges,
      homeRegionId,
      activeRegion,
    };
  }, [reference, sightings, trips]);
}

/** Aktive Länder aus den Einstellungen, in stabiler Reihenfolge. */
export function useActiveCountries(): Country[] {
  const [settings] = useSettings();
  return useMemo(
    () => (["DE", "AT", "IT"] as const).filter((c) => settings.countries.includes(c)),
    [settings.countries],
  );
}
