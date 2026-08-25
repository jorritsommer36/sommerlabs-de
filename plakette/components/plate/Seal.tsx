"use client";

/**
 * Die Zulassungssiegel-Plakette — das Signature-Element (Abschnitt 14).
 *
 * Ein neu erfasstes Zeichen wird nicht abgehakt, es bekommt das Siegel
 * aufgestempelt. Die Gestaltung bleibt bewusst abstrakt: keine Andeutung
 * realer Wappen, um Wappenrechte nicht zu berühren (Annahme A-8).
 */
import { cn } from "@/lib/ui/cn";

export interface SealProps {
  /** Kantenlänge in Pixeln. */
  size?: number;
  /** Stempelanimation abspielen. */
  animate?: boolean;
  /** Farbe des Siegelrings. */
  tint?: string;
  className?: string;
  /** Kurzer Text im Ring, etwa das Jahr. */
  caption?: string;
}

export function Seal({
  size = 44,
  animate = false,
  tint = "var(--color-stamp-green)",
  className,
  caption,
}: SealProps) {
  return (
    <span
      className={cn("pointer-events-none inline-block", animate && "anim-stamp", className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" width={size} height={size}>
        <circle cx="24" cy="24" r="22" fill="none" stroke={tint} strokeWidth="3" />
        <circle cx="24" cy="24" r="17.5" fill="none" stroke={tint} strokeWidth="1" opacity="0.7" />
        {/* Zwölf Kerben wie am gestanzten Plakettenrand */}
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i * Math.PI * 2) / 12;
          const x1 = 24 + Math.cos(a) * 18.5;
          const y1 = 24 + Math.sin(a) * 18.5;
          const x2 = 24 + Math.cos(a) * 21;
          const y2 = 24 + Math.sin(a) * 21;
          return (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={tint} strokeWidth="1.6" opacity="0.85" />
          );
        })}
        {caption ? (
          <text
            x="24"
            y="28.5"
            textAnchor="middle"
            fontSize="13"
            fontWeight="700"
            fill={tint}
            fontFamily="var(--font-display)"
          >
            {caption}
          </text>
        ) : (
          <path
            d="M15.5 24.5 L21.5 30.5 L33 18"
            fill="none"
            stroke={tint}
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </span>
  );
}
