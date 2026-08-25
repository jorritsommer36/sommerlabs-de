"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { Plate } from "@/components/plate/Plate";
import type { AnyCode } from "@/lib/reference";
import type { Sighting } from "@/lib/db/local";
import { formatDate } from "@/lib/ui/format";
import { cn } from "@/lib/ui/cn";

export const PLATE_ROW_HEIGHT = 64;

export function PlateRow({
  entry,
  sighting,
  regionName,
}: {
  entry: AnyCode;
  sighting: Sighting | undefined;
  regionName?: string;
}) {
  const collected = Boolean(sighting);
  return (
    <Link
      href={`/sammlung/zeichen/${encodeURIComponent(entry.id)}`}
      className={cn(
        "flex h-16 items-center gap-3 border-b border-[var(--border)] px-1",
        !collected && "opacity-80",
      )}
    >
      <Plate
        code={entry.code}
        country={entry.country}
        size="sm"
        dim={!collected}
        label={`Kennzeichen ${entry.code.split("").join(" ")}, ${entry.authority}, ${collected ? "gesammelt" : "fehlt"}`}
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm">{entry.authority}</span>
        <span className="block truncate text-xs text-[var(--fg-muted)]">
          {collected && sighting
            ? `seit ${formatDate(sighting.firstSeenAt)}${sighting.seenCount > 1 ? ` · ${sighting.seenCount}×` : ""}`
            : (regionName ?? `${entry.points} Punkte`)}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        <span className="tabular text-xs text-[var(--fg-subtle)]">{entry.points} P</span>
        {collected ? (
          <Check size={16} className="text-[var(--color-stamp-green)]" aria-hidden />
        ) : (
          <span className="block size-4" aria-hidden />
        )}
      </span>
    </Link>
  );
}
