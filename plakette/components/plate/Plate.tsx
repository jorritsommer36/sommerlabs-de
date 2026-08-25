"use client";

/**
 * Das Kennzeichenschild — das zentrale Objekt der Oberfläche, kein Icon.
 *
 * Die Optik ist rein dekorativ und für Screenreader ausgeblendet; die
 * Bedeutung trägt das aria-label (Abschnitt 17).
 */
import { cn } from "@/lib/ui/cn";
import type { Country } from "@/lib/reference/types";
import { COUNTRY_SIGN } from "@/lib/reference/types";

export type PlateSize = "sm" | "md" | "lg" | "xl";

const SIZES: Record<PlateSize, { box: string; band: string; text: string; sign: string }> = {
  sm: { box: "h-8 min-w-[4.5rem]", band: "w-3.5", text: "text-base", sign: "text-[7px]" },
  md: { box: "h-11 min-w-[6rem]", band: "w-5", text: "text-2xl", sign: "text-[9px]" },
  lg: { box: "h-16 min-w-[9rem]", band: "w-7", text: "text-4xl", sign: "text-xs" },
  xl: { box: "h-24 min-w-[13rem]", band: "w-10", text: "text-6xl", sign: "text-sm" },
};

export interface PlateProps {
  code: string;
  country: Country;
  size?: PlateSize;
  /** Blass darstellen — für noch nicht gesammelte Zeichen. */
  dim?: boolean;
  /** Beschreibung für Screenreader; ohne sie bleibt das Schild dekorativ. */
  label?: string;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Die Sterne des EU-Feldes als schlichter Kranz. Bewusst abstrahiert und
 * klein — bei Schildgrößen unter 3 rem wären zwölf Sterne nur Grieß.
 */
function Stars({ compact }: { compact: boolean }) {
  if (compact) return <span className="mb-0.5 block h-1 w-1 rounded-full bg-[var(--color-eu-gold)]" />;
  return (
    <span className="mb-0.5 grid grid-cols-3 gap-[1px]" aria-hidden="true">
      {Array.from({ length: 6 }).map((_, i) => (
        <span key={i} className="block h-[2px] w-[2px] rounded-full bg-[var(--color-eu-gold)]" />
      ))}
    </span>
  );
}

export function Plate({
  code,
  country,
  size = "md",
  dim = false,
  label,
  className,
  children,
}: PlateProps) {
  const s = SIZES[size];
  return (
    <span
      className={cn(
        "plate-face relative inline-flex select-none items-stretch overflow-hidden",
        s.box,
        dim && "plate-dim",
        className,
      )}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <span
        className={cn(
          "eu-band flex shrink-0 flex-col items-center justify-center gap-0",
          s.band,
        )}
      >
        <Stars compact={size === "sm"} />
        <span className={cn("font-semibold leading-none tracking-tight", s.sign)}>
          {COUNTRY_SIGN[country]}
        </span>
      </span>
      <span
        className={cn(
          "plate-emboss flex flex-1 items-center justify-center px-2 leading-none",
          s.text,
        )}
      >
        {code}
      </span>
      {children}
    </span>
  );
}
