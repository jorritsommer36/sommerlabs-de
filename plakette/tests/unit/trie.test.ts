import { describe, expect, it } from "vitest";
import { CodeTrie } from "@/lib/lookup/trie";

const entries = [
  { id: "de-h", code: "H" },
  { id: "de-hh", code: "HH" },
  { id: "de-hn", code: "HN" },
  { id: "de-hd", code: "HD" },
  { id: "de-hhh", code: "HHH" },
  { id: "at-k", code: "K" },
];

describe("CodeTrie", () => {
  const trie = new CodeTrie(entries);

  it("findet exakte Treffer", () => {
    expect(trie.exact("HH").map((e) => e.id)).toEqual(["de-hh"]);
    expect(trie.exact("H").map((e) => e.id)).toEqual(["de-h"]);
  });

  it("liefert nichts für unbekannte Zeichen", () => {
    expect(trie.exact("QQ")).toEqual([]);
    expect(trie.exact("")).toEqual([]);
  });

  it("erkennt mögliche Fortsetzungen", () => {
    expect(trie.hasExtensions("H")).toBe(true);
    expect(trie.hasExtensions("HN")).toBe(false);
    expect(trie.hasExtensions("HH")).toBe(true);
  });

  it("führt Mehrdeutigkeiten an einem Knoten zusammen", () => {
    const ambiguous = new CodeTrie([
      { id: "de-k", code: "K" },
      { id: "at-k", code: "K" },
    ]);
    expect(ambiguous.exact("K")).toHaveLength(2);
  });

  it("listet Einträge unter einem Präfix, kürzeste zuerst", () => {
    const found = trie.withPrefix("H").map((e) => e.code);
    expect(found[0]).toBe("H");
    expect(found).toContain("HH");
    expect(found).toContain("HN");
    expect(found).not.toContain("K");
  });

  it("hält die Größe nach", () => {
    expect(trie.size).toBe(entries.length);
  });
});
