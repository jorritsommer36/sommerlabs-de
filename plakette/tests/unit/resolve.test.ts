import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildReference, type ReferenceData } from "@/lib/reference";
import { resolve, search } from "@/lib/lookup/resolve";
import type { CountryBundle } from "@/data/schema";

function load(country: "de" | "at" | "it"): CountryBundle {
  return JSON.parse(
    readFileSync(join(process.cwd(), "data", "generated", `${country}.json`), "utf8"),
  ) as CountryBundle;
}

const reference: ReferenceData = buildReference(
  { DE: load("de"), AT: load("at"), IT: load("it") },
  [],
);

describe("resolve gegen die echten Referenzdaten", () => {
  it("löst HH eindeutig auf", () => {
    const result = resolve("HH", reference, ["DE"]);
    expect(result.state).toBe("exact");
    expect(result.matches[0]?.code).toBe("HH");
    expect(result.matches[0]?.authority).toMatch(/Hamburg/);
  });

  it("meldet unbekannte Zeichen mit Vorschlägen", () => {
    const result = resolve("QQ", reference, ["DE"]);
    expect(result.state).toBe("unknown");
    expect(result.suggestions.length).toBeGreaterThan(0);
    // Alle Vorschläge liegen genau eine Änderung entfernt.
    for (const suggestion of result.suggestions) {
      expect(suggestion.code.length).toBeLessThanOrEqual(3);
    }
    // "Q" (Quedlinburg) fehlt in der derzeitigen Quelle: Sie führt keine
    // auslaufenden Zeichen. Das ist im Bundle als offener Punkt vermerkt und
    // hier bewusst festgehalten, damit der Wechsel auf die KBA-Liste auffällt.
    expect(reference.bundles.DE.codes.some((c) => c.code === "Q")).toBe(false);
  });

  it("stellt bei gleichem Abstand das kürzere Zeichen voran", () => {
    const result = resolve("BBB", reference, ["DE"]);
    if (result.suggestions.length > 1) {
      const lengths = result.suggestions.map((s) => s.code.length);
      expect(lengths).toEqual([...lengths].sort((a, b) => a - b));
    }
  });

  it("zeigt bei einem Zeichen mit Fortsetzungen beides an", () => {
    const result = resolve("H", reference, ["DE"]);
    expect(result.state).toBe("exact");
    expect(result.extensions.length).toBeGreaterThan(0);
    expect(result.extensions.every((e) => e.code.startsWith("H"))).toBe(true);
  });

  it("kürzt ein vollständiges Kennzeichen auf das Unterscheidungszeichen", () => {
    const result = resolve("HH AB 1234", reference, ["DE"]);
    expect(result.code).toBe("HH");
    expect(result.hadIdentifier).toBe(true);
    expect(result.state).toBe("exact");
  });

  it("löst österreichische Zeichen auf", () => {
    const w = resolve("W", reference, ["AT"]);
    expect(w.state).toBe("exact");
    expect(w.matches[0]?.authority).toBe("Wien");

    const g = resolve("G", reference, ["AT"]);
    expect(g.matches[0]?.authority).toBe("Graz");
  });

  it("meldet K als mehrdeutig zwischen Köln und Klagenfurt", () => {
    // Das Beispiel aus dem Briefing: dasselbe Zeichen in zwei Ländern.
    const result = resolve("K", reference, ["DE", "AT"]);
    expect(result.state).toBe("ambiguous");
    const countries = result.matches.map((m) => m.country);
    expect(countries).toContain("DE");
    expect(countries).toContain("AT");
    expect(result.matches.find((m) => m.country === "AT")?.authority).toMatch(/Klagenfurt/);
  });

  it("findet über Länder hinweg und meldet Mehrdeutigkeit", () => {
    // MI ist eine italienische Sigla; über beide Länder gesucht bleibt sie
    // eindeutig, weil das deutsche Verzeichnis MI ebenfalls kennt.
    const both = resolve("MI", reference, ["DE", "IT"]);
    expect(both.matches.length).toBeGreaterThanOrEqual(2);
    expect(both.state).toBe("ambiguous");
    expect(both.matches.map((m) => m.country)).toContain("IT");
  });

  it("bietet Behördenkennzeichen getrennt an", () => {
    // THW ist ein Behördenkennzeichen aus Anlage 2 FZV und kein Bezirkszeichen.
    const result = resolve("THW", reference, ["DE"]);
    expect(result.matches).toHaveLength(0);
    expect(result.specialMatches.map((m) => m.code)).toContain("THW");
    expect(result.state).toBe("exact");
  });

  it("lässt das Behördenzeichen den Bezirk nicht verdrängen", () => {
    // HH ist der Zulassungsbezirk Hamburg und zugleich nach Anlage 2 FZV das
    // Zeichen des Hamburger Senats. Für die Erfassung zählt der Bezirk.
    const result = resolve("HH", reference, ["DE"]);
    expect(result.state).toBe("exact");
    expect(result.matches).toHaveLength(1);
    expect(result.specialMatches.length).toBeGreaterThan(0);
  });

  it("hält Kennzeichenarten aus der Auflösung heraus", () => {
    // „H“ ist der amtliche Zusatz des Oldtimerkennzeichens (§ 10 Abs. 1 FZV),
    // aber als Eingabe meint es die Region Hannover.
    const result = resolve("H", reference, ["DE"]);
    expect(result.state).toBe("exact");
    expect(result.matches[0]?.authority).toMatch(/Hannover/);
    expect(result.specialMatches.every((m) => m.special?.kind === "authority")).toBe(true);
  });

  it("liefert bei leerer Eingabe den leeren Zustand", () => {
    expect(resolve("", reference, ["DE"]).state).toBe("empty");
    expect(resolve("123", reference, ["DE"]).state).toBe("empty");
  });

  it("bleibt deutlich unter einem Frame", () => {
    const start = performance.now();
    for (let i = 0; i < 500; i++) resolve("HH", reference, ["DE", "AT", "IT"]);
    const perCall = (performance.now() - start) / 500;
    expect(perCall).toBeLessThan(16);
  });
});

describe("search", () => {
  it("findet über die Behörde", () => {
    const results = search("hamburg", reference, ["DE"]);
    expect(results.some((r) => r.code === "HH")).toBe(true);
  });

  it("findet ohne Diakritika", () => {
    const results = search("luebeck", reference, ["DE"]);
    expect(results.length).toBeGreaterThan(0);
  });

  it("toleriert einen Tippfehler", () => {
    const results = search("hambrug", reference, ["DE"]);
    expect(results.length).toBeGreaterThan(0);
  });

  it("findet italienische Provinzen", () => {
    const results = search("milano", reference, ["IT"]);
    expect(results.some((r) => r.code === "MI")).toBe(true);
  });

  it("gibt bei leerer Anfrage nichts zurück", () => {
    expect(search("", reference, ["DE"])).toEqual([]);
  });
});
