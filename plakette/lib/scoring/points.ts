/**
 * Punktesystem (Abschnitt 6.3 des Briefings).
 *
 *   s      = Sichtbarkeitsmaß (Fahrzeugbestand; fehlt er, der Median des Landes)
 *   p_roh  = 10 - 9 * (log10(s) - log10(s_min)) / (log10(s_max) - log10(s_min))
 *   Punkte = clamp(round(p_roh), 1, 10)
 *   Override: status ∈ {expiring, reintroduced} → +1 ; status = historic → 10
 *
 * Wird ausschließlich zur Build-Zeit ausgeführt; die Werte landen fertig im
 * Bundle. Zur Laufzeit findet keine Punktemathematik statt.
 */
import type { PlateStatus } from "@/data/schema";

export function median(values: number[]): number | null {
  const sorted = values.filter((v) => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
  if (sorted.length === 0) return null;
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid]!;
  return (sorted[mid - 1]! + sorted[mid]!) / 2;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export interface ScoreScale {
  min: number;
  max: number;
  fallback: number;
}

export function buildScale(visibilities: (number | null)[]): ScoreScale {
  const present = visibilities.filter((v): v is number => v !== null && v > 0);
  const fallback = median(present) ?? 1;
  if (present.length === 0) return { min: 1, max: 1, fallback };
  return {
    min: Math.min(...present),
    max: Math.max(...present),
    fallback,
  };
}

export function rawPoints(visibility: number | null, scale: ScoreScale): number {
  const s = visibility !== null && visibility > 0 ? visibility : scale.fallback;
  const lo = Math.log10(scale.min);
  const hi = Math.log10(scale.max);
  // Alle Bezirke gleich sichtbar: kein Raritätsgefälle ableitbar → Mittelwert.
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi - lo === 0) return 5;
  return 10 - 9 * ((Math.log10(s) - lo) / (hi - lo));
}

export function pointsFor(
  visibility: number | null,
  status: PlateStatus,
  scale: ScoreScale,
): number {
  if (status === "historic") return 10;
  const base = clamp(Math.round(rawPoints(visibility, scale)), 1, 10);
  if (status === "expiring" || status === "reintroduced") return clamp(base + 1, 1, 10);
  return base;
}
