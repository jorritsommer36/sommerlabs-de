/**
 * Laden und Indizieren der Referenzdaten.
 *
 * Die Bundles sind statische Assets (`/data/*.json`). Sie werden einmalig
 * geladen, in IndexedDB abgelegt und danach aus dem Cache bedient — damit
 * funktionieren Auflösung und Sammlung vollständig offline und ohne
 * Datenbank-Roundtrip (Abschnitt 4 des Briefings).
 */
import { CodeTrie } from "@/lib/lookup/trie";
import { foldSearch } from "@/lib/lookup/normalize";
import type {
  BundleIndexEntry,
  Country,
  CountryBundle,
  GeoBundle,
  PlateCode,
  Region,
  SpecialCode,
} from "./types";
import { COUNTRY_ORDER } from "./types";

export interface AnyCode {
  id: string;
  code: string;
  country: Country;
  authority: string;
  points: number;
  status: PlateCode["status"];
  /** null bei Sonderkennzeichen — die stehen außerhalb der Bezirksquote. */
  regionId: string | null;
  special: SpecialCode | null;
  plate: PlateCode | null;
}

export interface ReferenceData {
  bundles: Record<Country, CountryBundle>;
  index: BundleIndexEntry[];
  /** Alle Zeichen, Bezirks- wie Sonderkennzeichen, nach id. */
  byId: Map<string, AnyCode>;
  /** Ein Trie je Land über die Bezirkszeichen. */
  tries: Record<Country, CodeTrie<AnyCode>>;
  /** Ein Trie je Land über die Sonderkennzeichen. */
  specialTries: Record<Country, CodeTrie<AnyCode>>;
  regions: Map<string, Region>;
  /** Vorberechneter Suchindex für F-23. */
  searchIndex: { entry: AnyCode; haystack: string }[];
}

function toAnyCode(plate: PlateCode): AnyCode {
  return {
    id: plate.id,
    code: plate.code,
    country: plate.country,
    authority: plate.authority,
    points: plate.points,
    status: plate.status,
    regionId: plate.regionId,
    special: null,
    plate,
  };
}

function specialToAnyCode(special: SpecialCode): AnyCode {
  return {
    id: special.id,
    code: special.code,
    country: special.country,
    authority: special.authority,
    points: special.points,
    status: special.status,
    regionId: null,
    special,
    plate: null,
  };
}

export function buildReference(
  bundles: Record<Country, CountryBundle>,
  index: BundleIndexEntry[],
): ReferenceData {
  const byId = new Map<string, AnyCode>();
  const regions = new Map<string, Region>();
  const tries = {} as Record<Country, CodeTrie<AnyCode>>;
  const specialTries = {} as Record<Country, CodeTrie<AnyCode>>;
  const searchIndex: { entry: AnyCode; haystack: string }[] = [];

  for (const country of COUNTRY_ORDER) {
    const bundle = bundles[country];
    const trie = new CodeTrie<AnyCode>();
    const specialTrie = new CodeTrie<AnyCode>();

    for (const region of bundle.regions) regions.set(region.id, region);

    for (const plate of bundle.codes) {
      const entry = toAnyCode(plate);
      byId.set(entry.id, entry);
      trie.insert(entry);
      const region = regions.get(plate.regionId);
      searchIndex.push({
        entry,
        haystack: foldSearch(`${plate.code} ${plate.authority} ${region?.name ?? ""}`),
      });
    }

    for (const set of bundle.specialSets) {
      for (const special of set.codes) {
        const entry = specialToAnyCode(special);
        byId.set(entry.id, entry);
        specialTrie.insert(entry);
        searchIndex.push({
          entry,
          haystack: foldSearch(`${special.code} ${special.authority} ${set.label}`),
        });
      }
    }

    tries[country] = trie;
    specialTries[country] = specialTrie;
  }

  return { bundles, index, byId, tries, specialTries, regions, searchIndex };
}

const BUNDLE_PATH = (country: Country) => `/data/${country.toLowerCase()}.json`;

export async function fetchReference(signal?: AbortSignal): Promise<ReferenceData> {
  const [index, ...loaded] = await Promise.all([
    fetch("/data/index.json", { signal }).then((r) => r.json() as Promise<BundleIndexEntry[]>),
    ...COUNTRY_ORDER.map((c) =>
      fetch(BUNDLE_PATH(c), { signal }).then((r) => r.json() as Promise<CountryBundle>),
    ),
  ]);
  const bundles = {} as Record<Country, CountryBundle>;
  COUNTRY_ORDER.forEach((c, i) => {
    bundles[c] = loaded[i]!;
  });
  return buildReference(bundles, index);
}

export async function fetchGeo(country: Country, signal?: AbortSignal): Promise<GeoBundle> {
  const res = await fetch(`/data/geo-${country.toLowerCase()}.json`, { signal });
  return (await res.json()) as GeoBundle;
}
