"use client";

/**
 * Abzeichen-Auswertung. Bewusst von `useCollectionStats` getrennt: Der Katalog
 * wird nur im Profil gebraucht, und dreißig Regeln je Sammlungsänderung auf
 * jedem Bildschirm auszuwerten wäre Arbeit, die niemand sieht — und Gewicht im
 * Bundle jeder Route.
 */
import { useMemo } from "react";
import { BADGES, type Badge, type BadgeContext, type BadgeProgress } from "./catalog";
import { useCollectionStats, useReference } from "@/lib/collection/store";

export interface EvaluatedBadge {
  badge: Badge;
  progress: BadgeProgress;
}

export function useBadges(): EvaluatedBadge[] {
  const { data: reference } = useReference();
  const stats = useCollectionStats();

  return useMemo(() => {
    if (!reference || !stats.ready) return [];
    const ctx: BadgeContext = {
      reference,
      sightings: stats.sightings,
      byId: new Map(stats.sightings.map((s) => [s.plateCodeId, s])),
      streakCurrent: stats.streak.current,
      streakBest: stats.streak.best,
      tripCounts: stats.tripCounts,
      homeRegionId: stats.homeRegionId,
    };
    return BADGES.map((badge) => ({ badge, progress: badge.evaluate(ctx) }));
  }, [reference, stats]);
}
