import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { db, type Sighting } from "@/lib/db/local";
import { importExport, toCsv, type ExportFile } from "@/lib/transfer/export";

function sighting(over: Partial<Sighting> & { plateCodeId: string }): Sighting {
  return {
    firstSeenAt: "2026-03-01T10:00:00.000Z",
    lastSeenAt: "2026-03-01T10:00:00.000Z",
    seenCount: 1,
    note: null,
    lat: null,
    lon: null,
    tripId: null,
    deletedAt: null,
    updatedAt: "2026-03-01T10:00:00.000Z",
    ...over,
  };
}

function file(sightings: Sighting[]): ExportFile {
  return {
    format: "plakette-export",
    version: 1,
    exportedAt: "2026-03-10T00:00:00.000Z",
    sightings,
    trips: [],
    badges: [],
    settings: { countries: ["DE"], handle: null },
  };
}

describe("Import", () => {
  beforeEach(async () => {
    await db().sightings.clear();
    await db().trips.clear();
  });

  it("übernimmt unbekannte Zeichen", async () => {
    const report = await importExport(file([sighting({ plateCodeId: "de-hh" })]));
    expect(report.added).toBe(1);
    expect(await db().sightings.count()).toBe(1);
  });

  it("nimmt beim Erstsehen das frühere Datum", async () => {
    await db().sightings.put(sighting({ plateCodeId: "de-hh", firstSeenAt: "2026-03-01T10:00:00.000Z" }));
    await importExport(file([sighting({ plateCodeId: "de-hh", firstSeenAt: "2026-01-01T10:00:00.000Z" })]));
    const merged = await db().sightings.get("de-hh");
    expect(merged?.firstSeenAt).toBe("2026-01-01T10:00:00.000Z");
  });

  it("summiert die Zähler zweier getrennt geführter Sammlungen", async () => {
    await db().sightings.put(sighting({ plateCodeId: "de-hh", seenCount: 3 }));
    await importExport(file([sighting({ plateCodeId: "de-hh", seenCount: 4 })]));
    expect((await db().sightings.get("de-hh"))?.seenCount).toBe(7);
  });

  it("überschreibt Notizen nicht still, sondern meldet den Konflikt", async () => {
    await db().sightings.put(sighting({ plateCodeId: "de-hh", note: "Autobahn" }));
    const report = await importExport(file([sighting({ plateCodeId: "de-hh", note: "Rastplatz" })]));

    expect(report.conflicts).toHaveLength(1);
    expect(report.conflicts[0]).toMatchObject({
      plateCodeId: "de-hh",
      localNote: "Autobahn",
      incomingNote: "Rastplatz",
    });
    // Die eigene Notiz bleibt stehen.
    expect((await db().sightings.get("de-hh"))?.note).toBe("Autobahn");
  });

  it("übernimmt eine Notiz, wenn lokal keine steht", async () => {
    await db().sightings.put(sighting({ plateCodeId: "de-hh", note: null }));
    const report = await importExport(file([sighting({ plateCodeId: "de-hh", note: "Rastplatz" })]));
    expect(report.conflicts).toHaveLength(0);
    expect((await db().sightings.get("de-hh"))?.note).toBe("Rastplatz");
  });

  it("propagiert eine Löschung von beiden Seiten", async () => {
    await db().sightings.put(sighting({ plateCodeId: "de-hh" }));
    await importExport(
      file([sighting({ plateCodeId: "de-hh", deletedAt: "2026-03-09T00:00:00.000Z" })]),
    );
    expect((await db().sightings.get("de-hh"))?.deletedAt).toBe("2026-03-09T00:00:00.000Z");
  });

  it("weist fremde Dateien zurück", async () => {
    await expect(
      importExport({ format: "etwas-anderes" } as unknown as ExportFile),
    ).rejects.toThrow(/PLAKETTE/);
  });

  it("weist neuere Formatversionen zurück, statt Daten zu verlieren", async () => {
    await expect(importExport({ ...file([]), version: 99 })).rejects.toThrow(/neueren Version/);
  });
});

describe("CSV-Export", () => {
  it("schreibt Kopfzeile und Daten mit Semikolon", () => {
    const csv = toCsv([sighting({ plateCodeId: "de-hh", seenCount: 2 })]);
    const lines = csv.split("\n");
    expect(lines[0]).toContain("unterscheidungszeichen_id");
    expect(lines[1]).toContain("de-hh");
    expect(lines[1]!.split(";")).toHaveLength(6);
  });

  it("maskiert Semikolon und Anführungszeichen in Notizen", () => {
    const csv = toCsv([sighting({ plateCodeId: "de-hh", note: 'A; "B"' })]);
    expect(csv).toContain('"A; ""B"""');
  });
});
