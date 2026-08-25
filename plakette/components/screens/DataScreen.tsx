"use client";

/**
 * Daten (F-17, F-16, Art. 17 und 20 DSGVO).
 *
 * Export und vollständige Löschung sind je zwei Taps entfernt: dieser
 * Bildschirm liegt direkt unter Profil, und beide Aktionen stehen ohne
 * Umweg darauf.
 */
import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Download, RotateCcw, Trash2, Upload } from "lucide-react";
import { Card, CardTitle, EmptyState } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { Plate } from "@/components/plate/Plate";
import { useReference, useTrashed } from "@/lib/collection/store";
import { purge, restore, wipeLocal } from "@/lib/collection/actions";
import { buildExport, download, importExport, toCsv, type MergeReport } from "@/lib/transfer/export";
import { useSnackbar } from "@/components/ui/Snackbar";
import { db } from "@/lib/db/local";
import { formatDate } from "@/lib/ui/format";
import { hasServer, deleteAccount } from "@/lib/sync/client";

export function DataScreen() {
  const trashed = useTrashed();
  const { data: reference } = useReference();
  const snackbar = useSnackbar();
  const fileRef = useRef<HTMLInputElement>(null);
  const [report, setReport] = useState<MergeReport | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [wipeText, setWipeText] = useState("");

  const stamp = () => new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4 px-4 py-4">
      <Link href="/profil" className="inline-flex min-h-11 items-center gap-1 text-sm text-[var(--fg-muted)]">
        <ChevronLeft size={18} aria-hidden />
        Profil
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
        Daten
      </h1>

      <Card>
        <CardTitle>Sichern</CardTitle>
        <p className="mb-3 text-xs leading-relaxed text-[var(--fg-muted)]">
          Der Export ist deine Versicherung gegen Datenverlust — und zugleich die Datenkopie nach
          Art. 20 DSGVO. Die Datei bleibt auf deinem Gerät; es wird nichts hochgeladen.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            onClick={async () => {
              const data = await buildExport();
              download(`plakette-${stamp()}.json`, JSON.stringify(data, null, 2), "application/json");
              snackbar.show({ text: "Export gespeichert.", tone: "success" });
            }}
          >
            <Download size={16} aria-hidden />
            JSON exportieren
          </Button>
          <Button
            onClick={async () => {
              const sightings = await db().sightings.toArray();
              download(`plakette-${stamp()}.csv`, toCsv(sightings), "text/csv");
              snackbar.show({ text: "CSV gespeichert.", tone: "success" });
            }}
          >
            <Download size={16} aria-hidden />
            CSV
          </Button>
          <Button onClick={() => fileRef.current?.click()}>
            <Upload size={16} aria-hidden />
            Importieren
          </Button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              const parsed = JSON.parse(await file.text());
              const result = await importExport(parsed);
              setReport(result);
            } catch (err) {
              snackbar.show({
                text: err instanceof Error ? err.message : "Die Datei konnte nicht gelesen werden.",
                tone: "error",
              });
            }
          }}
        />
      </Card>

      <Card>
        <CardTitle
          action={
            trashed && trashed.length > 0 ? (
              <span className="tabular text-xs text-[var(--fg-muted)]">{trashed.length}</span>
            ) : null
          }
        >
          Papierkorb
        </CardTitle>
        <p className="mb-3 text-xs text-[var(--fg-muted)]">
          Gelöschtes bleibt 30 Tage erhalten und wird danach automatisch entfernt.
        </p>
        {!trashed || trashed.length === 0 ? (
          <EmptyState text="Der Papierkorb ist leer." />
        ) : (
          <ul className="space-y-2">
            {trashed.map((s) => {
              const entry = reference?.byId.get(s.plateCodeId);
              return (
                <li key={s.plateCodeId} className="flex items-center gap-3">
                  {entry ? <Plate code={entry.code} country={entry.country} size="sm" dim /> : null}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{entry?.authority ?? s.plateCodeId}</span>
                    <span className="block text-xs text-[var(--fg-muted)]">
                      gelöscht am {s.deletedAt ? formatDate(s.deletedAt) : "—"}
                    </span>
                  </span>
                  <Button onClick={() => void restore(s.plateCodeId)} className="shrink-0">
                    <RotateCcw size={14} aria-hidden />
                    Zurück
                  </Button>
                  <Button
                    variant="ghost"
                    className="shrink-0 text-[var(--color-stamp-red)]"
                    onClick={() => void purge(s.plateCodeId)}
                    aria-label="Endgültig löschen"
                  >
                    <Trash2 size={14} aria-hidden />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <CardTitle>Alles löschen</CardTitle>
        <p className="mb-3 text-xs leading-relaxed text-[var(--fg-muted)]">
          Alles löschen entfernt deine Sammlung auf diesem Gerät und auf dem Server. Das lässt sich
          nicht rückgängig machen.
        </p>
        <Button variant="danger" className="w-full" onClick={() => setConfirmWipe(true)}>
          <Trash2 size={16} aria-hidden />
          Alles löschen
        </Button>
      </Card>

      <Sheet
        open={report !== null}
        onOpenChange={() => setReport(null)}
        title="Import abgeschlossen"
        footer={
          <Button variant="primary" size="lg" className="w-full" onClick={() => setReport(null)}>
            Verstanden
          </Button>
        }
      >
        {report ? (
          <div className="space-y-3 pb-2 text-sm">
            <ul className="space-y-1">
              <li>{report.added} neu übernommen</li>
              <li>{report.merged} zusammengeführt</li>
              <li>{report.unchanged} unverändert</li>
              {report.tripsAdded > 0 ? <li>{report.tripsAdded} Fahrten übernommen</li> : null}
            </ul>
            {report.conflicts.length > 0 ? (
              <div className="rounded-[var(--radius-card)] border border-[var(--border)] p-3">
                <p className="mb-2 text-sm font-medium">
                  {report.conflicts.length} Notiz-Konflikte — deine bisherige Notiz bleibt stehen
                </p>
                <ul className="space-y-2 text-xs text-[var(--fg-muted)]">
                  {report.conflicts.slice(0, 12).map((c) => {
                    const entry = reference?.byId.get(c.plateCodeId);
                    return (
                      <li key={c.plateCodeId}>
                        <span className="font-mono font-semibold">{entry?.code ?? c.plateCodeId}</span>
                        {": "}
                        „{c.localNote}“ statt „{c.incomingNote}“
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </Sheet>

      <Sheet
        open={confirmWipe}
        onOpenChange={(v) => {
          setConfirmWipe(v);
          if (!v) setWipeText("");
        }}
        title="Wirklich alles löschen?"
        footer={
          <Button
            variant="danger"
            size="lg"
            className="w-full"
            disabled={wipeText.trim().toUpperCase() !== "LÖSCHEN"}
            onClick={async () => {
              await wipeLocal();
              if (hasServer()) await deleteAccount().catch(() => undefined);
              setConfirmWipe(false);
              setWipeText("");
              snackbar.show({ text: "Alles gelöscht.", tone: "error" });
            }}
          >
            Endgültig löschen
          </Button>
        }
      >
        <div className="space-y-3 pb-2">
          <p className="text-sm leading-relaxed">
            Alles löschen entfernt deine Sammlung auf diesem Gerät und auf dem Server. Das lässt sich
            nicht rückgängig machen.
          </p>
          <p className="text-sm text-[var(--fg-muted)]">
            Tipp zur Bestätigung <span className="font-semibold">LÖSCHEN</span> ein.
          </p>
          <input
            value={wipeText}
            onChange={(e) => setWipeText(e.target.value)}
            autoCapitalize="characters"
            autoCorrect="off"
            className="w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-sunken)] px-3 py-3 outline-none focus-visible:border-[var(--color-stamp-red)]"
          />
        </div>
      </Sheet>
    </div>
  );
}
