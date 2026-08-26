/**
 * Erzeugt aus den Rohquellen unter data/raw/ die validierten Referenzbundles
 * unter data/generated/{de,at,it}.json und druckt einen Seed-Report.
 *
 *   pnpm data:build
 *
 * Grundsätze (Abschnitt 0.3 des Briefings):
 *  - Kein Wert wird geraten. Fehlt eine belegte Quelle, bleibt das Feld null
 *    und erscheint im Report unter "offen".
 *  - Jeder Datensatz trägt source und sourceDate.
 *  - Die Validierung bricht ab, sobald eine der Regeln aus 6.2 verletzt ist.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import {
  CODE_PATTERN,
  countryBundleSchema,
  type CountryBundle,
  type PlateCode,
  type PlateStatus,
  type Region,
  type SpecialSet,
} from "../data/schema";
import { buildScale, pointsFor } from "../lib/scoring/points";

const ROOT = process.cwd();
const RAW = join(ROOT, "data", "raw");
const OUT = join(ROOT, "data", "generated");
/** Die Bundles werden zusätzlich als statische Assets ausgeliefert: der Client
 *  lädt sie einmalig, legt sie in IndexedDB ab und arbeitet danach offline. */
const PUBLIC = join(ROOT, "public", "data");

const ags = (v: string | number): string => String(v).padStart(5, "0");

const read = <T,>(f: string): T => JSON.parse(readFileSync(join(RAW, f), "utf8")) as T;
const readNdjson = <T,>(f: string): T[] =>
  readFileSync(join(RAW, f), "utf8")
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l) as T);

type Provenance = Record<string, { version: string; published: string; license: string; registry: string }>;

const report: string[] = [];
const log = (line = "") => {
  report.push(line);
  console.log(line);
};

// ---------------------------------------------------------------------------
// Namensnormalisierung — deterministisch und nachvollziehbar, keine Heuristik
// mit Zufallscharakter. Jede Regel ist einzeln begründet.
// ---------------------------------------------------------------------------

