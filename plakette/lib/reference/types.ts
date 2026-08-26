/**
 * Nur-Typ-Re-Exports der Referenzdaten. Das Laufzeit-Schema (Zod) bleibt der
 * Build-Pipeline vorbehalten und landet nicht im Client-Bundle: die Bundles
 * sind eigene Build-Artefakte und werden vom Service Worker vorgehalten.
 */
export type {
  Country,
  CountryBundle,
  PlateCode,
  PlateStatus,
  PointsBasis,
  Region,
  SpecialCode,
  SpecialSet,
} from "@/data/schema";

export const COUNTRY_ORDER = ["DE", "AT", "IT"] as const;

export const COUNTRY_LABEL: Record<"DE" | "AT" | "IT", string> = {
  DE: "Deutschland",
  AT: "Österreich",
  IT: "Italien",
};

/** Kürzel im Länderchip und im EU-Feld des Schildes. */
export const COUNTRY_SIGN: Record<"DE" | "AT" | "IT", string> = {
  DE: "D",
  AT: "A",
  IT: "I",
};

export interface GeoBundle {
  country: string;
  viewBox: string;
  license: string;
  source: string;
  areas: { id: string; name: string; d: string }[];
}

export interface BundleIndexEntry {
  country: "DE" | "AT" | "IT";
  label: string;
  dataPending: boolean;
  /** Zuordnungen stammen aus Modellwissen, nicht aus einer belegten Quelle. */
  unverified: boolean;
  codeCount: number;
  regionCount: number;
  specialCount: number;
  pointsBasis: "vehicleCount" | "population" | "uniform";
  sources: {
    id: string;
    title: string;
    publisher: string;
    license: string;
    url: string;
    sourceDate: string;
    note: string | null;
  }[];
  openItems: { field: string; reason: string; affected: number }[];
  /** Jüngster Quellenstand dieses Landes; null, solange keine Quelle vorliegt. */
  dataDate: string | null;
}
