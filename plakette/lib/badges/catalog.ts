/**
 * Abzeichenkatalog (Anhang B des Briefings, 30 Stück).
 *
 * Jedes Abzeichen wird deterministisch aus dem lokalen Zustand berechnet und
 * trägt einen Fortschritt zwischen 0 und 1. Abzeichen, deren Datenbasis
 * mangels belegter Quelle fehlt, sind als `pending` gekennzeichnet und werden
 * in der Oberfläche offen als „Datenquelle ausstehend“ ausgewiesen, statt
 * unerreichbar zu wirken.
 */
import type { AnyCode, ReferenceData } from "@/lib/reference";
import type { Sighting } from "@/lib/db/local";
import { localDayKey } from "@/lib/streak";

export interface BadgeContext {
  reference: ReferenceData;
  /** Nur aktive Sichtungen, kein Papierkorb. */
  sightings: Sighting[];
  /** plateCodeId → Sichtung, für schnelle Zugriffe. */
  byId: Map<string, Sighting>;
  streakCurrent: number;
  streakBest: number;
  /** Anzahl Funde je Fahrt. */
  tripCounts: number[];
  /** Bundesland/Region, die als Heimat gilt (meiste Funde). */
  homeRegionId: string | null;
}

export interface BadgeProgress {
  /** 0 … 1 */
  value: number;
  /** Erreichter Zwischenstand für die Anzeige, z. B. "42 / 50". */
  label: string;
  /** true, wenn die Bedingung erfüllt ist. */
  earned: boolean;
  /** true, wenn die Datenbasis fehlt und das Abzeichen deshalb ruht. */
  pending: boolean;
}

export interface Badge {
  id: string;
  order: number;
  name: string;
  description: string;
  /** Farbe aus dem Prüfplaketten-Zyklus. */
  tint: "pink" | "green" | "orange" | "blue" | "yellow" | "brown";
  evaluate: (ctx: BadgeContext) => BadgeProgress;
}

// --- Hilfsfunktionen -------------------------------------------------------

function ratio(have: number, need: number): number {
  return Math.max(0, Math.min(1, need === 0 ? 1 : have / need));
}

function count(have: number, need: number): BadgeProgress {
  return {
    value: ratio(have, need),
    label: `${Math.min(have, need)} / ${need}`,
    earned: have >= need,
    pending: false,
  };
}

function pending(reason: string): BadgeProgress {
  return { value: 0, label: reason, earned: false, pending: true };
}

/** Alle gesammelten Zeichen als Referenzeinträge. */
function collected(ctx: BadgeContext): AnyCode[] {
  const out: AnyCode[] = [];
  for (const s of ctx.sightings) {
    const entry = ctx.reference.byId.get(s.plateCodeId);
    if (entry) out.push(entry);
  }
  return out;
}

function collectedIn(ctx: BadgeContext, country: "DE" | "AT" | "IT"): AnyCode[] {
  return collected(ctx).filter((c) => c.country === country);
}

/** Regionen, die vollständig gesammelt sind. */
function completedRegions(ctx: BadgeContext): string[] {
  const have = new Set(ctx.sightings.map((s) => s.plateCodeId));
  const out: string[] = [];
  for (const region of ctx.reference.regions.values()) {
    if (region.codeCount === 0) continue;
    const bundle = ctx.reference.bundles[region.country];
    const codes = bundle.codes.filter((c) => c.regionId === region.id);
    if (codes.length > 0 && codes.every((c) => have.has(c.id))) out.push(region.id);
  }
  return out;
}

function regionByName(ctx: BadgeContext, country: "DE" | "AT" | "IT", name: string) {
  for (const region of ctx.reference.regions.values()) {
    if (region.country === country && region.name === name) return region;
  }
  return null;
}

