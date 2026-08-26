import { describe, expect, it } from "vitest";
import { mergeAll, mergeSighting, type MergeableSighting } from "@/lib/sync/merge";

const base: MergeableSighting = {
  plateCodeId: "de-hh",
  firstSeenAt: "2026-03-01T10:00:00.000Z",
  lastSeenAt: "2026-03-05T10:00:00.000Z",
  seenCount: 3,
  note: "Autobahn",
  lat: null,
  lon: null,
  tripId: null,
  deletedAt: null,
  updatedAt: "2026-03-05T10:00:00.000Z",
};

describe("mergeSighting", () => {
  it("nimmt beim Erstsehen das frühere Datum", () => {
    const incoming = { ...base, firstSeenAt: "2026-02-01T08:00:00.000Z" };
    expect(mergeSighting(base, incoming).firstSeenAt).toBe("2026-02-01T08:00:00.000Z");
    expect(mergeSighting(incoming, base).firstSeenAt).toBe("2026-02-01T08:00:00.000Z");
  });

  it("nimmt beim Zuletztsehen das spätere Datum", () => {
    const incoming = { ...base, lastSeenAt: "2026-04-01T08:00:00.000Z" };
    expect(mergeSighting(base, incoming).lastSeenAt).toBe("2026-04-01T08:00:00.000Z");
  });

  it("nimmt beim Zähler das Maximum, summiert nicht", () => {
    const incoming = { ...base, seenCount: 7 };
    expect(mergeSighting(base, incoming).seenCount).toBe(7);
    expect(mergeSighting(incoming, base).seenCount).toBe(7);
  });

  it("löst Notizen per Last-Write-Wins auf", () => {
    const newer = { ...base, note: "Rastplatz", updatedAt: "2026-03-06T10:00:00.000Z" };
    expect(mergeSighting(base, newer).note).toBe("Rastplatz");
    expect(mergeSighting(newer, base).note).toBe("Rastplatz");
  });

  it("lässt die Löschung gewinnen, egal von welcher Seite", () => {
    const deleted = { ...base, deletedAt: "2026-03-07T10:00:00.000Z" };
    expect(mergeSighting(base, deleted).deletedAt).toBe("2026-03-07T10:00:00.000Z");
    expect(mergeSighting(deleted, base).deletedAt).toBe("2026-03-07T10:00:00.000Z");
  });

  it("ist unabhängig von der Reihenfolge", () => {
    const other: MergeableSighting = {
      ...base,
      firstSeenAt: "2026-01-01T00:00:00.000Z",
      lastSeenAt: "2026-06-01T00:00:00.000Z",
      seenCount: 9,
      note: "Zweitgerät",
      updatedAt: "2026-06-01T00:00:00.000Z",
    };
    expect(mergeSighting(base, other)).toEqual(mergeSighting(other, base));
  });

  it("ist idempotent", () => {
    const once = mergeSighting(base, base);
    expect(mergeSighting(once, base)).toEqual(once);
  });

  it("behält die Kennung des Zeichens", () => {
    const incoming = { ...base, plateCodeId: "de-hh" };
    expect(mergeSighting(base, incoming).plateCodeId).toBe("de-hh");
  });
});

describe("mergeAll", () => {
  it("führt Listen zusammen und übernimmt Unbekanntes", () => {
    const local = [base];
    const incoming = [
      { ...base, seenCount: 8 },
      { ...base, plateCodeId: "de-b", seenCount: 1 },
    ];
    const merged = mergeAll(local, incoming);
    expect(merged).toHaveLength(2);
    expect(merged.find((m) => m.plateCodeId === "de-hh")?.seenCount).toBe(8);
    expect(merged.find((m) => m.plateCodeId === "de-b")).toBeTruthy();
  });
});
