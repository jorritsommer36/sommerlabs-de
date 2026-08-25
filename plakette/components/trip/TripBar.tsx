"use client";

/**
 * Reise-Modus (F-11). Eine laufende Fahrt zählt ihre Funde mit; am Ende
 * gibt es eine Zusammenfassung.
 */
import { useState } from "react";
import { Flag, Route } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { useActiveTrip, useReference, useSightings } from "@/lib/collection/store";
import { endTrip, startTrip } from "@/lib/collection/actions";
import { formatDuration } from "@/lib/ui/format";
import { useSnackbar } from "@/components/ui/Snackbar";

export function TripBar() {
  const trip = useActiveTrip();
  const sightings = useSightings();
  const { data: reference } = useReference();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const snackbar = useSnackbar();

  if (trip === undefined) return null;

  const tripSightings = (sightings ?? []).filter((s) => s.tripId === trip?.id);
  const newOnTrip = tripSightings.filter((s) => s.seenCount === 1).length;
  const best = tripSightings
    .map((s) => reference?.byId.get(s.plateCodeId))
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .sort((a, b) => b.points - a.points)[0];

  if (!trip) {
    return (
      <>
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          className="flex min-h-14 w-full items-center gap-3 rounded-[var(--radius-card)] border border-dashed border-[var(--border)] p-3 text-left"
        >
          <Route size={18} className="shrink-0 text-[var(--fg-subtle)]" aria-hidden />
          <span className="flex-1 text-sm text-[var(--fg-muted)]">Fahrt starten</span>
        </button>
        <TripDialog open={dialogOpen} onOpenChange={setDialogOpen} title={title} setTitle={setTitle} />
      </>
    );
  }

  return (
    <Card className="border-[var(--accent)]/35">
      <div className="flex items-center gap-3">
        <Route size={20} className="shrink-0 text-[var(--accent)]" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{trip.title}</p>
          <p className="tabular text-xs text-[var(--fg-muted)]">
            {tripSightings.length} Funde · {newOnTrip} neu ·{" "}
            {formatDuration(trip.startedAt, new Date().toISOString())}
            {best ? ` · bester Fund: ${best.code}` : ""}
          </p>
        </div>
        <Button
          onClick={async () => {
            await endTrip(trip.id);
            snackbar.show({
              text: `${trip.title}: ${tripSightings.length} Funde, ${newOnTrip} neu${best ? `, bester Fund: ${best.code}` : ""}`,
              tone: "success",
            });
          }}
          className="shrink-0"
        >
          <Flag size={16} aria-hidden />
          Beenden
        </Button>
      </div>
    </Card>
  );
}

function TripDialog({
  open,
  onOpenChange,
  title,
  setTitle,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  setTitle: (v: string) => void;
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Fahrt starten"
      description="Funde während der Fahrt werden getrennt gezählt."
      footer={
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          onClick={async () => {
            await startTrip(title);
            setTitle("");
            onOpenChange(false);
          }}
        >
          Starten
        </Button>
      }
    >
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Titel</span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Hamburg → München"
          maxLength={60}
          className="w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-sunken)] px-3 py-3 outline-none focus-visible:border-[var(--accent)]"
        />
      </label>
    </Sheet>
  );
}
