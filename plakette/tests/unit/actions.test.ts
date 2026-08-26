import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db/local";
import {
  purgeExpired,
  recordSighting,
  restore,
  setNote,
  softDelete,
  undoRecord,
} from "@/lib/collection/actions";

describe("Erfassen", () => {
  beforeEach(async () => {
    await db().sightings.clear();
    await db().outbox.clear();
  });

  it("legt beim ersten Mal einen Eintrag an", async () => {
    const result = await recordSighting("de-hh");
    expect(result.isNew).toBe(true);
    expect(result.sighting.seenCount).toBe(1);
    expect(result.previous).toBeNull();
  });

  it("erhöht den Zähler beim zweiten Mal", async () => {
    await recordSighting("de-hh");
    const second = await recordSighting("de-hh");
    expect(second.isNew).toBe(false);
    expect(second.sighting.seenCount).toBe(2);
  });

  it("legt für jede Aktion einen Outbox-Eintrag an", async () => {
    await recordSighting("de-hh");
    await recordSighting("de-b");
    expect(await db().outbox.count()).toBe(2);
  });

  it("behält beim Nachtragen das frühere Erstsehen", async () => {
    await recordSighting("de-hh", { at: "2026-03-10T10:00:00.000Z" });
    const back = await recordSighting("de-hh", { at: "2026-01-05T10:00:00.000Z" });
    expect(back.sighting.firstSeenAt).toBe("2026-01-05T10:00:00.000Z");
    expect(back.sighting.lastSeenAt).toBe("2026-03-10T10:00:00.000Z");
  });

  it("rundet den Standort auf rund einen Kilometer", async () => {
    const result = await recordSighting("de-hh", {
      position: { lat: 53.551086, lon: 9.993682 },
    });
    expect(result.sighting.lat).toBe(53.55);
    expect(result.sighting.lon).toBe(9.99);
  });

  it("speichert ohne Zustimmung keinen Standort", async () => {
    const result = await recordSighting("de-hh");
    expect(result.sighting.lat).toBeNull();
    expect(result.sighting.lon).toBeNull();
  });

  it("nimmt eine Erfassung vollständig zurück", async () => {
    const first = await recordSighting("de-hh");
    await undoRecord("de-hh", first.previous);
    expect(await db().sightings.get("de-hh")).toBeUndefined();
  });

  it("stellt beim Rückgängig den Zählerstand von vorher her", async () => {
    await recordSighting("de-hh");
    const second = await recordSighting("de-hh");
    await undoRecord("de-hh", second.previous);
    expect((await db().sightings.get("de-hh"))?.seenCount).toBe(1);
  });

  it("belebt ein gelöschtes Zeichen beim erneuten Erfassen wieder", async () => {
    await recordSighting("de-hh");
    await softDelete("de-hh");
    const again = await recordSighting("de-hh");
    expect(again.isNew).toBe(true);
    expect(again.sighting.deletedAt).toBeNull();
    expect(again.sighting.seenCount).toBe(1);
  });
});

describe("Papierkorb", () => {
  beforeEach(async () => {
    await db().sightings.clear();
    await db().outbox.clear();
  });

  it("legt Gelöschtes in den Papierkorb statt es zu entfernen", async () => {
    await recordSighting("de-hh");
    await softDelete("de-hh");
    const row = await db().sightings.get("de-hh");
    expect(row?.deletedAt).not.toBeNull();
  });

  it("stellt aus dem Papierkorb wieder her", async () => {
    await recordSighting("de-hh");
    await softDelete("de-hh");
    await restore("de-hh");
    expect((await db().sightings.get("de-hh"))?.deletedAt).toBeNull();
  });

  it("räumt nach dreißig Tagen auf", async () => {
    await recordSighting("de-hh");
    await softDelete("de-hh");
    const row = (await db().sightings.get("de-hh"))!;
    await db().sightings.put({ ...row, deletedAt: "2026-01-01T00:00:00.000Z" });

    const removed = await purgeExpired(new Date("2026-03-15T00:00:00.000Z"));
    expect(removed).toBe(1);
    expect(await db().sightings.get("de-hh")).toBeUndefined();
  });

  it("lässt frisch Gelöschtes stehen", async () => {
    await recordSighting("de-hh");
    await softDelete("de-hh");
    const removed = await purgeExpired(new Date());
    expect(removed).toBe(0);
  });
});

describe("Notizen", () => {
  beforeEach(async () => {
    await db().sightings.clear();
  });

  it("kürzt auf 280 Zeichen", async () => {
    await recordSighting("de-hh");
    await setNote("de-hh", "x".repeat(400));
    expect((await db().sightings.get("de-hh"))?.note).toHaveLength(280);
  });

  it("macht aus leerem Text nichts", async () => {
    await recordSighting("de-hh");
    await setNote("de-hh", "   ");
    expect((await db().sightings.get("de-hh"))?.note).toBeNull();
  });
});
