"use client";

import { cn } from "@/lib/ui/cn";
import { percent } from "@/lib/ui/percent";

/**
 * Fortschrittsbalken mit Prozentwert. Der Wert steht als Text daneben, nie nur
 * als Länge — Status wird nicht allein über Form oder Farbe erzählt.
 */
export function ProgressBar({
  collected,
  total,
  label,
  size = "md",
  className,
}: {
  collected: number;
  total: number;
  /** Für Screenreader, wenn der Balken allein steht. */
  label?: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const value = percent(collected, total);
  const complete = total > 0 && collected >= total;

  return (
    <div
      className={cn("overflow-hidden rounded-full bg-[var(--bg-sunken)]", size === "sm" ? "h-1.5" : "h-2.5", className)}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ? `${label}: ${value} Prozent gesammelt` : undefined}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500",
          complete ? "bg-[var(--color-stamp-green)]" : "bg-[var(--accent)]",
        )}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}
