"use client";

/**
 * Der Fortschritt eines Landes auf einen Blick: Prozentwert als Leitzahl,
 * darunter die absoluten Zahlen und jedes Bundesland bzw. jede Regione mit
 * eigenem Prozentwert.
 *
 * Die Prozentzahl steht vor allem anderen, weil sie die Frage beantwortet, die
 * ein Sammler tatsächlich stellt: „Wie weit bin ich?“
 */
import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import { PercentBadge, percent } from "./Percent";
import { ProgressBar } from "./ProgressBar";
import type { RegionProgress } from "@/lib/collection/store";
import { COUNTRY_LABEL, type Country } from "@/lib/reference/types";
import { cn } from "@/lib/ui/cn";

export interface CountryProgressProps {
  country: Country;
  collected: number;
  total: number;
  regions: RegionProgress[];
  /** Regionen einklappen, wenn die Übersicht nur den Kopf zeigen soll. */
  showRegions?: boolean;
  dataPending?: boolean;
}

export function CountryProgress({
  country,
  collected,
  total,
  regions,
  showRegions = true,
  dataPending = false,
}: CountryProgressProps) {
  if (dataPending) {
    return (
      <div className="rounded-[var(--radius-card)] border border-dashed border-[var(--border)] p-4">
        <p className="text-sm font-medium">{COUNTRY_LABEL[country]}</p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
          Datenquelle ausstehend — hier erscheint der Fortschritt, sobald die Zeichen vorliegen.
        </p>
      </div>
    );
  }

  const done = regions.filter((r) => r.complete).length;

  return (
    <div>
      <div className="mb-2 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium">{COUNTRY_LABEL[country]}</p>
          <p className="tabular text-xs text-[var(--fg-muted)]">
            {collected} von {total} Zeichen
            {regions.length > 0 ? ` · ${done} von ${regions.length} Regionen komplett` : ""}
          </p>
        </div>
        <PercentBadge
          collected={collected}
          total={total}
          className="shrink-0 text-3xl font-semibold leading-none"
        />
      </div>

      <ProgressBar collected={collected} total={total} label={COUNTRY_LABEL[country]} />

      {showRegions && regions.length > 0 ? (
        <ul className="mt-3 space-y-0.5">
          {regions.map((region) => (
            <li key={region.regionId}>
              <Link
                href={`/sammlung/${encodeURIComponent(region.regionId)}`}
                className="flex min-h-12 items-center gap-3 rounded-[var(--radius-card)] px-2 active:bg-[var(--bg-sunken)]"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-sm">{region.name}</span>
                    {region.complete ? (
                      <Check
                        size={14}
                        className="shrink-0 text-[var(--color-stamp-green)]"
                        aria-label="komplett"
                      />
                    ) : null}
                  </span>
                  <ProgressBar
                    collected={region.collected}
                    total={region.total}
                    size="sm"
                    className="mt-1"
                    label={region.name}
                  />
                </span>
                <span className="tabular shrink-0 text-right">
                  <span
                    className={cn(
                      "block text-sm font-semibold leading-none",
                      region.complete && "text-[var(--color-stamp-green)]",
                    )}
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {percent(region.collected, region.total)} %
                  </span>
                  <span className="block text-[0.6875rem] leading-tight text-[var(--fg-muted)]">
                    {region.collected}/{region.total}
                  </span>
                </span>
                <ChevronRight size={16} className="shrink-0 text-[var(--fg-subtle)]" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
