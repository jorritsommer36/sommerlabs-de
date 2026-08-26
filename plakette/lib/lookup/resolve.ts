/**
 * Auflösung einer Eingabe gegen den lokalen Index (Abschnitt 9 Nr. 3).
 *
 * Zustände (F-02):
 *   unknown    — kein Zeichen mit dieser Kombination, drei Vorschläge
 *   ambiguous  — mehrere Treffer, etwa K = Köln und K = Klagenfurt
 *   exact      — genau ein Treffer
 * Bei jedem Treffer wird zusätzlich gemeldet, ob längere Zeichen mit derselben
 * Eingabe beginnen ("H" → auch "HH", "HN", "HD"), damit die Vorschlagsleiste
 * erscheinen kann, ohne die Ergebniskarte zu verdrängen.
 */
import type { AnyCode, ReferenceData } from "@/lib/reference";
import type { Country } from "@/lib/reference/types";
import { levenshteinWithin, normalizeInput } from "./normalize";

export type ResolveState = "empty" | "unknown" | "exact" | "ambiguous";

export interface ResolveResult {
  state: ResolveState;
  /** Bereinigtes Unterscheidungszeichen. */
  code: string;
  /** true, wenn eine Erkennungsnummer eingegeben und verworfen wurde. */
  hadIdentifier: boolean;
  /** Exakte Treffer unter den Bezirkszeichen, über alle aktiven Länder. */
  matches: AnyCode[];
  /**
   * Behördenkennzeichen mit denselben Buchstaben. Sie stehen getrennt, weil
   * dieselben Zeichen doppelt vorkommen: HH ist der Zulassungsbezirk Hamburg
   * *und* nach Anlage 2 FZV das Zeichen des Hamburger Senats. Für den
   * Erfassungsmoment zählt der Bezirk; das Behördenzeichen ist ein Angebot.
   */
  specialMatches: AnyCode[];
  /** Längere Zeichen, die mit der Eingabe beginnen. */
  extensions: AnyCode[];
  /** Bei `unknown`: die drei nächstliegenden Zeichen. */
  suggestions: AnyCode[];
}

const EMPTY: ResolveResult = {
  state: "empty",
  code: "",
  hadIdentifier: false,
  matches: [],
  specialMatches: [],
  extensions: [],
  suggestions: [],
};

export function resolve(
  raw: string,
  reference: ReferenceData,
  countries: Country[],
): ResolveResult {
  const { code, hadIdentifier } = normalizeInput(raw);
  if (!code) return { ...EMPTY, hadIdentifier };

  const matches: AnyCode[] = [];
  const specialMatches: AnyCode[] = [];
  const extensions: AnyCode[] = [];

  for (const country of countries) {
    const trie = reference.tries[country];
    const specialTrie = reference.specialTries[country];
    if (!trie) continue;

    matches.push(...trie.exact(code));
    // Kennzeichenarten wie „H“ oder „E“ sind amtliche Zusätze hinter der
    // Erkennungsnummer, keine Unterscheidungszeichen. Sie dürfen die
    // Auflösung nicht stören — sonst schlüge „H“ das Oldtimerkennzeichen
    // statt der Region Hannover vor. Gesammelt werden sie in ihrer eigenen
    // Kategorie.
    specialMatches.push(...specialTrie.exact(code).filter((e) => e.special?.kind === "authority"));

    for (const entry of trie.withPrefix(code, 12)) {
      if (entry.code !== code) extensions.push(entry);
    }
  }

  const total = matches.length + specialMatches.length;

  if (total === 0) {
    return {
      state: "unknown",
      code,
      hadIdentifier,
      matches: [],
      specialMatches: [],
      extensions: sortExtensions(extensions),
      suggestions: nearest(code, reference, countries, 3),
    };
  }

  // Der Zustand richtet sich nach den Bezirkszeichen: Genau ein Bezirk ist
  // eindeutig, auch wenn zusätzlich ein Behördenzeichen dieselben Buchstaben
  // trägt.
  const state: ResolveState =
    matches.length === 1 ? "exact" : matches.length === 0 && specialMatches.length === 1 ? "exact" : "ambiguous";

  return {
    state,
    code,
    hadIdentifier,
    matches: matches.sort(byCountryThenCode(countries)),
    specialMatches: specialMatches.sort(byCountryThenCode(countries)),
    extensions: sortExtensions(extensions),
    suggestions: [],
  };
}

function byCountryThenCode(order: Country[]) {
  return (a: AnyCode, b: AnyCode) => {
    const d = order.indexOf(a.country) - order.indexOf(b.country);
    if (d !== 0) return d;
    return a.code.localeCompare(b.code, "de");
  };
}

function sortExtensions(entries: AnyCode[]): AnyCode[] {
  return entries
    .sort((a, b) => a.code.length - b.code.length || a.code.localeCompare(b.code, "de"))
    .slice(0, 12);
}

/** Nächstliegende Zeichen bei Levenshtein-Distanz 1, sonst Präfixnachbarn. */
export function nearest(
  code: string,
  reference: ReferenceData,
  countries: Country[],
  limit: number,
): AnyCode[] {
  const scored: { entry: AnyCode; distance: number }[] = [];
  for (const country of countries) {
    for (const bundleCode of reference.bundles[country]?.codes ?? []) {
      const distance = levenshteinWithin(code, bundleCode.code, 1);
      if (distance !== null) {
        const entry = reference.byId.get(bundleCode.id);
        if (entry) scored.push({ entry, distance });
      }
    }
  }
  return scored
    .sort(
      (a, b) =>
        a.distance - b.distance ||
        // Bei gleichem Abstand ist das kürzere Zeichen die wahrscheinlichere
        // Absicht: wer „QQ“ tippt, meint eher „Q“ als „MQ“.
        a.entry.code.length - b.entry.code.length ||
        a.entry.code.localeCompare(b.entry.code, "de"),
    )
    .slice(0, limit)
    .map((s) => s.entry);
}

/** Volltextsuche über Code, Behörde, Stadt und Region (F-23). */
export function search(
  query: string,
  reference: ReferenceData,
  countries: Country[],
  limit = 60,
): AnyCode[] {
  const needle = query
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  if (needle.length < 1) return [];

  const active = new Set(countries);
  const exactish: AnyCode[] = [];
  const partial: AnyCode[] = [];
  const fuzzy: AnyCode[] = [];

  for (const { entry, haystack } of reference.searchIndex) {
    if (!active.has(entry.country)) continue;
    const codeFolded = entry.code.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue");
    if (codeFolded === needle) exactish.push(entry);
    else if (haystack.includes(needle)) partial.push(entry);
    else if (needle.length >= 3) {
      for (const word of haystack.split(" ")) {
        if (levenshteinWithin(needle, word, 1) !== null) {
          fuzzy.push(entry);
          break;
        }
      }
    }
    if (exactish.length + partial.length + fuzzy.length >= limit * 3) break;
  }

  return [...exactish, ...partial, ...fuzzy].slice(0, limit);
}
