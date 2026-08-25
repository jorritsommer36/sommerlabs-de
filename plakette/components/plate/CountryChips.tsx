"use client";

/**
 * Länderumschalter (F-03). Sitzt direkt über dem Eingabefeld und bleibt
 * sichtbar — die Vorauswahl ist das zuletzt genutzte Land.
 */
import { cn } from "@/lib/ui/cn";
import { COUNTRY_LABEL, COUNTRY_SIGN, type Country } from "@/lib/reference/types";

export interface CountryChipsProps {
  countries: Country[];
  value: Country;
  onChange: (country: Country) => void;
  /** Länder ohne Datensatz werden gekennzeichnet, aber nicht versteckt. */
  pending?: Country[];
}

export function CountryChips({ countries, value, onChange, pending = [] }: CountryChipsProps) {
  if (countries.length <= 1) return null;
  return (
    <div className="flex gap-2" role="group" aria-label="Land wählen">
      {countries.map((country) => {
        const isPending = pending.includes(country);
        const active = country === value;
        return (
          <button
            key={country}
            type="button"
            onClick={() => onChange(country)}
            aria-pressed={active}
            className={cn(
              "min-h-11 flex-1 rounded-[var(--radius-card)] border px-3 text-sm font-semibold transition-colors",
              active
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                : "border-[var(--border)] bg-[var(--bg-sunken)] text-[var(--fg-muted)]",
            )}
          >
            <span className="mr-1.5 font-mono">{COUNTRY_SIGN[country]}</span>
            {COUNTRY_LABEL[country]}
            {isPending ? <span className="ml-1 opacity-70">·</span> : null}
          </button>
        );
      })}
    </div>
  );
}
