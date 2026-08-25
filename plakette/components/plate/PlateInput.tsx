"use client";

/**
 * Das Eingabefeld im Schild-Look (F-01).
 *
 * Die iOS-Fallstricke sind hier alle adressiert: Schriftgröße mindestens
 * 16 px (sonst zoomt Safari), autocapitalize/autocorrect/spellcheck aus,
 * inputMode text. Das eigentliche <input> liegt transparent über dem Schild,
 * damit die Tastatur normal arbeitet und die Optik trotzdem stimmt.
 */
import { forwardRef } from "react";
import { cn } from "@/lib/ui/cn";
import { COUNTRY_SIGN } from "@/lib/reference/types";
import type { Country } from "@/lib/reference/types";

export interface PlateInputProps {
  value: string;
  onValueChange: (value: string) => void;
  country: Country;
  state: "empty" | "unknown" | "exact" | "ambiguous";
  onSubmit?: () => void;
}

export const PlateInput = forwardRef<HTMLInputElement, PlateInputProps>(function PlateInput(
  { value, onValueChange, country, state, onSubmit },
  ref,
) {
  return (
    <div
      className={cn(
        "plate-face relative flex h-24 items-stretch overflow-hidden transition-shadow",
        state === "unknown" &&
          "shadow-[inset_0_0_0_2px_var(--color-stamp-red),0_1px_2px_rgb(0_0_0/0.24)]",
        state === "exact" &&
          "shadow-[inset_0_0_0_2px_var(--color-stamp-green),0_1px_2px_rgb(0_0_0/0.24)]",
      )}
    >
      <span className="eu-band flex w-11 shrink-0 flex-col items-center justify-center" aria-hidden>
        <span className="mb-1 grid grid-cols-4 gap-[2px]">
          {Array.from({ length: 12 }).map((_, i) => (
            <span key={i} className="block size-[3px] rounded-full bg-[var(--color-eu-gold)]" />
          ))}
        </span>
        <span className="text-base font-semibold leading-none">{COUNTRY_SIGN[country]}</span>
      </span>

      <div className="relative flex-1">
        <input
          ref={ref}
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onSubmit?.();
            }
          }}
          type="text"
          inputMode="text"
          autoCapitalize="characters"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="done"
          maxLength={12}
          aria-label="Unterscheidungszeichen eingeben"
          placeholder="HH"
          className={cn(
            "plate-emboss absolute inset-0 w-full bg-transparent text-center outline-none",
            "text-[2.75rem] leading-none text-[var(--plate-text)] placeholder:text-[var(--plate-text)]/25",
            "caret-[var(--color-eu-blue)]",
          )}
        />
      </div>
    </div>
  );
});
