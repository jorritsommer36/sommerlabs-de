"use client";

/**
 * Export und Import (F-17). Die Versicherung gegen Datenverlust — und die
 * technische Umsetzung des Rechts auf Datenübertragbarkeit (Art. 20 DSGVO).
 *
 * Der Import überschreibt nichts still: Er führt zusammen und meldet, was
 * dabei zusammengeführt wurde.
 */
import { db, nowIso, type Sighting, type Trip } from "@/lib/db/local";
import { getSettings } from "@/lib/settings";

export const EXPORT_VERSION = 1;

export interface ExportFile {
  format: "plakette-export";
  version: number;
  exportedAt: string;
  sightings: Sighting[];
  trips: Trip[];
  badges: { badgeId: string; earnedAt: string }[];
  settings: {
    countries: string[];
    handle: string | null;
  };
}

export async function buildExport(): Promise<ExportFile> {
  const database = db();
  const [sightings, trips, badges] = await Promise.all([
    database.sightings.toArray(),
    database.trips.toArray(),
    database.badges.toArray(),
  ]);
  const settings = getSettings();
  return {
    format: "plakette-export",
    version: EXPORT_VERSION,
    exportedAt: nowIso(),
    sightings,
    trips,
    badges,
    settings: { countries: settings.countries, handle: settings.handle },
  };
}

export function toCsv(sightings: Sighting[]): string {
  const header = [
    "unterscheidungszeichen_id",
    "erstmals_gesehen",
    "zuletzt_gesehen",
    "anzahl",
    "notiz",
    "geloescht_am",
  ];
  const escape = (value: string | number | null) => {
    if (value === null) return "";
    const s = String(value);
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = sightings.map((s) =>
    [s.plateCodeId, s.firstSeenAt, s.lastSeenAt, s.seenCount, s.note, s.deletedAt]
      .map(escape)
      .join(";"),
  );
  return [header.join(";"), ...rows].join("\n");
}

export interface MergeReport {
  added: number;
  merged: number;
  unchanged: number;
  /** Einträge, bei denen beide Seiten eine abweichende Notiz tragen. */
  conflicts: { plateCodeId: string; localNote: string; incomingNote: string }[];
  tripsAdded: number;
}

/**
 * Zusammenführung nach denselben Feldregeln wie der Sync (Abschnitt 13 Nr. 4):
 * frühestes Sehen gewinnt, Zähler werden summiert (anders als beim Sync — hier
 * sind es zwei getrennt geführte Sammlungen, keine Kopien derselben), Notizen
 * werden bei Abweichung gemeldet statt still überschrieben.
 */
export async function importExport(file: ExportFile): Promise<MergeReport> {
  if (file.format !== "plakette-export") {
    throw new Error("Kein PLAKETTE-Export.");
  }
  if (file.version > EXPORT_VERSION) {
    throw new Error(
      `Diese Datei stammt aus einer neueren Version (${file.version}). Bitte die App aktualisieren.`,
    );
  }

  const report: MergeReport = { added: 0, merged: 0, unchanged: 0, conflicts: [], tripsAdded: 0 };
  const database = db();

  await database.transaction("rw", database.sightings, database.trips, database.badges, async () => {
    for (const incoming of file.sightings) {
      const local = await database.sightings.get(incoming.plateCodeId);
      if (!local) {
        await database.sightings.put({ ...incoming, updatedAt: nowIso() });
        report.added += 1;
        continue;
      }

      const firstSeenAt = local.firstSeenAt < incoming.firstSeenAt ? local.firstSeenAt : incoming.firstSeenAt;
      const lastSeenAt = local.lastSeenAt > incoming.lastSeenAt ? local.lastSeenAt : incoming.lastSeenAt;
      const seenCount = local.seenCount + incoming.seenCount;
      const deletedAt = local.deletedAt ?? incoming.deletedAt;

      let note = local.note ?? incoming.note;
      if (local.note && incoming.note && local.note !== incoming.note) {
        report.conflicts.push({
          plateCodeId: incoming.plateCodeId,
          localNote: local.note,
          incomingNote: incoming.note,
        });
        note = local.note;
      }

      const changed =
        firstSeenAt !== local.firstSeenAt ||
        lastSeenAt !== local.lastSeenAt ||
        seenCount !== local.seenCount ||
        deletedAt !== local.deletedAt;

      await database.sightings.put({
        ...local,
        firstSeenAt,
        lastSeenAt,
        seenCount,
        note,
        deletedAt,
        updatedAt: nowIso(),
      });

      if (changed) report.merged += 1;
      else report.unchanged += 1;
    }

    for (const trip of file.trips ?? []) {
      const local = await database.trips.get(trip.id);
      if (!local) {
        await database.trips.put(trip);
        report.tripsAdded += 1;
      }
    }

    for (const badge of file.badges ?? []) {
      const local = await database.badges.get(badge.badgeId);
      if (!local || badge.earnedAt < local.earnedAt) await database.badges.put(badge);
    }
  });

  return report;
}

/** Löst einen Download aus, ohne die Datei irgendwo hochzuladen. */
export function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