/** Diakritika und Satzzeichen entfernen, damit "Lübeck" == "Luebeck". */
export function foldName(input: string): string {
  return input
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Amtliche Namenszusätze abtrennen: das Gemeindeverzeichnis führt
 * "Flensburg, Stadt" oder "Kiel, Landeshauptstadt", die Kennzeichenliste
 * nur "Flensburg". Ebenso die vorangestellte Gebietsart.
 */
function stripAdministrativeSuffix(name: string): string {
  return name
    .replace(/,.*$/, "")
    .replace(/^(Landkreis|Kreis|Stadtkreis|Regionalverband)\s+/i, "")
    .trim();
}

/** "Oldenburg (Oldb)" und "Oldenburg (Oldenburg)" bezeichnen denselben Ort. */
function parentheticalKey(name: string): { base: string; paren: string | null } {
  const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(stripAdministrativeSuffix(name));
  if (!m) return { base: foldName(stripAdministrativeSuffix(name)), paren: null };
  return { base: foldName(m[1]!), paren: foldName(m[2]!) };
}

// ---------------------------------------------------------------------------
// Deutschland
// ---------------------------------------------------------------------------

interface DistrictRow {
  /** JSON verliert bei Ländern ab Schlüssel 10 die führende Null — als Zahl geliefert. */
  AGS: string | number;
  type: string;
  name: string;
  NUTS3: string;
  area_km2: number;
  population: number;
}
interface GvRow {
  name: string;
  schlüssel: { nummer: string; land: string };
  sitz?: string;
}

type DraftBundle = Omit<CountryBundle, "dataDate">;

function buildGermany(prov: Provenance): DraftBundle {
  const prefixes = read<Record<string, string>>("de-plate-prefixes.json");
  const districts = read<DistrictRow[]>("de-districts.json");
  const laender = readNdjson<GvRow>("de-laender.ndjson");
  const gemeinden = readNdjson<GvRow>("de-gemeinden.ndjson");
  const special = read<{
    source: string;
    sourceUrl: string;
    sourceDate: string;
    sets: {
      id: string;
      label: string;
      kind: "authority" | "type";
      legalBasis: string;
      codes: { code: string; authority: string; status: PlateStatus; notes?: string }[];
    }[];
  }>("de-special-fzv.json");

  const pPrefix = prov["german-license-plate-prefixes"]!;
  const pDistrict = prov["landkreise-deutschland"]!;
  const pGv = prov["gemeindeverzeichnis"]!;
  const dateOf = (p: { published: string }) => p.published.slice(0, 10);

  // Regionen: die 16 Länder aus dem amtlichen Gemeindeverzeichnis.
  const regions: Region[] = laender.map((l) => ({
    id: `de-${l.schlüssel.land}`,
    country: "DE" as const,
    name: l.name,
    type: "Bundesland" as const,
    codeCount: 0,
    geoRef: GERMAN_GEO_REF[l.name] ?? null,
  }));
  const regionByLand = new Map(regions.map((r) => [r.id.slice(3), r]));

  // Auflösungsindex: erst Kreisebene, dann Gemeindeebene.
  const districtIndex = new Map<string, DistrictRow>();
  const districtParen = new Map<string, DistrictRow[]>();
  for (const d of districts) {
    const { base, paren } = parentheticalKey(d.name);
    const key = paren ? `${base}(${paren})` : base;
    if (!districtIndex.has(key)) districtIndex.set(key, d);
    const list = districtParen.get(base) ?? [];
    list.push(d);
    districtParen.set(base, list);
  }
  const gemeindeIndex = new Map<string, GvRow>();
  for (const g of gemeinden) {
    const { base, paren } = parentheticalKey(g.name);
    const key = paren ? `${base}(${paren})` : base;
    if (!gemeindeIndex.has(key)) gemeindeIndex.set(key, g);
    if (!gemeindeIndex.has(base)) gemeindeIndex.set(base, g);
  }

  type Resolved =
    | { via: "kreis"; land: string; row: DistrictRow }
    | { via: "gemeinde"; land: string; row: GvRow };

  function resolve(name: string): Resolved | null {
    const { base, paren } = parentheticalKey(name);
    const exact = paren ? `${base}(${paren})` : base;

    const kreis = districtIndex.get(exact);
    if (kreis) return { via: "kreis", land: ags(kreis.AGS).slice(0, 2), row: kreis };

    // Abkürzung im Klammerzusatz: "Oldenburg (Oldb)" → "Oldenburg (Oldenburg)".
    if (paren) {
      const candidates = (districtParen.get(base) ?? []).filter((d) => {
        const p = parentheticalKey(d.name).paren;
        return p !== null && p.startsWith(paren);
      });
      if (candidates.length === 1) {
        const d = candidates[0]!;
        return { via: "kreis", land: ags(d.AGS).slice(0, 2), row: d };
      }
    }

    // Unterhalb der Kreisebene: amtliches Gemeindeverzeichnis.
    const gem = gemeindeIndex.get(exact) ?? gemeindeIndex.get(base);
    if (gem) return { via: "gemeinde", land: gem.schlüssel.land, row: gem };

    return null;
  }

  const unresolved: string[] = [];
  const staged: {
    code: string;
    authority: string;
    regionId: string;
    population: number | null;
    areaKm2: number | null;
  }[] = [];

  for (const [code, authorityRaw] of Object.entries(prefixes)) {
    const resolved = resolve(authorityRaw);
    if (!resolved) {
      unresolved.push(`${code} = ${authorityRaw}`);
      continue;
    }
    const region = regionByLand.get(resolved.land);
    if (!region) {
      unresolved.push(`${code} = ${authorityRaw} (Land ${resolved.land} unbekannt)`);
      continue;
    }
    staged.push({
      code,
      authority: authorityRaw,
      regionId: region.id,
      population: resolved.via === "kreis" ? resolved.row.population : null,
      areaKm2: resolved.via === "kreis" ? resolved.row.area_km2 : null,
    });
  }

  // Mehrere Bezirke mit demselben Zeichen (sharedWith) kommen in dieser Quelle
  // nicht vor: sie bildet Zeichen → Bezirk ab, also je Zeichen genau einen.
  const byAuthority = new Map<string, string[]>();
  for (const s of staged) {
    const key = foldName(s.authority);
    byAuthority.set(key, [...(byAuthority.get(key) ?? []), s.code]);
  }

  const scale = buildScale(staged.map((s) => s.population));
  const source = `${pPrefix.version === "" ? "" : ""}Kfz-Kennzeichen Deutschland (Senatsverwaltung für Wirtschaft, Technologie und Forschung Berlin), bezogen über npm german-license-plate-prefixes@${pPrefix.version}`;
  const sourceDate = dateOf(pPrefix);

  const codes: PlateCode[] = staged.map((s) => {
    // Der Fahrzeugbestand je Zulassungsbezirk (KBA FZ 1) liegt nicht
    // maschinell verwertbar vor. Er bleibt null; als Sichtbarkeitsmaß
    // dient offen ausgewiesen die Einwohnerzahl.
    const status: PlateStatus = "active";
    return {
      id: `de-${s.code.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue")}`,
      country: "DE",
      code: s.code,
      authority: s.authority,
      regionId: s.regionId,
      derivation: null,
      status,
      vehicleCount: null,
      centroid: null,
      areaKm2: s.areaKm2,
      population: s.population,
      notes: null,
      sharedWith: (byAuthority.get(foldName(s.authority)) ?? [])
        .filter((c) => c !== s.code)
        .map((c) => `de-${c.toLowerCase()}`),
      points: pointsFor(s.population, status, scale),
      source,
      sourceDate,
    };
  });

  for (const r of regions) r.codeCount = codes.filter((c) => c.regionId === r.id).length;

  const specialSets: SpecialSet[] = special.sets.map((set) => ({
    id: `de-${set.id.replace(/^de-/, "")}`,
    country: "DE" as const,
    label: set.label,
    kind: set.kind,
    legalBasis: set.legalBasis,
    codes: set.codes.map((c) => ({
      id: `de-special-${set.id.replace(/^de-/, "")}-${c.code.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
      country: "DE" as const,
      code: c.code,
      authority: c.authority,
      derivation: null,
      status: c.status,
      vehicleCount: null,
      notes: c.notes ?? null,
      sharedWith: [],
      // Sonderkennzeichen sind selten und stehen außerhalb der Bezirksquote;
      // der Punktwert folgt dem Status, nicht der Sichtbarkeit.
      points: c.status === "expiring" ? 10 : 8,
      source: special.source,
      sourceDate: special.sourceDate,
      setId: `de-${set.id.replace(/^de-/, "")}`,
      kind: set.kind,
      legalBasis: set.legalBasis,
    })),
  }));

  const openItems = [
    {
      field: "vehicleCount",
      reason:
        "KBA-Statistik FZ 1 (Bestand nach Zulassungsbezirken) ist aus dieser Umgebung nicht maschinell abrufbar. Der Punktwert nutzt ersatzweise die amtliche Einwohnerzahl; der Fahrzeugbestand bleibt null.",
      affected: codes.length,
    },
    {
      field: "status",
      reason:
        "Die Quelle unterscheidet nicht zwischen aktiven, auslaufenden und wiedereingeführten Unterscheidungszeichen. Alle Bezirkszeichen tragen daher active. Die Abgrenzung liefert erst das KBA-Faltblatt „Kfz-Kennzeichen und auslaufende Kennzeichen in Deutschland“.",
      affected: codes.length,
    },
    {
      field: "derivation",
      reason: "Für die Herkunft der Kürzel liegt keine belegte maschinenlesbare Quelle vor.",
      affected: codes.length,
    },
    {
      field: "centroid",
      reason:
        "Kreisgeometrien (BKG VG250) sind aus dieser Umgebung nicht abrufbar. Die Karte arbeitet auf Bundeslandebene.",
      affected: codes.length,
    },
    {
      field: "population/areaKm2",
      reason:
        "Für Zeichen, die unterhalb der Kreisebene aufgelöst wurden, liefert die Kreistabelle keine Werte.",
      affected: staged.filter((s) => s.population === null).length,
    },
  ].filter((o) => o.affected > 0);

  if (unresolved.length) {
    openItems.push({
      field: "regionId",
      reason: `Nicht auflösbare Bezirke: ${unresolved.join(", ")}`,
      affected: unresolved.length,
    });
  }

  return {
    country: "DE",
    label: "Deutschland",
    dataPending: false,
    unverified: false,
    pointsBasis: "population",
    regions,
    codes: codes.sort((a, b) => a.code.localeCompare(b.code, "de")),
    specialSets,
    sources: [
      {
        id: "de-prefixes",
        title: "Kfz-Kennzeichen Deutschland (Unterscheidungszeichen und Zulassungsbezirke)",
        publisher: "Senatsverwaltung für Wirtschaft, Technologie und Forschung Berlin (Open Data Berlin)",
        license: pPrefix.license,
        url: "https://www.npmjs.com/package/german-license-plate-prefixes",
        sourceDate: dateOf(pPrefix),
        note: "Lizenzangabe im Paket widersprüchlich: package.json nennt CC-BY-3.0, die beigelegte Lizenzdatei CC BY-NC 3.0. Für die geschlossene Beta unkritisch; vor einer öffentlichen Veröffentlichung zu klären — siehe DATA_SOURCES.md.",
      },
      {
        id: "de-districts",
        title: "Kreisfreie Städte und Landkreise nach Fläche, Bevölkerung und Bevölkerungsdichte",
        publisher: "Statistisches Bundesamt (Destatis)",
        license: pDistrict.license,
        url: "https://www.npmjs.com/package/landkreise-deutschland",
        sourceDate: dateOf(pDistrict),
        note: "Gebietsstand 31.12.2018.",
      },
      {
        id: "de-gv",
        title: "Gemeindeverzeichnis (GV100)",
        publisher: "Statistisches Bundesamt (Destatis)",
        license: pGv.license,
        url: "https://www.npmjs.com/package/gemeindeverzeichnis",
        sourceDate: dateOf(pGv),
        note: "Auflösung von Unterscheidungszeichen unterhalb der Kreisebene.",
      },
      {
        id: "de-fzv",
        title: "Fahrzeug-Zulassungsverordnung (FZV), Anlage 2 sowie §§ 9 bis 11, 41, 42, 45",
        publisher: "Bundesministerium der Justiz — gesetze-im-internet.de",
        license: "Amtliches Werk, § 5 UrhG",
        url: "https://www.gesetze-im-internet.de/fzv_2023/",
        sourceDate: special.sourceDate,
        note: "Rechtsgrundlage der Sonderkennzeichen und Kennzeichenarten.",
      },
    ],
    openItems,
  };
}

/** Schlüssel der Bundesland-Flächen in der ausgelieferten SVG-Karte. */
const GERMAN_GEO_REF: Record<string, string> = {
  "Baden-Württemberg": "bw",
  Bayern: "by",
  Berlin: "be",
  Brandenburg: "bb",
  Bremen: "hb",
  Hamburg: "hh",
  Hessen: "he",
  "Mecklenburg-Vorpommern": "mv",
  Niedersachsen: "ni",
  "Nordrhein-Westfalen": "nw",
  "Rheinland-Pfalz": "rp",
  Saarland: "sl",
  Sachsen: "sn",
  "Sachsen-Anhalt": "st",
  "Schleswig-Holstein": "sh",
  Thüringen: "th",
};

/**
 * Zuordnung der ISTAT-Regionalschlüssel zu den Flächen der ausgelieferten
 * Italien-Karte. Der Schlüssel ist stabil, der Name nicht (mehrsprachige
 * Regionen führen zwei Bezeichnungen).
 */
const ITALIAN_GEO_REF: Record<string, string> = {
  "01": "piedmont",
  "02": "aosta-valley",
  "03": "lombardy",
  "04": "trentino-south-tyrol",
  "05": "veneto",
  "06": "friuli-venezia-giulia",
  "07": "liguria",
  "08": "emilia-romagna",
  "09": "tuscany",
  "10": "umbria",
  "11": "marche",
  "12": "lazio",
  "13": "abruzzo",
  "14": "molise",
  "15": "campania",
  "16": "apulia",
  "17": "basilicata",
  "18": "calabria",
  "19": "sicily",
  "20": "sardinia",
};

// ---------------------------------------------------------------------------
// Italien
// ---------------------------------------------------------------------------

interface ProvinceRow {
  sigla: string;
  provincia: string;
  provinciaCodice: string;
  regione: string;
  regioneCodice: string;
  popolazione: number;
  comuni: number;
}

function buildItaly(prov: Provenance): DraftBundle {
  const province = read<ProvinceRow[]>("it-province.json");
  const p = prov["comuni-json"]!;
  const sourceDate = p.published.slice(0, 10);
  const source = `Elenco comuni italiani (ISTAT), aggregiert auf Provinzebene, bezogen über npm comuni-json@${p.version}`;

  const regionMap = new Map<string, Region>();
  for (const row of province) {
    const id = `it-${row.regioneCodice}`;
    if (!regionMap.has(id)) {
      regionMap.set(id, {
        id,
        country: "IT",
        name: row.regione,
        type: "Regione",
        codeCount: 0,
        geoRef: ITALIAN_GEO_REF[row.regioneCodice] ?? null,
      });
    }
  }
  const regions = [...regionMap.values()].sort((a, b) => a.name.localeCompare(b.name, "it"));

  const scale = buildScale(province.map((r) => r.popolazione));
  const codes: PlateCode[] = province.map((row) => {
    const status: PlateStatus = "active";
    return {
      id: `it-${row.sigla.toLowerCase()}`,
      country: "IT",
      code: row.sigla,
      authority: row.provincia,
      regionId: `it-${row.regioneCodice}`,
      derivation: null,
      status,
      vehicleCount: null,
      centroid: null,
      areaKm2: null,
      population: row.popolazione,
      notes: null,
      sharedWith: [],
      points: pointsFor(row.popolazione, status, scale),
      source,
      sourceDate,
    };
  });

  for (const r of regions) r.codeCount = codes.filter((c) => c.regionId === r.id).length;

  return {
    country: "IT",
    label: "Italien",
    dataPending: false,
    unverified: false,
    pointsBasis: "population",
    regions,
    codes: codes.sort((a, b) => a.code.localeCompare(b.code, "it")),
    specialSets: [],
    sources: [
      {
        id: "it-istat",
        title: "Elenco dei comuni italiani (Provinz, Sigla automobilistica, Regione, Bevölkerung)",
        publisher: "ISTAT, aufbereitet als npm-Paket comuni-json",
        license: p.license,
        url: "https://www.npmjs.com/package/comuni-json",
        sourceDate,
        note: "Auf Provinzebene aggregiert. Enthält die 107 aktuellen Provinzen bzw. Città metropolitane.",
      },
    ],
    openItems: [
      {
        field: "vehicleCount",
        reason:
          "ACI „parco veicolare“ je Provinz ist aus dieser Umgebung nicht abrufbar. Der Punktwert nutzt die Einwohnerzahl.",
        affected: codes.length,
      },
      {
        field: "status: historic",
        reason:
          "Die aufgelösten sardischen Provinzen (Sigle CI, OG, OT, VS) und weitere nicht mehr vergebene Kürzel sind in der aktuellen ISTAT-Liste nicht enthalten. Für ihre Aufnahme fehlt eine belegte Quelle; Appendice XI zum Regolamento di esecuzione (D.P.R. 495/1992) wäre die Primärquelle.",
        affected: 0,
      },
      {
        field: "specialSets",
        reason:
          "Sonderkennzeichen (CC, EI, VF, CRI u. a.) nur mit belegter Quelle. Für Italien liegt keine vor.",
        affected: 0,
      },
      {
        field: "centroid/areaKm2",
        reason: "Keine belegte Geometriequelle für Provinzen verfügbar.",
        affected: codes.length,
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Österreich — Quelle offen
// ---------------------------------------------------------------------------

interface AustriaRaw {
  source: string;
  sourceDate: string;
  sourceHistoric: string;
  sourceHistoricDate: string;
  regions: { id: string; name: string; geoRef: string }[];
  codes: {
    code: string;
    authority: string;
    regionId: string;
    type: string;
    /** Nur bei aufgelassenen Bezirken gesetzt. */
    status?: "historic";
    note?: string;
    /** "historic" verweist auf sourceHistoric statt auf source. */
    source?: "historic";
  }[];
}

/**
 * Österreich.
 *
 * Anders als bei Deutschland und Italien stammt dieser Datensatz nicht aus
 * einer belegten Quelle, sondern aus Modellwissen: In der Bauumgebung war
 * keine amtliche Quelle erreichbar, und die Bezirkskennzeichen sind nach
 * § 48 Abs. 3 KFG 1967 behördlich zugewiesen statt als Anlage abgedruckt.
 *
 * Der Betreiber hat die Aufnahme ausdrücklich gewünscht. Die Unsicherheit
 * wird deshalb nicht versteckt, sondern durchgereicht: `unverified` steht auf
 * true, jeder Eintrag nennt die Herkunft im Feld `source`, und die Oberfläche
 * weist es an jeder Stelle aus, an der österreichische Zeichen auftauchen.
 */
function buildAustria(): DraftBundle {
  const raw = read<AustriaRaw>("at-codes.json");

  const regions: Region[] = raw.regions.map((r) => ({
    id: r.id,
    country: "AT" as const,
    name: r.name,
    type: "Bundesland_AT" as const,
    codeCount: 0,
    geoRef: r.geoRef,
  }));
  const regionIds = new Set(regions.map((r) => r.id));

  const codes: PlateCode[] = raw.codes.map((c) => {
    if (!regionIds.has(c.regionId)) {
      throw new Error(`AT: ${c.code} verweist auf unbekannte Region ${c.regionId}`);
    }
    return {
      id: `at-${c.code.toLowerCase()}`,
      country: "AT" as const,
      code: c.code,
      authority: c.authority,
      regionId: c.regionId,
      derivation: null,
      status: c.status ?? ("active" as const),
      vehicleCount: null,
      centroid: null,
      areaKm2: null,
      population: null,
      notes: c.note ?? (c.type === "Statutarstadt" ? "Statutarstadt" : null),
      sharedWith: [],
      // Ohne Bestands- oder Einwohnerzahlen gibt es kein Raritätsgefälle.
      // Alle aktiven Zeichen tragen deshalb denselben Wert, offen ausgewiesen
      // über pointsBasis: "uniform". Aufgelassene Bezirke bekommen den
      // Höchstwert — genau wie in lib/scoring/points.ts, unabhängig von der
      // Basis: Ein Schild, das nicht mehr ausgegeben wird, ist der seltenere
      // Fund.
      points: c.status === "historic" ? 10 : 5,
      source: c.source === "historic" ? raw.sourceHistoric : raw.source,
      sourceDate: c.source === "historic" ? raw.sourceHistoricDate : raw.sourceDate,
    };
  });

  for (const r of regions) r.codeCount = codes.filter((c) => c.regionId === r.id).length;

  return {
    country: "AT",
    label: "Österreich",
    dataPending: false,
    unverified: true,
    pointsBasis: "uniform",
    regions,
    codes: codes.sort((a, b) => a.code.localeCompare(b.code, "de")),
    specialSets: [],
    sources: [
      {
        id: "at-modellwissen",
        title: "Bezirks- und Statutarstadt-Kennzeichen Österreichs",
        publisher: "Modellwissen (Claude) — keine amtliche Quelle",
        license: "keine",
        url: "https://www.bmi.gv.at/",
        sourceDate: raw.sourceDate,
        note: "NICHT AMTLICH GEPRÜFT. In der Bauumgebung war keine amtliche Quelle erreichbar; der Betreiber hat die Aufnahme dennoch gewünscht. Abgleich gegen das BMI-Verzeichnis mit data/raw/at-pruefliste.md.",
      },
      {
        id: "at-historisch",
        title: "Aufgelassene Bezirke Österreichs",
        publisher: "Websuche zur steirischen Bezirksreform 2012/2013 und zur Auflösung von Wien-Umgebung 2017",
        license: "keine",
        url: "https://www.bmi.gv.at/",
        sourceDate: raw.sourceHistoricDate,
        note: "Acht Zeichen, deren Bezirk es nicht mehr gibt und deren Schilder weiter gültig sind. Über Websuche bestätigt, aber ebenfalls nicht amtlich geprüft.",
      },
    ],
    openItems: [
      {
        field: "Zuordnung Zeichen → Bezirk",
        reason:
          "Die Einträge stammen aus Modellwissen und sind nicht gegen eine amtliche Quelle geprüft. Ein falsch zugeordneter Bezirk ist möglich. Die Prüfliste unter data/raw/at-pruefliste.md dient dem Abgleich.",
        affected: codes.length,
      },
      {
        field: "status: historic",
        reason:
          "Acht aufgelassene Bezirke sind aufgenommen: die steirische Bezirksreform 2012/2013 und die Auflösung von Wien-Umgebung 2017. Beides über Websuche bestätigt, aber nicht amtlich. Ob weitere Zeichen aus früheren Reformen noch im Verkehr sind, ist offen.",
        affected: codes.filter((c) => c.status === "historic").length,
      },
      {
        field: "vehicleCount/population",
        reason:
          "Keine Bestands- oder Einwohnerzahlen je Bezirk verfügbar. Alle Zeichen tragen denselben Punktwert; pointsBasis steht auf uniform.",
        affected: codes.length,
      },
      {
        field: "specialSets",
        reason:
          "Sonderkennzeichen für Bundesdienst, Exekutive, Bundesheer und Diplomatie nur mit belegter Quelle. Für Österreich liegt keine vor.",
        affected: 0,
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Validierung (Abschnitt 6.2) — bricht bei Verletzung ab
// ---------------------------------------------------------------------------

function validate(bundle: CountryBundle): string[] {
  const errors: string[] = [];
  const { country } = bundle;

  const parsed = countryBundleSchema.safeParse(bundle);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(`Schema ${country}: ${issue.path.join(".")} — ${issue.message}`);
    }
  }

  const seen = new Map<string, string>();
  for (const c of bundle.codes) {
    if (seen.has(c.code)) {
      errors.push(`${country}: Zeichen ${c.code} doppelt (${seen.get(c.code)} und ${c.authority})`);
    }
    seen.set(c.code, c.authority);

    if (!CODE_PATTERN[country].test(c.code)) {
      errors.push(`${country}: Zeichen ${c.code} verletzt das Muster ${CODE_PATTERN[country]}`);
    }
    if (!c.source || !c.sourceDate) errors.push(`${country}: ${c.code} ohne source/sourceDate`);
    if (!bundle.regions.some((r) => r.id === c.regionId)) {
      errors.push(`${country}: ${c.code} verweist auf unbekannte Region ${c.regionId}`);
    }
  }

  for (const r of bundle.regions) {
    if (r.codeCount < 1) errors.push(`${country}: Region ${r.name} ohne Kennzeichen`);
  }

  const specialIds = new Set<string>();
  for (const set of bundle.specialSets) {
    for (const c of set.codes) {
      if (specialIds.has(c.id)) errors.push(`${country}: Sonderkennzeichen-ID ${c.id} doppelt`);
      specialIds.add(c.id);
      if (!c.source || !c.sourceDate) errors.push(`${country}: Sonderzeichen ${c.code} ohne Quelle`);
    }
  }

  return errors;
}

// ---------------------------------------------------------------------------

/**
 * Jüngster Quellenstand eines Landes. Ohne Quellen gibt es keinen Stand —
 * dann steht dort null und nicht ein erfundenes Datum.
 */
function latestSourceDate(sources: { sourceDate: string }[]): string | null {
  if (sources.length === 0) return null;
  return sources.map((s) => s.sourceDate).sort().at(-1)!;
}

function nullCounts(codes: PlateCode[]): Record<string, number> {
  const fields = ["derivation", "vehicleCount", "centroid", "areaKm2", "population", "notes"] as const;
  const out: Record<string, number> = {};
  for (const f of fields) out[f] = codes.filter((c) => c[f] === null).length;
  return out;
}

/**
 * Kartengeometrien: die Bundesland-/Regionsflächen werden als eigenständige
 * Bundles abgelegt, damit die Karte ohne Netz und ohne Kartendienst
 * funktioniert (Abschnitt 11 des Briefings).
 */
function buildGeometry() {
  const packs: { country: string; pkg: string; publisher: string }[] = [
    { country: "de", pkg: "@svg-maps/germany", publisher: "svg-maps" },
    { country: "at", pkg: "@svg-maps/austria", publisher: "svg-maps" },
    { country: "it", pkg: "@svg-maps/italy", publisher: "svg-maps" },
  ];
  for (const p of packs) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require(p.pkg);
    const map = mod.default ?? mod;
    const out = {
      country: p.country.toUpperCase(),
      viewBox: map.viewBox as string,
      license: "CC-BY-4.0",
      source: `${p.pkg} (${p.publisher})`,
      areas: (map.locations as { id: string; name: string; path: string }[]).map((l) => ({
        id: l.id,
        name: l.name,
        d: l.path,
      })),
    };
    const json = JSON.stringify(out);
    writeFileSync(join(OUT, `geo-${p.country}.json`), json);
    writeFileSync(join(PUBLIC, `geo-${p.country}.json`), json);
    log(`  Kartenflächen ${p.country.toUpperCase()}: ${out.areas.length}`);
  }
}

function main() {
  if (!existsSync(join(RAW, "_provenance.json"))) {
    console.error("data/raw/_provenance.json fehlt — bitte zuerst `pnpm tsx scripts/fetch-raw.ts` ausführen.");
    process.exit(1);
  }
  const prov = read<Provenance>("_provenance.json");
  mkdirSync(OUT, { recursive: true });
  mkdirSync(PUBLIC, { recursive: true });

  const bundles: CountryBundle[] = [buildGermany(prov), buildAustria(), buildItaly(prov)].map(
    (bundle) => ({ ...bundle, dataDate: latestSourceDate(bundle.sources) }),
  );
  const allErrors: string[] = [];

  log("PLAKETTE — Seed-Report");
  log("=".repeat(72));

  for (const bundle of bundles) {
    const errors = validate(bundle);
    allErrors.push(...errors);

    log("");
    log(
      `${bundle.country} — ${bundle.label}${bundle.dataPending ? "  [Quelle offen]" : ""}${bundle.unverified ? "  [NICHT AMTLICH GEPRÜFT]" : ""}`,
    );
    log("-".repeat(72));
    log(`  Unterscheidungszeichen : ${bundle.codes.length}`);
    log(`  Regionen               : ${bundle.regions.length}`);
    log(
      `  Sonderkennzeichen      : ${bundle.specialSets.reduce((n, s) => n + s.codes.length, 0)} in ${bundle.specialSets.length} Kategorien`,
    );
    log(`  Punktgrundlage         : ${bundle.pointsBasis}`);
    if (bundle.codes.length) {
      const counts = nullCounts(bundle.codes);
      log(`  Leere Felder           : ${Object.entries(counts).map(([k, v]) => `${k}=${v}`).join("  ")}`);
      const dist = new Map<number, number>();
      for (const c of bundle.codes) dist.set(c.points, (dist.get(c.points) ?? 0) + 1);
      log(
        `  Punkteverteilung       : ${[...dist.entries()].sort((a, b) => a[0] - b[0]).map(([p, n]) => `${p}P:${n}`).join("  ")}`,
      );
      const noGeo = bundle.regions.filter((r) => r.geoRef === null);
      if (noGeo.length) log(`  Regionen ohne Geometrie: ${noGeo.length} (${noGeo.map((r) => r.name).join(", ")})`);
    }
    if (bundle.openItems.length) {
      log("  Offen:");
      for (const o of bundle.openItems) log(`    · ${o.field} (${o.affected}): ${o.reason}`);
    }
    if (errors.length) {
      log("  FEHLER:");
      for (const e of errors) log(`    ✗ ${e}`);
    }

    const json = JSON.stringify(bundle);
    writeFileSync(join(OUT, `${bundle.country.toLowerCase()}.json`), json);
    writeFileSync(join(PUBLIC, `${bundle.country.toLowerCase()}.json`), json);
  }

  log("");
  log("Kartengeometrien");
  log("-".repeat(72));
  buildGeometry();

  const index = bundles.map((b) => ({
    country: b.country,
    label: b.label,
    dataPending: b.dataPending,
    unverified: b.unverified,
    codeCount: b.codes.length,
    regionCount: b.regions.length,
    specialCount: b.specialSets.reduce((n, s) => n + s.codes.length, 0),
    pointsBasis: b.pointsBasis,
    sources: b.sources,
    openItems: b.openItems,
    dataDate: b.dataDate,
  }));
  const indexJson = JSON.stringify(index, null, 2) + "\n";
  writeFileSync(join(OUT, "index.json"), indexJson);
  writeFileSync(join(PUBLIC, "index.json"), indexJson);

  log("");
  log("=".repeat(72));
  if (allErrors.length) {
    log(`ABBRUCH: ${allErrors.length} Validierungsfehler.`);
    writeFileSync(join(OUT, "_report.txt"), report.join("\n") + "\n");
    process.exit(1);
  }
  log(`Validierung bestanden. Bundles unter data/generated/.`);
  writeFileSync(join(OUT, "_report.txt"), report.join("\n") + "\n");
}

main();
