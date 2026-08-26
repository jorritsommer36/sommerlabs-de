import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { countryBundleSchema, CODE_PATTERN, type CountryBundle } from "@/data/schema";

/**
 * Snapshot über die Referenzbundles: Ändert sich die Anzahl der Zeichen eines
 * Landes, schlägt der Test fehl und erzwingt eine bewusste Aktualisierung
 * inklusive sourceDate (Abschnitt 19, „Datentests“).
 */
const EXPECTED = {
  DE: { codes: 697, regions: 16, special: 34 },
  AT: { codes: 102, regions: 9, special: 0 },
  IT: { codes: 107, regions: 20, special: 0 },
} as const;

function load(country: "de" | "at" | "it"): CountryBundle {
  const raw = readFileSync(join(process.cwd(), "data", "generated", `${country}.json`), "utf8");
  return JSON.parse(raw) as CountryBundle;
}

describe("Referenzbundles", () => {
  for (const country of ["de", "at", "it"] as const) {
    const upper = country.toUpperCase() as keyof typeof EXPECTED;

    describe(upper, () => {
      const bundle = load(country);

      it("entspricht dem Schema", () => {
        expect(countryBundleSchema.safeParse(bundle).success).toBe(true);
      });

      it("hat die erwartete Anzahl Zeichen", () => {
        expect(bundle.codes.length).toBe(EXPECTED[upper].codes);
      });

      it("hat die erwartete Anzahl Regionen", () => {
        expect(bundle.regions.length).toBe(EXPECTED[upper].regions);
      });

      it("hat die erwartete Anzahl Sonderkennzeichen", () => {
        const special = bundle.specialSets.reduce((n, s) => n + s.codes.length, 0);
        expect(special).toBe(EXPECTED[upper].special);
      });

      it("führt jedes Zeichen genau einmal", () => {
        const codes = bundle.codes.map((c) => c.code);
        expect(new Set(codes).size).toBe(codes.length);
      });

      it("hält das Muster des Landes ein", () => {
        for (const code of bundle.codes) {
          expect(CODE_PATTERN[upper].test(code.code)).toBe(true);
        }
      });

      it("verweist nur auf vorhandene Regionen", () => {
        const ids = new Set(bundle.regions.map((r) => r.id));
        for (const code of bundle.codes) expect(ids.has(code.regionId)).toBe(true);
      });

      it("lässt keine Region ohne Zeichen", () => {
        for (const region of bundle.regions) expect(region.codeCount).toBeGreaterThan(0);
      });

      it("trägt bei jedem Datensatz Quelle und Stand", () => {
        for (const code of bundle.codes) {
          expect(code.source.length).toBeGreaterThan(0);
          expect(code.sourceDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        }
        for (const set of bundle.specialSets) {
          for (const code of set.codes) {
            expect(code.source.length).toBeGreaterThan(0);
            expect(code.sourceDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
          }
        }
      });

      it("hält Punktwerte zwischen eins und zehn", () => {
        for (const code of bundle.codes) {
          expect(code.points).toBeGreaterThanOrEqual(1);
          expect(code.points).toBeLessThanOrEqual(10);
        }
      });

      it("erfindet keinen Fahrzeugbestand", () => {
        // Solange keine belegte Quelle vorliegt, bleibt das Feld leer —
        // der Punktwert nutzt stattdessen offen die Einwohnerzahl.
        if (bundle.pointsBasis !== "vehicleCount") {
          for (const code of bundle.codes) expect(code.vehicleCount).toBeNull();
        }
      });
    });
  }

  it("weist Österreich als nicht amtlich geprüft aus", () => {
    // Der Datensatz stammt aus Modellwissen. Er darf im Bundle nicht wie ein
    // belegter aussehen — sonst verlässt sich die Oberfläche zu Recht darauf.
    const at = load("at");
    expect(at.dataPending).toBe(false);
    expect(at.unverified).toBe(true);
    expect(at.sources[0]?.publisher).toMatch(/keine amtliche Quelle/i);
    expect(at.sources[0]?.note).toMatch(/NICHT AMTLICH GEPRÜFT/);
    // Keine der beiden österreichischen Quellen darf sich eine Lizenz oder
    // amtliche Herkunft zuschreiben — sonst sieht das Bundle belegt aus.
    for (const source of at.sources) expect(source.license).toBe("keine");
    for (const code of at.codes) {
      expect(code.source).toMatch(
        code.status === "historic" ? /Websuche/i : /nicht amtlich verifiziert/i,
      );
    }
  });

  it("kennzeichnet Deutschland und Italien als belegt", () => {
    for (const country of ["de", "it"] as const) {
      expect(load(country).unverified).toBe(false);
    }
  });

  it("bildet die österreichische Bezirksstruktur vollständig ab", () => {
    // 94 aktuelle politische Bezirke: 79 Bezirke, 14 Statutarstädte und Wien.
    // Dazu 8 aufgelassene, deren Schilder weiter im Verkehr sind.
    const at = load("at");
    const active = at.codes.filter((c) => c.status === "active");
    const historic = at.codes.filter((c) => c.status === "historic");
    expect(active).toHaveLength(94);
    expect(historic).toHaveLength(8);
    expect(at.regions).toHaveLength(9);
    const statutar = at.codes.filter((c) => c.notes === "Statutarstadt").length;
    expect(statutar).toBe(15);
    // Wien-Umgebung ist der bekannteste aufgelassene Bezirk und gehört dazu.
    expect(historic.map((c) => c.code)).toContain("WU");
  });

  it("vergibt in Österreich mangels Bestandszahlen einheitliche Punkte", () => {
    // uniform gilt für die aktiven Zeichen. Aufgelassene Bezirke bekommen den
    // Höchstwert — dieselbe Regel wie in lib/scoring/points.ts, unabhängig von
    // der Punktgrundlage.
    const at = load("at");
    expect(at.pointsBasis).toBe("uniform");
    const points = (status: string) =>
      new Set(at.codes.filter((c) => c.status === status).map((c) => c.points));
    expect(points("active")).toEqual(new Set([5]));
    expect(points("historic")).toEqual(new Set([10]));
  });

  it("belegt jedes Sonderkennzeichen mit einer Rechtsgrundlage", () => {
    const de = load("de");
    for (const set of de.specialSets) {
      expect(set.legalBasis).toMatch(/FZV/);
      for (const code of set.codes) expect(code.legalBasis.length).toBeGreaterThan(0);
    }
  });
});
