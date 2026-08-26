import { z } from "zod";

/**
 * Referenzdaten-Schema. Single Source of Truth für alle Kennzeichen-Stammdaten.
 *
 * Die Referenzdaten sind statische Assets im Bundle, keine Datenbankinhalte
 * (siehe ARCHITECTURE.md). Jeder Datensatz trägt `source` und `sourceDate`;
 * die Validierung bricht ab, wenn eine der beiden Angaben fehlt.
 */

export const COUNTRIES = ["DE", "AT", "IT"] as const;
export const countrySchema = z.enum(COUNTRIES);
export type Country = z.infer<typeof countrySchema>;

export const plateStatusSchema = z.enum(["active", "expiring", "reintroduced", "historic"]);
export type PlateStatus = z.infer<typeof plateStatusSchema>;

/** Muster der Unterscheidungszeichen je Land (Abschnitt 6.2 des Briefings). */
export const CODE_PATTERN: Record<Country, RegExp> = {
  DE: /^[A-ZÄÖÜ]{1,3}$/,
  AT: /^[A-Z]{1,2}$/,
  IT: /^[A-Z]{2}$/,
};

export const regionSchema = z.object({
  id: z.string().min(1),
  country: countrySchema,
  name: z.string().min(1),
  type: z.enum(["Bundesland", "Bundesland_AT", "Regione"]),
  codeCount: z.number().int().nonnegative(),
  /** Schlüssel der Fläche in der ausgelieferten SVG-Karte, sonst null. */
  geoRef: z.string().nullable(),
});
export type Region = z.infer<typeof regionSchema>;

export const plateCodeSchema = z.object({
  id: z.string().min(1),
  country: countrySchema,
  code: z.string().min(1),
  authority: z.string().min(1),
  regionId: z.string().min(1),
  derivation: z.string().nullable(),
  status: plateStatusSchema,
  vehicleCount: z.number().int().positive().nullable(),
  centroid: z.tuple([z.number(), z.number()]).nullable(),
  areaKm2: z.number().positive().nullable(),
  population: z.number().int().positive().nullable(),
  notes: z.string().nullable(),
  sharedWith: z.array(z.string()),
  /** Zur Build-Zeit berechnet (Abschnitt 6.3) — nie zur Laufzeit. */
  points: z.number().int().min(1).max(10),
  source: z.string().min(1),
  sourceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type PlateCode = z.infer<typeof plateCodeSchema>;

export const specialCodeSchema = plateCodeSchema
  .omit({ regionId: true, areaKm2: true, population: true, centroid: true })
  .extend({
    setId: z.string().min(1),
    /** `authority` = Behördenkennzeichen, `type` = Kennzeichenart. */
    kind: z.enum(["authority", "type"]),
    legalBasis: z.string().min(1),
  });
export type SpecialCode = z.infer<typeof specialCodeSchema>;

export const specialSetSchema = z.object({
  id: z.string().min(1),
  country: countrySchema,
  label: z.string().min(1),
  kind: z.enum(["authority", "type"]),
  legalBasis: z.string().min(1),
  codes: z.array(specialCodeSchema),
});
export type SpecialSet = z.infer<typeof specialSetSchema>;

/**
 * Grundlage des Punktwerts. `vehicleCount` ist das im Briefing vorgesehene
 * Maß; solange kein maschinell verwertbarer Fahrzeugbestand vorliegt, weist
 * das Bundle offen aus, dass die Einwohnerzahl als Sichtbarkeitsmaß dient.
 * Geschätzt wird nichts — `vehicleCount` bleibt in diesem Fall `null`.
 */
export const pointsBasisSchema = z.enum(["vehicleCount", "population", "uniform"]);
export type PointsBasis = z.infer<typeof pointsBasisSchema>;

export const openItemSchema = z.object({
  field: z.string(),
  reason: z.string(),
  affected: z.number().int().nonnegative(),
});

export const countryBundleSchema = z.object({
  country: countrySchema,
  /** Anzeigename in der Oberfläche. */
  label: z.string(),
  /** true, wenn für dieses Land noch keine belegte Quelle vorliegt. */
  dataPending: z.boolean(),
  /**
   * true, wenn die Zuordnungen dieses Landes nicht aus einer belegten Quelle
   * stammen, sondern aus Modellwissen. Die Oberfläche muss das sichtbar
   * ausweisen — ein ungeprüfter Datensatz darf nicht wie ein amtlicher
   * aussehen.
   */
  unverified: z.boolean(),
  pointsBasis: pointsBasisSchema,
  regions: z.array(regionSchema),
  codes: z.array(plateCodeSchema),
  specialSets: z.array(specialSetSchema),
  sources: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      publisher: z.string(),
      license: z.string(),
      url: z.string(),
      sourceDate: z.string(),
      note: z.string().nullable(),
    }),
  ),
  /** Felder, die mangels belegter Quelle offen sind (Abschnitt 0.3). */
  openItems: z.array(openItemSchema),
  /**
   * Stand der Daten: der jüngste `sourceDate` aller Quellen dieses Landes.
   * Bewusst kein Erzeugungszeitpunkt — die Bundles sind eingecheckte
   * Build-Artefakte, und ein wandernder Zeitstempel machte jeden Lauf zu
   * einer Änderung. Für den Nutzer zählt ohnehin der Datenstand.
   */
  dataDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
});
export type CountryBundle = z.infer<typeof countryBundleSchema>;
