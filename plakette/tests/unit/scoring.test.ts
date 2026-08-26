import { describe, expect, it } from "vitest";
import { buildScale, median, pointsFor, rawPoints } from "@/lib/scoring/points";

describe("median", () => {
  it("rechnet bei ungerader Anzahl", () => {
    expect(median([3, 1, 2])).toBe(2);
  });
  it("rechnet bei gerader Anzahl", () => {
    expect(median([1, 2, 3, 4])).toBe(2.5);
  });
  it("ignoriert leere und unbrauchbare Werte", () => {
    expect(median([])).toBeNull();
    expect(median([0, -1])).toBeNull();
  });
});

describe("pointsFor", () => {
  const scale = buildScale([1_000, 10_000, 100_000, 1_000_000]);

  it("gibt dem kleinsten Bezirk zehn Punkte", () => {
    expect(pointsFor(1_000, "active", scale)).toBe(10);
  });

  it("gibt dem größten Bezirk einen Punkt", () => {
    expect(pointsFor(1_000_000, "active", scale)).toBe(1);
  });

  it("bleibt immer zwischen eins und zehn", () => {
    for (const v of [1, 10, 1e9]) {
      const p = pointsFor(v, "active", scale);
      expect(p).toBeGreaterThanOrEqual(1);
      expect(p).toBeLessThanOrEqual(10);
    }
  });

  it("nutzt den Median, wenn kein Wert vorliegt", () => {
    expect(pointsFor(null, "active", scale)).toBe(pointsFor(scale.fallback, "active", scale));
  });

  it("hebt auslaufende und wiedereingeführte Zeichen um einen Punkt an", () => {
    const base = pointsFor(100_000, "active", scale);
    expect(pointsFor(100_000, "expiring", scale)).toBe(base + 1);
    expect(pointsFor(100_000, "reintroduced", scale)).toBe(base + 1);
  });

  it("gibt historischen Zeichen immer zehn Punkte", () => {
    expect(pointsFor(1_000_000, "historic", scale)).toBe(10);
  });

  it("überschreitet zehn auch mit Aufschlag nicht", () => {
    expect(pointsFor(1_000, "expiring", scale)).toBe(10);
  });

  it("liefert die Mitte, wenn alle Bezirke gleich sichtbar sind", () => {
    const flat = buildScale([500, 500, 500]);
    expect(rawPoints(500, flat)).toBe(5);
    expect(pointsFor(500, "active", flat)).toBe(5);
  });
});
