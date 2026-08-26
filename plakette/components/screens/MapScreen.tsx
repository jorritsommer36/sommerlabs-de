"use client";

/**
 * Karte (F-10): je Land eine Choroplethen-Ansicht plus eine internationale
 * Übersicht über alle aktiven Länder.
 */
import { useState } from "react";
import { Card, CardTitle } from "@/components/ui/Card";
import { Choropleth } from "@/components/map/Choropleth";
import { useActiveCountries, useCollectionStats, useReference } from "@/lib/collection/store";
import { COUNTRY_LABEL, type Country } from "@/lib/reference/types";
import { cn } from "@/lib/ui/cn";
import { percent } from "@/components/progress/Percent";

type View = Country | "INT";

export function MapScreen() {
  const { data: reference } = useReference();
  const stats = useCollectionStats();
  const countries = useActiveCountries();
  const [view, setView] = useState<View>(countries[0] ?? "DE");

  if (!reference || !stats.ready) {
    return <div className="px-4 py-6 text-sm text-[var(--fg-muted)]">Lädt …</div>;
  }

  const views: View[] = countries.length > 1 ? [...countries, "INT"] : countries;
  const current = views.includes(view) ? view : (views[0] ?? "DE");

  return (
    <div className="space-y-4 px-4 py-4">
      <h1 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
        Karte
      </h1>

      {views.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto" role="tablist" aria-label="Kartenansicht">
          {views.map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={current === v}
              onClick={() => setView(v)}
              className={cn(
                "min-h-11 shrink-0 rounded-full border px-4 text-sm",
                current === v
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                  : "border-[var(--border)] bg-[var(--bg-sunken)] text-[var(--fg-muted)]",
              )}
            >
              {v === "INT" ? "International" : COUNTRY_LABEL[v]}
            </button>
          ))}
        </div>
      ) : null}

      {current === "INT" ? (
        <div className="space-y-4">
          {countries.map((country) => (
            <Card key={country}>
              <CardTitle
                action={
                  <span className="tabular text-xs text-[var(--fg-muted)]">
                    {percent(stats.perCountry[country].collected, stats.perCountry[country].total)} %
                    {" · "}
                    {stats.perCountry[country].collected} / {stats.perCountry[country].total}
                  </span>
                }
              >
                {COUNTRY_LABEL[country]}
              </CardTitle>
              {reference.bundles[country].dataPending ? (
                <p className="text-xs text-[var(--fg-muted)]">Datenquelle ausstehend.</p>
              ) : (
                <Choropleth
                  country={country}
                  regions={stats.regions.filter((r) => r.country === country)}
                />
              )}
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardTitle
            action={
              <span className="tabular text-xs text-[var(--fg-muted)]">
                {percent(stats.perCountry[current].collected, stats.perCountry[current].total)} %
                {" · "}
                {stats.perCountry[current].collected} / {stats.perCountry[current].total}
              </span>
            }
          >
            {COUNTRY_LABEL[current]}
          </CardTitle>
          {reference.bundles[current].dataPending ? (
            <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
              Datenquelle ausstehend — die Karte zeigt die Bundesländer, sobald die Zeichen
              vorliegen.
            </p>
          ) : (
            <Choropleth
              country={current}
              regions={stats.regions.filter((r) => r.country === current)}
            />
          )}
        </Card>
      )}

      <p className="px-1 text-xs leading-relaxed text-[var(--fg-muted)]">
        Kartenflächen: svg-maps, CC BY 4.0. Die Karte arbeitet auf Bundesland- bzw. Regionsebene und
        funktioniert vollständig ohne Netz. Bezirksgenaue Geometrien (BKG VG250) sind noch nicht
        eingebunden.
      </p>
    </div>
  );
}