/** Vollständigkeit einer benannten Region als Fortschritt. */
function regionCompletion(ctx: BadgeContext, country: "DE" | "AT" | "IT", names: string[]): BadgeProgress {
  const have = new Set(ctx.sightings.map((s) => s.plateCodeId));
  let need = 0;
  let got = 0;
  for (const name of names) {
    const region = regionByName(ctx, country, name);
    if (!region) return pending("Datenquelle ausstehend");
    const codes = ctx.reference.bundles[country].codes.filter((c) => c.regionId === region.id);
    need += codes.length;
    got += codes.filter((c) => have.has(c.id)).length;
  }
  if (need === 0) return pending("Datenquelle ausstehend");
  return { value: ratio(got, need), label: `${got} / ${need}`, earned: got >= need, pending: false };
}

function specialCount(ctx: BadgeContext, setSuffix: string): number {
  return collected(ctx).filter((c) => c.special !== null && c.special.setId.endsWith(setSuffix)).length;
}

// --- Katalog ---------------------------------------------------------------

export const BADGES: Badge[] = [
  {
    id: "first",
    order: 1,
    name: "Erster Fund",
    description: "Ein Kennzeichen erfasst.",
    tint: "green",
    evaluate: (c) => count(c.sightings.length, 1),
  },
  {
    id: "ten",
    order: 2,
    name: "Zehnersammler",
    description: "Zehn Kennzeichen erfasst.",
    tint: "green",
    evaluate: (c) => count(c.sightings.length, 10),
  },
  {
    id: "fifty",
    order: 3,
    name: "Halbes Hundert",
    description: "Fünfzig Kennzeichen erfasst.",
    tint: "green",
    evaluate: (c) => count(c.sightings.length, 50),
  },
  {
    id: "hundred",
    order: 4,
    name: "Hundert",
    description: "Hundert Kennzeichen erfasst.",
    tint: "blue",
    evaluate: (c) => count(c.sightings.length, 100),
  },
  {
    id: "twofifty",
    order: 5,
    name: "Zweihundertfünfzig",
    description: "250 Kennzeichen erfasst.",
    tint: "blue",
    evaluate: (c) => count(c.sightings.length, 250),
  },
  {
    id: "fivehundred",
    order: 6,
    name: "Fünfhundert",
    description: "500 Kennzeichen erfasst.",
    tint: "blue",
    evaluate: (c) => count(c.sightings.length, 500),
  },
  {
    id: "home",
    order: 7,
    name: "Heimatstark",
    description: "Alle Zeichen deiner meistgesammelten Region.",
    tint: "orange",
    evaluate: (c) => {
      if (!c.homeRegionId) return { value: 0, label: "0 / 0", earned: false, pending: false };
      const region = c.reference.regions.get(c.homeRegionId);
      if (!region) return { value: 0, label: "0 / 0", earned: false, pending: false };
      return regionCompletion(c, region.country, [region.name]);
    },
  },
  {
    id: "citystates",
    order: 8,
    name: "Stadtstaat",
    description: "Hamburg, Bremen und Berlin vollständig.",
    tint: "orange",
    evaluate: (c) => regionCompletion(c, "DE", ["Hamburg", "Bremen", "Berlin"]),
  },
  {
    id: "coast",
    order: 9,
    name: "Küstenkind",
    description: "Alle Zeichen in Schleswig-Holstein und Mecklenburg-Vorpommern.",
    tint: "blue",
    evaluate: (c) => regionCompletion(c, "DE", ["Schleswig-Holstein", "Mecklenburg-Vorpommern"]),
  },
  {
    id: "alps",
    order: 10,
    name: "Alpenblick",
    description: "Alle bayerischen Zeichen.",
    tint: "green",
    evaluate: (c) => regionCompletion(c, "DE", ["Bayern"]),
  },
  {
    id: "border",
    order: 11,
    name: "Grenzgänger",
    description: "Je ein Zeichen aus Deutschland, Österreich und Italien.",
    tint: "yellow",
    evaluate: (c) => {
      const countries = (["DE", "AT", "IT"] as const).filter((x) => collectedIn(c, x).length >= 1);
      const atPending = c.reference.bundles.AT.dataPending;
      return {
        value: ratio(countries.length, 3),
        label: atPending ? `${countries.length} / 3 · Österreich ausstehend` : `${countries.length} / 3`,
        earned: countries.length >= 3,
        pending: atPending,
      };
    },
  },
  {
    id: "tricountry",
    order: 12,
    name: "Dreiländereck",
    description: "Je 25 Zeichen aus Deutschland, Österreich und Italien.",
    tint: "yellow",
    evaluate: (c) => {
      const have = (["DE", "AT", "IT"] as const).map((x) => Math.min(collectedIn(c, x).length, 25));
      const total = have.reduce((a, b) => a + b, 0);
      const atPending = c.reference.bundles.AT.dataPending;
      return {
        value: ratio(total, 75),
        label: atPending ? `${total} / 75 · Österreich ausstehend` : `${total} / 75`,
        earned: total >= 75,
        pending: atPending,
      };
    },
  },
  {
    id: "region-first",
    order: 13,
    name: "Bundesland-Vollender",
    description: "Eine Region vollständig gesammelt.",
    tint: "orange",
    evaluate: (c) => count(completedRegions(c).length, 1),
  },
  {
    id: "region-five",
    order: 14,
    name: "Föderalist",
    description: "Fünf Regionen vollständig gesammelt.",
    tint: "orange",
    evaluate: (c) => count(completedRegions(c).length, 5),
  },
  {
    id: "region-ten",
    order: 15,
    name: "Kartograf",
    description: "Zehn Regionen vollständig gesammelt.",
    tint: "orange",
    evaluate: (c) => count(completedRegions(c).length, 10),
  },
  {
    id: "single-letter",
    order: 16,
    name: "Einbuchstabig",
    description: "Zehn einbuchstabige Zeichen.",
    tint: "pink",
    evaluate: (c) => count(collected(c).filter((x) => x.code.length === 1).length, 10),
  },
  {
    id: "triple-letter",
    order: 17,
    name: "Dreibuchstabig",
    description: "25 dreibuchstabige Zeichen.",
    tint: "pink",
    evaluate: (c) => count(collected(c).filter((x) => x.code.length === 3).length, 25),
  },
  {
    id: "rarities",
    order: 18,
    name: "Raritätenjäger",
    description: "Zehn Zeichen mit neun oder zehn Punkten.",
    tint: "pink",
    evaluate: (c) => count(collected(c).filter((x) => x.points >= 9).length, 10),
  },
  {
    id: "museum",
    order: 19,
    name: "Museumsstück",
    description: "Ein Zeichen mit dem Status historisch.",
    tint: "brown",
    evaluate: (c) => {
      const available = anyWithStatus(c, "historic");
      if (!available) return pending("Datenquelle ausstehend");
      return count(collected(c).filter((x) => x.status === "historic").length, 1);
    },
  },
  {
    id: "expiring",
    order: 20,
    name: "Auslaufmodell",
    description: "Fünf auslaufende Zeichen.",
    tint: "brown",
    evaluate: (c) => {
      const available = availableWithStatus(c, "expiring");
      if (available === 0) return pending("Datenquelle ausstehend");
      const need = Math.min(5, available);
      const have = collected(c).filter((x) => x.status === "expiring").length;
      return {
        value: ratio(have, need),
        label: need < 5 ? `${Math.min(have, need)} / ${need} · Datenbasis unvollständig` : `${Math.min(have, need)} / 5`,
        earned: have >= need,
        pending: false,
      };
    },
  },
  {
    id: "reintroduced",
    order: 21,
    name: "Wiedergänger",
    description: "Fünf wiedereingeführte Zeichen.",
    tint: "brown",
    evaluate: (c) => {
      const available = availableWithStatus(c, "reintroduced");
      if (available === 0) return pending("Datenquelle ausstehend");
      return count(collected(c).filter((x) => x.status === "reintroduced").length, Math.min(5, available));
    },
  },
  {
    id: "authorities",
    order: 22,
    name: "Amtsschimmel",
    description: "Fünf Behördenkennzeichen.",
    tint: "blue",
    evaluate: (c) =>
      count(specialCount(c, "bund") + specialCount(c, "laender"), 5),
  },
  {
    id: "diplomatic",
    order: 23,
    name: "Corps Diplomatique",
    description: "Ein Diplomatenkennzeichen.",
    tint: "yellow",
    evaluate: (c) => count(specialCount(c, "diplomatisch"), 1),
  },
  {
    id: "oldtimer",
    order: 24,
    name: "Oldtimer",
    description: "Ein H-Kennzeichen.",
    tint: "brown",
    evaluate: (c) =>
      count(collected(c).filter((x) => x.special?.kind === "type" && x.code === "H").length, 1),
  },
  {
    id: "streak-3",
    order: 25,
    name: "Dreitagesserie",
    description: "An drei Tagen in Folge etwas Neues gefunden.",
    tint: "green",
    evaluate: (c) => count(Math.max(c.streakCurrent, c.streakBest), 3),
  },
  {
    id: "streak-7",
    order: 26,
    name: "Wochenserie",
    description: "Sieben Tage Serie.",
    tint: "green",
    evaluate: (c) => count(Math.max(c.streakCurrent, c.streakBest), 7),
  },
  {
    id: "streak-30",
    order: 27,
    name: "Monatsserie",
    description: "Dreißig Tage Serie.",
    tint: "green",
    evaluate: (c) => count(Math.max(c.streakCurrent, c.streakBest), 30),
  },
  {
    id: "longhaul",
    order: 28,
    name: "Langstrecke",
    description: "25 Funde in einer einzigen Fahrt.",
    tint: "pink",
    evaluate: (c) => count(Math.max(0, ...c.tripCounts), 25),
  },
  {
    id: "earlybird",
    order: 29,
    name: "Frühaufsteher",
    description: "Ein Fund vor sechs Uhr Ortszeit.",
    tint: "yellow",
    evaluate: (c) => {
      const has = c.sightings.some((s) => new Date(s.lastSeenAt).getHours() < 6 || new Date(s.firstSeenAt).getHours() < 6);
      return { value: has ? 1 : 0, label: has ? "erreicht" : "noch nicht", earned: has, pending: false };
    },
  },
  {
    id: "complete",
    order: 30,
    name: "Vollständig",
    description: "Ein Land zu hundert Prozent.",
    tint: "yellow",
    evaluate: (c) => {
      const have = new Set(c.sightings.map((s) => s.plateCodeId));
      let bestRatio = 0;
      let bestLabel = "0 / 0";
      for (const country of ["DE", "AT", "IT"] as const) {
        const codes = c.reference.bundles[country].codes;
        if (codes.length === 0) continue;
        const got = codes.filter((x) => have.has(x.id)).length;
        const r = got / codes.length;
        if (r >= bestRatio) {
          bestRatio = r;
          bestLabel = `${got} / ${codes.length}`;
        }
      }
      return { value: bestRatio, label: bestLabel, earned: bestRatio >= 1, pending: false };
    },
  },
];

function availableWithStatus(ctx: BadgeContext, status: string): number {
  let n = 0;
  for (const country of ["DE", "AT", "IT"] as const) {
    const bundle = ctx.reference.bundles[country];
    n += bundle.codes.filter((c) => c.status === status).length;
    for (const set of bundle.specialSets) n += set.codes.filter((c) => c.status === status).length;
  }
  return n;
}

function anyWithStatus(ctx: BadgeContext, status: string): boolean {
  return availableWithStatus(ctx, status) > 0;
}

export const BADGE_TINT_VAR: Record<Badge["tint"], string> = {
  pink: "var(--color-badge-pink)",
  green: "var(--color-badge-green)",
  orange: "var(--color-badge-orange)",
  blue: "var(--color-badge-blue)",
  yellow: "var(--color-badge-yellow)",
  brown: "var(--color-badge-brown)",
};
