import { describe, expect, it } from "vitest";
import { foldSearch, levenshteinWithin, normalizeInput } from "@/lib/lookup/normalize";

describe("normalizeInput", () => {
  it("wandelt in Großbuchstaben und behält Umlaute", () => {
    expect(normalizeInput("hh").code).toBe("HH");
    expect(normalizeInput("bö").code).toBe("BÖ");
    expect(normalizeInput("Aö").code).toBe("AÖ");
  });

  it("verwirft die Erkennungsnummer vollständig", () => {
    const result = normalizeInput("HH AB 1234");
    expect(result.code).toBe("HH");
    expect(result.hadIdentifier).toBe(true);
  });

  it("verwirft die Erkennungsnummer auch ohne Leerzeichen", () => {
    expect(normalizeInput("M-XY-9").code).toBe("M");
    expect(normalizeInput("B1234").code).toBe("B");
  });

  it("meldet keine Erkennungsnummer bei reiner Zeichen-Eingabe", () => {
    expect(normalizeInput("SÜW").hadIdentifier).toBe(false);
    expect(normalizeInput("  hh ").hadIdentifier).toBe(false);
  });

  it("begrenzt auf drei Zeichen und meldet den Überhang", () => {
    const result = normalizeInput("ABCD");
    expect(result.code).toBe("ABC");
    expect(result.hadIdentifier).toBe(true);
  });

  it("kommt mit leerer Eingabe zurecht", () => {
    expect(normalizeInput("").code).toBe("");
    expect(normalizeInput("   ").code).toBe("");
    expect(normalizeInput("123").code).toBe("");
  });

  it("ignoriert führende Trennzeichen", () => {
    expect(normalizeInput("-hh").code).toBe("HH");
  });
});

describe("foldSearch", () => {
  it("entfernt Diakritika und Satzzeichen", () => {
    expect(foldSearch("Lübeck, Hansestadt")).toBe("luebeck hansestadt");
    expect(foldSearch("Valle d'Aosta")).toBe("valle d aosta");
    expect(foldSearch("Baden-Württemberg")).toBe("baden wuerttemberg");
  });
});

describe("levenshteinWithin", () => {
  it("findet Distanz eins", () => {
    expect(levenshteinWithin("hh", "h", 1)).toBe(1);
    expect(levenshteinWithin("koln", "koeln", 1)).toBe(1);
  });

  it("bricht über der Grenze ab", () => {
    expect(levenshteinWithin("abc", "xyz", 1)).toBeNull();
    expect(levenshteinWithin("a", "abcd", 1)).toBeNull();
  });

  it("erkennt Gleichheit", () => {
    expect(levenshteinWithin("hh", "hh", 1)).toBe(0);
  });
});
