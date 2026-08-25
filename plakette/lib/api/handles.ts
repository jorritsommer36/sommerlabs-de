/**
 * Handles und Freundescodes (Abschnitt 12).
 */

/**
 * Blockliste. Bewusst klein und offensichtlich gehalten: Sie soll
 * offenkundige Beleidigungen und amtliche Rollen abfangen, nicht Sprache
 * kuratieren.
 */
const BLOCKED = [
  "admin",
  "administrator",
  "moderator",
  "support",
  "plakette",
  "system",
  "root",
  "nazi",
  "hitler",
  "ssss",
  "fuck",
  "shit",
  "arsch",
  "fotze",
  "hure",
  "wichser",
  "nigger",
  "schlampe",
];

export function isHandleAllowed(handle: string): boolean {
  const normalized = handle.toLowerCase().replace(/[_0-9]/g, "");
  return !BLOCKED.some((word) => normalized.includes(word));
}

/** Crockford-Base32 ohne I, L, O und U — schwer zu verlesen. */
const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function generateFriendCode(random: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < 8; i++) {
    out += CROCKFORD[Math.floor(random() * CROCKFORD.length)];
  }
  return out;
}

/** Normalisiert Eingaben: Kleinbuchstaben und leicht verwechselbare Zeichen. */
export function normalizeFriendCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "")
    .replace(/I/g, "1")
    .replace(/L/g, "1")
    .replace(/O/g, "0")
    .replace(/U/g, "V")
    .slice(0, 8);
}

/** Montag der Woche, in der das Datum liegt — Basis der Wochenliga. */
export function weekStart(date = new Date()): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setUTCDate(d.getUTCDate() - diff);
  return d.toISOString().slice(0, 10);
}
