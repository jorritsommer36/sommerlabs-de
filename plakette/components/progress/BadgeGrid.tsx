"use client";

/**
 * Abzeichen-Raster (F-09). Jedes Abzeichen zeigt seinen Fortschritt; ruhende
 * Abzeichen sagen offen, dass die Datenbasis fehlt, statt unerreichbar zu
 * wirken.
 */
import { Seal } from "@/components/plate/Seal";
import { BADGE_TINT_VAR, type Badge, type BadgeProgress } from "@/lib/badges/catalog";
import { cn } from "@/lib/ui/cn";

export function BadgeGrid({ badges }: { badges: { badge: Badge; progress: BadgeProgress }[] }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {badges.map(({ badge, progress }) => (
        <li
          key={badge.id}
          className={cn(
            "flex flex-col items-center gap-1.5 rounded-[var(--radius-card)] border p-3 text-center",
            progress.earned
              ? "border-[var(--border)] bg-[var(--bg-sunken)]"
              : "border-dashed border-[var(--border)]",
          )}
        >
          <Seal
            size={40}
            tint={progress.earned ? BADGE_TINT_VAR[badge.tint] : "var(--fg-subtle)"}
            caption={progress.earned ? undefined : "?"}
            className={cn(!progress.earned && "opacity-45")}
          />
          <span className="text-xs font-semibold leading-tight">{badge.name}</span>
          <span className="text-[0.6875rem] leading-tight text-[var(--fg-muted)]">
            {badge.description}
          </span>
          {progress.pending ? (
            <span className="text-[0.625rem] text-[var(--fg-subtle)]">{progress.label}</span>
          ) : (
            <>
              <span className="tabular text-[0.625rem] text-[var(--fg-subtle)]">{progress.label}</span>
              <span className="h-1 w-full overflow-hidden rounded-full bg-[var(--border)]">
                <span
                  className="block h-full rounded-full"
                  style={{
                    width: `${Math.round(progress.value * 100)}%`,
                    background: progress.earned ? BADGE_TINT_VAR[badge.tint] : "var(--accent)",
                  }}
                />
              </span>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
