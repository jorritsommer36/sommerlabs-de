/**
 * Eingabenormalisierung für die Sofort-Erfassung (Abschnitt 9 des Briefings).
 *
 * Wichtig für den Datenschutz: Wird ein vollständiges Kennzeichen eingegeben
 * ("HH AB 1234"), bleibt nur das Unterscheidungszeichen übrig. Die
 * Erkennungsnummer wird sofort verworfen und niemals gespeichert oder
 * angezeigt (Abschnitt 18 Nr. 1).
 */

/** Umlaute bleiben erhalten — sie sind Teil deutscher Unterscheidungszeichen. */
const UPPERCASE_MAP: Record<string, string> = {
  ä: "Ä",
  ö: "Ö",
  ü: "Ü",
  ß: "SS",
};

export interface NormalizedInput {
  /** Das Unterscheidungszeichen, bereinigt und in Großbuchstaben. */
  code: string;
  /** true, wenn die Eingabe eine Erkennungsnummer enthielt, die verworfen wurde. */
  hadIdentifier: boolean;
}

export function normalizeInput(raw: string): NormalizedInput {
  const upper = raw
    .split("")
    .map((ch) => UPPERCASE_MAP[ch] ?? ch.toUpperCase())
    .join("");

  // Alles ab dem ersten Zeichen, das kein Buchstabe ist, gehört zur
  // Erkennungsnummer oder ist Trennzeichen — beides fällt weg.
  const match = /^[^A-ZÄÖÜ]*([A-ZÄÖÜ]+)/.exec(upper);
  const letters = match?.[1] ?? "";
  const rest = upper.slice((match?.index ?? 0) + (match?.[0]?.length ?? 0));

  return {
    code: letters.slice(0, 3),
    hadIdentifier: /[0-9]/.test(rest) || letters.length > 3,
  };
}

/** Diakritika- und satzzeichenfreie Form für die Volltextsuche (F-23). */
export function foldSearch(input: string): string {
  return input
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Levenshtein-Distanz mit früher Abbruchgrenze — die Suche toleriert
 * höchstens einen Tippfehler, alles darüber ist kein Treffer mehr.
 */
export function levenshteinWithin(a: string, b: string, max: number): number | null {
  if (Math.abs(a.length - b.length) > max) return null;
  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    let rowMin = curr[0]!;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1]! + 1, prev[j]! + 1, prev[j - 1]! + cost);
      rowMin = Math.min(rowMin, curr[j]!);
    }
    if (rowMin > max) return null;
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j]!;
  }
  const distance = prev[b.length]!;
  return distance <= max ? distance : null;
}
