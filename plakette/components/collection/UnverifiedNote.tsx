"use client";

/**
 * Hinweis auf einen ungeprüften Datensatz.
 *
 * Erscheint überall dort, wo Zeichen eines Landes auftauchen, dessen
 * Zuordnungen nicht aus einer belegten Quelle stammen. Ein ungeprüfter
 * Datensatz darf nicht wie ein amtlicher aussehen — deshalb steht der Hinweis
 * dort, wo die Zeichen stehen, und nicht nur auf einer Unterseite.
 */
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/ui/cn";

export function UnverifiedNote({
  country,
  className,
  compact = false,
}: {
  country: string;
  className?: string;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <p
        className={cn(
          "flex items-center gap-1.5 text-[0.6875rem] text-[var(--color-badge-orange)]",
          className,
        )}
      >
        <AlertTriangle size={12} aria-hidden className="shrink-0" />
        Zuordnungen noch nicht amtlich geprüft
      </p>
    );
  }

  return (
    <div
      className={cn(
        "rounded-[var(--radius-card)] border border-[var(--color-badge-orange)]/40 bg-[var(--color-badge-orange)]/8 p-3",
        className,
      )}
    >
      <p className="flex items-start gap-2 text-sm font-medium">
        <AlertTriangle
          size={16}
          aria-hidden
          className="mt-0.5 shrink-0 text-[var(--color-badge-orange)]"
        />
        {country}: Zuordnungen noch nicht amtlich geprüft
      </p>
      <p className="mt-1.5 pl-6 text-xs leading-relaxed text-[var(--fg-muted)]">
        Die Zeichen und ihre Bezirke stammen nicht aus einer amtlichen Quelle. Einzelne Zuordnungen
        können falsch sein. Sammeln kannst du trotzdem — nur verlass dich nicht darauf, wenn es
        drauf ankommt.
      </p>
      <Link
        href="/datenquellen"
        className="mt-1.5 inline-block pl-6 text-xs font-medium text-[var(--accent)]"
      >
        Woher die Daten stammen
      </Link>
    </div>
  );
}
