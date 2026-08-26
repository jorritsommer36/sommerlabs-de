import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildReference } from "@/lib/reference";
import { BADGES, type BadgeContext } from "@/lib/badges/catalog";
import type { Sighting } from "@/lib/db/local";
import type { CountryBundle } from "@/data/schema";

function load(country: "de" | "at" | "it"): CountryBundle {
  return JSON.parse(
    readFileSync(join(process.cwd(), "data", "generated", `${country}.json`), "utf8"),
  ) as CountryBundle;
}

const reference = buildReference({ DE: load("de"), AT: load("at"), IT: load("it") }, []);

function sighting(plateCodeId: string, at = "2026-03-15T12:00:00.000Z"): Sighting {
  return {
    plateCodeId,
    firstSeenAt: at,
    lastSeenAt: at,
    seenCount: 1,
    note: null,
    lat: null,
    lon: null,
    tripId: null,
    deletedAt: null,
    updatedAt: at,
  };
}

function context(overrides: Partial<BadgeContext> = {}): BadgeContext {
  const sightings = overrides.sightings ?? [];
  return {
    reference,
    sightings,
    byId: new Map(sightings.map((s) => [s.plateCodeId, s])),
    streakCurrent: 0,
    streakBest: 0,
    tripCounts: [],
    homeRegionId: null,
    ...overrides,
  };
}

describe("Abzeichenkatalog", () => {
  it("enthält genau dreißig Abzeichen", () => {
    expect(BADGES).toHaveLength(30);
  });

  it("vergibt eindeutige Kennungen und Nummern", () => {
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(30);
    expect(new Set(BADGES.map((b) => b.order)).size).toBe(30);
  });

  it("liefert für jedes Abzeichen bei leerer Sammlung einen gültigen Fortschritt", () => {
    const ctx = context();
    for (const badge of BADGES) {
      const progress = badge.evaluate(ctx);
      expect(progress.value).toBeGreaterThanOrEqual(0);
      expect(progress.value).toBeLessThanOrEqual(1);
      expect(progress.earned).toBe(false);
      expect(typeof progress.label).toBe("string");
    }
  });

  it("macht kein Abzeichen still unerreichbar", () => {
    // Jedes Abzeichen ist entweder mit den vorhandenen Daten erreichbar oder
    // weist offen aus, dass die Datenbasis fehlt (Abschnitt 10).
    const ctx = context();
    for (const badge of BADGES) {
      const progress = badge.evaluate(ctx);
      if (progress.pending) {
        expect(progress.label.length).toBeGreaterThan(0);
      }
    }
  });

  it("verleiht den ersten Fund nach einem Zeichen", () => {
    const ctx = context({ sightings: [sighting("de-hh")] });
    const first = BADGES.find((b) => b.id === "first")!;
    expect(first.evaluate(ctx).earned).toBe(true);
  });

  it("zählt einbuchstabige Zeichen richtig", () => {
    const singles = reference.bundles.DE.codes.filter((c) => c.code.length === 1).slice(0, 10);
    const ctx = context({ sightings: singles.map((c) => sighting(c.id)) });
    const badge = BADGES.find((b) => b.id === "single-letter")!;
    expect(badge.evaluate(ctx).earned).toBe(true);
  });

  it("erkennt eine vollständige Region", () => {
    const region = [...reference.regions.values()].find((r) => r.country === "DE" && r.codeCount > 0)!;
    const codes = reference.bundles.DE.codes.filter((c) => c.regionId === region.id);
    const ctx = context({ sightings: codes.map((c) => sighting(c.id)) });
    const badge = BADGES.find((b) => b.id === "region-first")!;
    expect(badge.evaluate(ctx).earned).toBe(true);
  });

  it("erkennt den Frühaufsteher an der Ortszeit", () => {
    const early = new Date(2026, 2, 15, 5, 30, 0).toISOString();
    const ctx = context({ sightings: [sighting("de-hh", early)] });
    const badge = BADGES.find((b) => b.id === "earlybird")!;
    expect(badge.evaluate(ctx).earned).toBe(true);
  });

  it("verleiht die Langstrecke ab 25 Funden je Fahrt", () => {
    const badge = BADGES.find((b) => b.id === "longhaul")!;
    expect(badge.evaluate(context({ tripCounts: [24] })).earned).toBe(false);
    expect(badge.evaluate(context({ tripCounts: [25] })).earned).toBe(true);
  });

  it("nutzt für Serien auch den Bestwert", () => {
    const badge = BADGES.find((b) => b.id === "streak-7")!;
    expect(badge.evaluate(context({ streakCurrent: 0, streakBest: 7 })).earned).toBe(true);
  });

  it("verleiht Vollständigkeit erst bei hundert Prozent", () => {
    const badge = BADGES.find((b) => b.id === "complete")!;
    const all = reference.bundles.IT.codes.map((c) => sighting(c.id));
    expect(badge.evaluate(context({ sightings: all.slice(0, -1) })).earned).toBe(false);
    expect(badge.evaluate(context({ sightings: all })).earned).toBe(true);
  });

  it("erkennt Behördenkennzeichen für den Amtsschimmel", () => {
    const authority = reference.bundles.DE.specialSets
      .filter((s) => s.kind === "authority")
      .flatMap((s) => s.codes)
      .slice(0, 5);
    const ctx = context({ sightings: authority.map((c) => sighting(c.id)) });
    const badge = BADGES.find((b) => b.id === "authorities")!;
    expect(badge.evaluate(ctx).earned).toBe(true);
  });

  it("erkennt das Oldtimerkennzeichen", () => {
    const oldtimer = reference.bundles.DE.specialSets
      .flatMap((s) => s.codes)
      .find((c) => c.code === "H" && c.kind === "type")!;
    const ctx = context({ sightings: [sighting(oldtimer.id)] });
    const badge = BADGES.find((b) => b.id === "oldtimer")!;
    expect(badge.evaluate(ctx).earned).toBe(true);
  });

  it("gibt das Museumsstück frei, seit aufgelassene Bezirke in den Daten stehen", () => {
    // Solange kein einziges Zeichen den Status historisch trug, war das
    // Abzeichen unerreichbar und wurde als ausstehend gezeigt. Mit den acht
    // österreichischen Altbezirken ist es normal erspielbar — und das ist der
    // Zustand, den der Katalog abbilden muss.
    const historic = reference.bundles.AT.codes.filter((c) => c.status === "historic");
    expect(historic.length).toBeGreaterThan(0);

    const badge = BADGES.find((b) => b.id === "museum")!;

    const empty = badge.evaluate(context());
    expect(empty.pending).toBeFalsy();
    expect(empty.earned).toBe(false);

    const first = historic[0]!;
    const earned = badge.evaluate(context({ sightings: [sighting(`at-${first.code.toLowerCase()}`)] }));
    expect(earned.earned).toBe(true);
  });

  it("führt das Auslaufmodell auf die vorhandene Datenbasis zurück", () => {
    // Anlage 2 FZV führt BG als „noch gültig, wird nicht mehr zugeteilt“ —
    // damit ist das Abzeichen erreichbar, wenn auch mit kleinerem Ziel.
    const expiring = reference.bundles.DE.specialSets
      .flatMap((s) => s.codes)
      .filter((c) => c.status === "expiring");
    expect(expiring.length).toBeGreaterThan(0);

    const badge = BADGES.find((b) => b.id === "expiring")!;
    const ctx = context({ sightings: expiring.map((c) => sighting(c.id)) });
    const progress = badge.evaluate(ctx);
    expect(progress.earned).toBe(true);
  });
});
