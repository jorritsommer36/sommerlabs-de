"use client";

import { percent } from "@/lib/ui/percent";

export { percent, formatPercent } from "@/lib/ui/percent";

/** Große Leitzahl, etwa über einer Länderübersicht. */
export function PercentBadge({
  collected,
  total,
  className,
}: {
  collected: number;
  total: number;
  className?: string;
}) {
  return (
    <span
      className={className}
      style={{ fontFamily: "var(--font-display)", fontVariantNumeric: "tabular-nums" }}
    >
      {percent(collected, total)}
      <span className="text-[0.6em] font-medium"> %</span>
    </span>
  );
}
