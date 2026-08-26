import { describe, expect, it } from "vitest";
import { formatPercent, percent } from "@/lib/ui/percent";

describe("percent", () => {
  it("rechnet die einfachen Fälle", () => {
    expect(percent(0, 100)).toBe(0);
    expect(percent(50, 100)).toBe(50);
    expect(percent(100, 100)).toBe(100);
    expect(percent(1, 3)).toBe(33);
  });

  it("zeigt keine hundert Prozent, solange etwas fehlt", () => {
    // 696 von 697 sind rechnerisch 99,86 % — aufgerundet stünde dort 100 %,
    // und die Sammlung fühlte sich fertig an, obwohl ein Zeichen fehlt.
    expect(percent(696, 697)).toBe(99);
    expect(percent(999, 1000)).toBe(99);
  });

  it("zeigt keine null Prozent, solange etwas da ist", () => {
    // Der erste Fund muss sichtbar sein, sonst wirkt er wirkungslos.
    expect(percent(1, 697)).toBe(1);
    expect(percent(1, 100_000)).toBe(1);
  });

  it("gibt bei vollständiger Sammlung genau hundert", () => {
    expect(percent(697, 697)).toBe(100);
    expect(percent(1, 1)).toBe(100);
  });

  it("verkraftet leere und unmögliche Nenner", () => {
    expect(percent(0, 0)).toBe(0);
    expect(percent(5, 0)).toBe(0);
    expect(percent(-1, 100)).toBe(0);
  });

  it("deckelt bei mehr Treffern als möglich", () => {
    expect(percent(800, 697)).toBe(100);
  });

  it("bleibt immer zwischen null und hundert", () => {
    for (let total = 1; total <= 200; total += 7) {
      for (let got = 0; got <= total; got++) {
        const value = percent(got, total);
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(100);
      }
    }
  });

  it("wächst monoton mit der Sammlung", () => {
    let previous = -1;
    for (let got = 0; got <= 697; got++) {
      const value = percent(got, 697);
      expect(value).toBeGreaterThanOrEqual(previous);
      previous = value;
    }
  });
});

describe("formatPercent", () => {
  it("schreibt den Wert mit schmalem Abstand vor dem Zeichen", () => {
    expect(formatPercent(50, 100)).toBe("50 %");
    expect(formatPercent(0, 100)).toBe("0 %");
  });
});
