"use client";

import { cn } from "@/lib/ui/cn";

export interface ProgressRingProps {
  value: number;
  total: number;
  label: string;
  sublabel?: string;
  size?: number;
  tint?: string;
  className?: string;
}

/** Fortschrittsring (F-07). Der Wert steht auch als Text da — Status nie nur über Farbe. */
export function ProgressRing({
  value,
  total,
  label,
  sublabel,
  size = 96,
  tint = "var(--accent)",
  className,
}: ProgressRingProps) {
  const ratio = total > 0 ? Math.min(1, value / total) : 0;
  const stroke = Math.max(6, Math.round(size * 0.09));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className={cn("flex flex-col items-center gap-1.5", className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} aria-hidden className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--border)"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={tint}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - ratio)}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="tabular text-xl font-semibold leading-none"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {value}
          </span>
          <span className="tabular text-[0.6875rem] leading-none text-[var(--fg-muted)]">
            von {total}
          </span>
        </div>
      </div>
      <span className="text-sm font-medium">{label}</span>
      {sublabel ? <span className="text-xs text-[var(--fg-muted)]">{sublabel}</span> : null}
    </div>
  );
}
