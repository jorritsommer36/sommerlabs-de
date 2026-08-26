import { describe, expect, it } from "vitest";
import { sightingPayloadSchema, syncRequestSchema } from "@/lib/api/contracts";

/**
 * Der Vertrag zwischen Client und Server ist die Stelle, an der die
 * Datenminimierung technisch durchgesetzt wird: Was hier nicht steht, kann
 * nicht übertragen werden.
 */
describe("Sync-Vertrag", () => {
  const valid = {
    plateCodeId: "de-hh",
    firstSeenAt: "2026-03-01T10:00:00.000Z",
    lastSeenAt: "2026-03-01T10:00:00.000Z",
    seenCount: 1,
    note: null,
    lat: null,
    lon: null,
    tripId: null,
    deletedAt: null,
    updatedAt: "2026-03-01T10:00:00.000Z",
  };

  it("kennt kein Feld für die Erkennungsnummer", () => {
    const keys = Object.keys(sightingPayloadSchema.shape);
    for (const forbidden of ["identifier", "erkennungsnummer", "plate", "fullPlate", "number"]) {
      expect(keys).not.toContain(forbidden);
    }
  });

  it("entfernt unbekannte Felder, statt sie durchzureichen", () => {
    const parsed = sightingPayloadSchema.parse({ ...valid, erkennungsnummer: "AB 1234" });
    expect(parsed).not.toHaveProperty("erkennungsnummer");
  });

  it("kennt kein Feld für Fotos", () => {
    const keys = Object.keys(sightingPayloadSchema.shape);
    expect(keys).not.toContain("photo");
    expect(keys).not.toContain("image");
  });

  it("weist Notizen über 280 Zeichen zurück", () => {
    expect(sightingPayloadSchema.safeParse({ ...valid, note: "x".repeat(281) }).success).toBe(false);
  });

  it("weist unmögliche Koordinaten zurück", () => {
    expect(sightingPayloadSchema.safeParse({ ...valid, lat: 91 }).success).toBe(false);
    expect(sightingPayloadSchema.safeParse({ ...valid, lon: -181 }).success).toBe(false);
  });

  it("begrenzt die Anzahl der Operationen je Aufruf", () => {
    const ops = Array.from({ length: 501 }, (_, i) => ({
      opId: `op-${i}`,
      type: "sighting.upsert" as const,
      payload: valid,
    }));
    expect(syncRequestSchema.safeParse({ deviceId: "d", lastSyncedAt: null, ops }).success).toBe(false);
  });

  it("nimmt einen Abgleich ohne vorherigen Stand an", () => {
    expect(
      syncRequestSchema.safeParse({ deviceId: "d", lastSyncedAt: null, ops: [] }).success,
    ).toBe(true);
  });
});
