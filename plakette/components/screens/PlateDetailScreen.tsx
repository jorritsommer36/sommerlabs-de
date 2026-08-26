"use client";

/**
 * Kennzeichen-Detail (F-04): Behörde, Region, Ableitung, Bestand, Punktwert,
 * Status, Karte des Bezirks, Sichtungsdatum, Notiz, Zähler, Löschen.
 *
 * Wo eine Angabe fehlt, sagt die Ansicht das offen — statt eine Lücke mit
 * einer Vermutung zu füllen.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarPlus, ChevronLeft, RotateCw, Trash2 } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Plate } from "@/components/plate/Plate";
import { Seal } from "@/components/plate/Seal";
import { RegionMap } from "@/components/map/RegionMap";
import { PhotoProof } from "@/components/collection/PhotoProof";
import { UnverifiedNote } from "@/components/collection/UnverifiedNote";
import { useReference, useSightings } from "@/lib/collection/store";
import { recordSighting, setNote, softDelete, undoRecord } from "@/lib/collection/actions";
import { useSnackbar } from "@/components/ui/Snackbar";
import { formatDate, formatNumber } from "@/lib/ui/format";
import { feedbackKnown, feedbackNew } from "@/lib/ui/feedback";
import type { PlateStatus } from "@/lib/reference/types";

const STATUS_LABEL: Record<PlateStatus, string> = {
  active: "Aktiv vergeben",
  expiring: "Auslaufend",
  reintroduced: "Wiedereingeführt",
  historic: "Historisch",
};

export function PlateDetailScreen({ codeId }: { codeId: string }) {
  const { data: reference } = useReference();
  const sightings = useSightings();
  const snackbar = useSnackbar();
  const router = useRouter();
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const [backdate, setBackdate] = useState("");

  const entry = reference?.byId.get(codeId);
  const sighting = useMemo(
    () => (sightings ?? []).find((s) => s.plateCodeId === codeId),
    [sightings, codeId],
  );

  if (!reference) return <div className="px-4 py-6 text-sm text-[var(--fg-muted)]">Lädt …</div>;
  if (!entry) {
    return (
      <div className="px-4 py-6">
        <p className="text-sm">Dieses Zeichen gibt es nicht.</p>
      </div>
    );
  }

  const region = entry.regionId ? reference.regions.get(entry.regionId) : null;
  const plate = entry.plate;
  const bundle = reference.bundles[entry.country];

  const record = async (at?: string) => {
    const isNew = !sighting;
    const { previous } = await recordSighting(entry.id, { at });
    if (isNew) feedbackNew();
    else feedbackKnown();
    snackbar.show({
      text: isNew ? `Neu in deiner Sammlung — +${entry.points} Punkte` : `Nochmal gezählt: ${entry.code}`,
      actionLabel: "Rückgängig",
      tone: isNew ? "success" : "neutral",
      onAction: () => void undoRecord(entry.id, previous),
    });
  };

  return (
    <div className="space-y-4 px-4 py-4">
      <Link
        href={region ? `/sammlung/${encodeURIComponent(region.id)}` : "/sammlung"}
        className="inline-flex min-h-11 items-center gap-1 text-sm text-[var(--fg-muted)]"
      >
        <ChevronLeft size={18} aria-hidden />
        {region?.name ?? "Sammlung"}
      </Link>

      <div className="relative flex justify-center py-2">
        <Plate
          code={entry.code}
          country={entry.country}
          size="xl"
          dim={!sighting}
          label={`Kennzeichen ${entry.code.split("").join(" ")}, ${entry.authority}, ${sighting ? "gesammelt" : "fehlt"}`}
        />
        {sighting ? (
          <span className="absolute -right-1 top-0">
            <Seal size={56} caption={new Date(sighting.firstSeenAt).getFullYear().toString().slice(2)} />
          </span>
        ) : null}
      </div>

      <div className="text-center">
        <h1 className="text-xl font-semibold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
          {entry.authority}
        </h1>
        {sighting ? (
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Hast du schon. Zum ersten Mal am {formatDate(sighting.firstSeenAt)}, insgesamt{" "}
            {sighting.seenCount}×.
          </p>
        ) : (
          <p className="mt-1 text-sm text-[var(--fg-muted)]">Fehlt dir noch — {entry.points} Punkte.</p>
        )}
      </div>

      <div className="flex gap-2">
        <Button variant="primary" size="lg" className="flex-1" onClick={() => void record()}>
          {sighting ? (
            <>
              <RotateCw size={18} /> Nochmal gesehen
            </>
          ) : (
            <>Hinzufügen · {entry.points} Punkte</>
          )}
        </Button>
      </div>

      <Card>
        <CardTitle>Stammdaten</CardTitle>
        <dl className="space-y-2.5 text-sm">
          <Row label="Unterscheidungszeichen" value={<span className="font-mono">{entry.code}</span>} />
          <Row label="Behörde" value={entry.authority} />
          {region ? (
            <Row
              label={region.type === "Regione" ? "Regione" : "Bundesland"}
              value={
                <Link href={`/sammlung/${encodeURIComponent(region.id)}`} className="text-[var(--accent)]">
                  {region.name}
                </Link>
              }
            />
          ) : null}
          <Row label="Status" value={STATUS_LABEL[entry.status]} />
          <Row label="Punktwert" value={`${entry.points} von 10`} />
          <Row
            label="Ableitung"
            value={plate?.derivation ?? <Missing>keine belegte Quelle</Missing>}
          />
          <Row
            label="Fahrzeugbestand"
            value={
              plate?.vehicleCount !== null && plate?.vehicleCount !== undefined ? (
                formatNumber(plate.vehicleCount)
              ) : (
                <Missing>keine belegte Quelle</Missing>
              )
            }
          />
          {plate?.population ? (
            <Row label="Einwohner" value={formatNumber(plate.population)} />
          ) : null}
          {plate?.areaKm2 ? (
            <Row label="Fläche" value={`${formatNumber(Math.round(plate.areaKm2))} km²`} />
          ) : null}
          {entry.special ? (
            <Row label="Rechtsgrundlage" value={<span className="text-xs">{entry.special.legalBasis}</span>} />
          ) : null}
          {plate?.notes ? <Row label="Hinweis" value={plate.notes} /> : null}
          {plate && plate.sharedWith.length > 0 ? (
            <Row label="Gleiches Zeichen" value={plate.sharedWith.join(", ")} />
          ) : null}
        </dl>
        {bundle.unverified ? (
          <UnverifiedNote country={bundle.label} className="mt-3" />
        ) : null}
        {bundle.pointsBasis === "population" ? (
          <p className="mt-3 border-t border-[var(--border)] pt-2 text-xs text-[var(--fg-muted)]">
            Der Punktwert beruht auf der Einwohnerzahl. Der Fahrzeugbestand je Zulassungsbezirk liegt
            noch nicht als belegte Quelle vor und wird deshalb nicht geschätzt.
          </p>
        ) : null}
      </Card>

      {region?.geoRef ? (
        <Card>
          <CardTitle>Lage</CardTitle>
          <RegionMap country={entry.country} highlight={region.geoRef} />
          <p className="mt-2 text-xs text-[var(--fg-muted)]">
            Hervorgehoben ist {region.name}. Bezirksgenaue Geometrien liegen noch nicht vor.
          </p>
        </Card>
      ) : null}

      {sighting ? <PhotoProof plateCodeId={entry.id} /> : null}

      {sighting ? (
        <Card>
          <CardTitle>Deine Notiz</CardTitle>
          <textarea
            value={noteDraft ?? sighting.note ?? ""}
            onChange={(e) => setNoteDraft(e.target.value.slice(0, 280))}
            onBlur={() => {
              if (noteDraft !== null) void setNote(entry.id, noteDraft);
            }}
            rows={3}
            maxLength={280}
            placeholder="Wo hast du es gesehen?"
            className="w-full resize-none rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-sunken)] p-3 outline-none focus-visible:border-[var(--accent)]"
          />
          <p className="mt-1 text-right text-xs text-[var(--fg-subtle)]">
            {(noteDraft ?? sighting.note ?? "").length} / 280
          </p>
        </Card>
      ) : null}

      <Card>
        <CardTitle>Nachtragen</CardTitle>
        <p className="mb-2 text-xs text-[var(--fg-muted)]">
          Du hast das Zeichen früher gesehen? Trag das Datum nach.
        </p>
        <div className="flex gap-2">
          <input
            type="date"
            value={backdate}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setBackdate(e.target.value)}
            className="min-h-11 flex-1 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-sunken)] px-3 text-[var(--fg)]"
          />
          <Button
            disabled={!backdate}
            onClick={() => {
              void record(new Date(`${backdate}T12:00:00`).toISOString());
              setBackdate("");
            }}
          >
            <CalendarPlus size={16} aria-hidden />
            Eintragen
          </Button>
        </div>
      </Card>

      {sighting ? (
        <Button
          variant="ghost"
          className="w-full text-[var(--color-stamp-red)]"
          onClick={async () => {
            await softDelete(entry.id);
            snackbar.show({
              text: `${entry.code} in den Papierkorb gelegt — 30 Tage wiederherstellbar.`,
              actionLabel: "Rückgängig",
              onAction: () => void recordSighting(entry.id),
            });
            router.back();
          }}
        >
          <Trash2 size={16} aria-hidden />
          Aus der Sammlung entfernen
        </Button>
      ) : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="shrink-0 text-[var(--fg-muted)]">{label}</dt>
      <dd className="min-w-0 text-right">{value}</dd>
    </div>
  );
}

function Missing({ children }: { children: React.ReactNode }) {
  return <span className="text-[var(--fg-subtle)] italic">{children}</span>;
}
