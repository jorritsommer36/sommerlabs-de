import { describe, expect, it } from "vitest";
import { computeStreak, dayDistance, localDayKey } from "@/lib/streak";

describe("localDayKey", () => {
  it("nutzt den lokalen Kalendertag, nicht UTC", () => {
    // 2026-03-15T23:30 lokal bleibt der 15., auch wenn UTC schon den 16. hat.
    const d = new Date(2026, 2, 15, 23, 30, 0);
    expect(localDayKey(d)).toBe("2026-03-15");
  });

  it("formatiert einstellige Monate und Tage zweistellig", () => {
    expect(localDayKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("dayDistance", () => {
  it("zählt aufeinanderfolgende Tage als eins", () => {
    expect(dayDistance("2026-03-15", "2026-03-16")).toBe(1);
  });

  it("überspringt den Sommerzeitwechsel korrekt", () => {
    // Die Umstellung 2026 in Mitteleuropa liegt in der Nacht zum 29. März.
    expect(dayDistance("2026-03-28", "2026-03-29")).toBe(1);
    expect(dayDistance("2026-03-29", "2026-03-30")).toBe(1);
    // Und zurück Ende Oktober.
    expect(dayDistance("2026-10-24", "2026-10-25")).toBe(1);
    expect(dayDistance("2026-10-25", "2026-10-26")).toBe(1);
  });

  it("zählt über Monats- und Jahresgrenzen", () => {
    expect(dayDistance("2026-01-31", "2026-02-01")).toBe(1);
    expect(dayDistance("2025-12-31", "2026-01-01")).toBe(1);
  });
});

describe("computeStreak", () => {
  it("liefert null bei leerer Sammlung", () => {
    const result = computeStreak([], "2026-03-15");
    expect(result.current).toBe(0);
    expect(result.best).toBe(0);
    expect(result.lastDay).toBeNull();
  });

  it("zählt aufeinanderfolgende Tage", () => {
    const result = computeStreak(["2026-03-13", "2026-03-14", "2026-03-15"], "2026-03-15");
    expect(result.current).toBe(3);
    expect(result.activeToday).toBe(true);
  });

  it("ignoriert Doppelungen am selben Tag", () => {
    const result = computeStreak(["2026-03-15", "2026-03-15", "2026-03-14"], "2026-03-15");
    expect(result.current).toBe(2);
  });

  it("läuft weiter, wenn gestern der letzte Tag war", () => {
    const result = computeStreak(["2026-03-13", "2026-03-14"], "2026-03-15");
    expect(result.current).toBe(2);
    expect(result.activeToday).toBe(false);
  });

  it("überbrückt genau einen fehlenden Tag per Joker", () => {
    const result = computeStreak(["2026-03-11", "2026-03-13", "2026-03-14"], "2026-03-14");
    expect(result.current).toBe(4);
    expect(result.jokersUsed).toBe(1);
  });

  it("gibt höchstens einen Joker je Sieben-Tage-Fenster", () => {
    // Zwei Lücken innerhalb von sieben Tagen: die zweite bricht die Serie.
    const result = computeStreak(
      ["2026-03-08", "2026-03-10", "2026-03-12", "2026-03-13"],
      "2026-03-13",
    );
    expect(result.jokersUsed).toBe(1);
    expect(result.current).toBe(4);
  });

  it("endet nach mehr als zwei Tagen Pause", () => {
    const result = computeStreak(["2026-03-10", "2026-03-11"], "2026-03-15");
    expect(result.current).toBe(0);
    expect(result.best).toBe(2);
    expect(result.lastDay).toBe("2026-03-11");
  });

  it("merkt sich den Bestwert aus der Vergangenheit", () => {
    const days = ["2026-01-01", "2026-01-02", "2026-01-03", "2026-01-04", "2026-03-15"];
    const result = computeStreak(days, "2026-03-15");
    expect(result.current).toBe(1);
    expect(result.best).toBe(4);
  });

  it("läuft über den Sommerzeitwechsel durch", () => {
    const result = computeStreak(
      ["2026-03-27", "2026-03-28", "2026-03-29", "2026-03-30"],
      "2026-03-30",
    );
    expect(result.current).toBe(4);
  });

  it("läuft über den Jahreswechsel durch", () => {
    const result = computeStreak(["2025-12-30", "2025-12-31", "2026-01-01"], "2026-01-01");
    expect(result.current).toBe(3);
  });
});
