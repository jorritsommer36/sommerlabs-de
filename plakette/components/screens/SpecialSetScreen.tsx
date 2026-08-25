"use client";

/**
 * Sonderkennzeichen einer Kategorie (F-12). Getrennt von der Bezirksquote,
 * jede Kategorie mit ihrer Rechtsgrundlage.
 */
import { useMemo } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Card, CardTitle, EmptyState } from "@/components/ui/Card";
import { PlateRow } from "@/components/collection/PlateRow";
import { useReference, useSightings } from "@/lib/collection/store";

export function SpecialSetScreen({ setId }: { setId: string }) {
  const { data: reference } = useReference();
  const sightings = useSightings();
  const seen = useMemo(() => new Map((sightings ?? []).map((s) => [s.plateCodeId, s])), [sightings]);

  const set = useMemo(() => {
    if (!reference) return null;
    for (const country of ["DE", "AT", "IT"] as const) {
      const found = reference.bundles[country].specialSets.find((s) => s.id === setId);
      if (found) return found;
    }
    return null;
  }, [reference, setId]);

  if (!reference) return <div className="px-4 py-6 text-sm text-[var(--fg-muted)]">Lädt …</div>;
  if (!set) {
    return (
      <div className="px-4 py-6">
        <EmptyState text="Diese Kategorie gibt es nicht." />
      </div>
    );
  }

  const collected = set.codes.filter((c) => seen.has(c.id)).length;

  return (
    <div className="px-4 py-4">
      <Link href="/sammlung" className="mb-2 inline-flex min-h-11 items-center gap-1 text-sm text-[var(--fg-muted)]">
        <ChevronLeft size={18} aria-hidden />
        Sammlung
      </Link>

      <header className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
          {set.label}
        </h1>
        <p className="tabular text-sm text-[var(--fg-muted)]">
          {collected} von {set.codes.length} gesammelt
        </p>
      </header>

      <Card className="mb-4">
        <CardTitle>Rechtsgrundlage</CardTitle>
        <p className="text-xs leading-relaxed text-[var(--fg-muted)]">{set.legalBasis}</p>
        {set.kind === "type" ? (
          <p className="mt-2 text-xs leading-relaxed text-[var(--fg-muted)]">
            Diese Einträge sind Kennzeichenarten, keine Unterscheidungszeichen — sie erscheinen als
            amtlicher Zusatz oder als besondere Ausführung des Schildes.
          </p>
        ) : null}
      </Card>

      <div>
        {set.codes.map((code) => {
          const entry = reference.byId.get(code.id);
          if (!entry) return null;
          return (
            <PlateRow key={code.id} entry={entry} sighting={seen.get(code.id)} regionName={set.label} />
          );
        })}
      </div>
    </div>
  );
}
